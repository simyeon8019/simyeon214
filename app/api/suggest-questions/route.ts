import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { recentMessages } = await req.json();

    if (!recentMessages || !Array.isArray(recentMessages)) {
      return Response.json({ error: "Invalid messages" }, { status: 400 });
    }

    const model = new ChatGoogleGenerativeAI({
      model: "gemini-2.0-flash-exp",
      apiKey: process.env.GEMINI_API_KEY,
      temperature: 0.8,
    });

    // 최근 대화를 기반으로 추천 질문 생성
    const conversationContext = recentMessages
      .slice(-4)
      .map((msg: any) => `${msg.role}: ${msg.content}`)
      .join("\n");

    const prompt = `다음 대화를 보고 사용자가 다음에 물어볼 만한 여행 관련 질문 3개를 JSON 배열 형식으로 생성하세요.
질문은 구체적이고 자연스러우며, 여담 서비스(로컬 여행 추천)와 관련있어야 합니다.

대화 내용:
${conversationContext}

형식 (JSON 배열만 출력, 다른 텍스트 없이):
["질문1", "질문2", "질문3"]`;

    const response = await model.invoke([{ role: "user", content: prompt }]);
    let content = response.content as string;

    // JSON 부분만 추출
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      content = jsonMatch[0];
    }

    const suggestions = JSON.parse(content);

    return Response.json({ suggestions });
  } catch (error) {
    console.error("Suggest questions error:", error);
    return Response.json(
      { error: "Failed to generate suggestions" },
      { status: 500 }
    );
  }
}
