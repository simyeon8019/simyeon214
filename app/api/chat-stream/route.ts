import { createChatbotGraph } from "@/lib/gemini-langgraph";
import { HumanMessage } from "@langchain/core/messages";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { message, threadId } = await req.json();

    if (!message || !threadId) {
      return new Response("Missing message or threadId", { status: 400 });
    }

    const graph = createChatbotGraph();
    const config = {
      configurable: {
        thread_id: threadId,
      },
      streamMode: "values" as const,
    };

    const humanMessage = new HumanMessage({ content: message });

    // 스트리밍 응답 생성
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const streamResult = await graph.stream(
            { messages: [humanMessage] },
            config
          );

          let fullContent = "";
          for await (const event of streamResult) {
            if (event.messages && event.messages.length > 0) {
              const lastMessage = event.messages[event.messages.length - 1];
              const content = String(lastMessage.content || "");

              // 새로운 컨텐츠만 전송 (중복 방지)
              if (content.length > fullContent.length) {
                const newContent = content.slice(fullContent.length);
                fullContent = content;
                controller.enqueue(encoder.encode(newContent));
              }
            }
          }

          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error) {
    console.error("API error:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
