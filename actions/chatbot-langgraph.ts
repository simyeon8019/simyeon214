"use server";

import { createChatbotGraph } from "@/lib/gemini-langgraph";
import { HumanMessage } from "@langchain/core/messages";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// LangGraph 기반 챗봇 (메모리 지속성 포함)
export async function sendChatMessageWithLangGraph(
  message: string,
  threadId: string = "default"
) {
  try {
    const graph = createChatbotGraph();

    // 설정: thread_id로 대화 지속성 관리 (공식 문서 패턴)
    const config = {
      configurable: {
        thread_id: threadId,
      },
    };

    // 사용자 메시지를 LangChain HumanMessage로 변환
    const humanMessage = new HumanMessage({ content: message });

    // LangGraph 실행
    const result = await graph.invoke({ messages: [humanMessage] }, config);

    // 응답 추출
    const lastMessage = result.messages[result.messages.length - 1];

    return {
      ok: true,
      message: lastMessage.content,
      threadId,
    };
  } catch (error) {
    console.error("LangGraph Chatbot error:", error);
    return {
      ok: false,
      message:
        "죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
      threadId,
    };
  }
}

// 대화 이력 조회 (선택적 기능)
export async function getChatHistory(threadId: string) {
  try {
    const graph = createChatbotGraph();
    const config = {
      configurable: {
        thread_id: threadId,
      },
    };

    // LangGraph 상태 조회
    const state = await graph.getState(config);

    if (!state || !state.values || !state.values.messages) {
      return {
        ok: true,
        messages: [],
      };
    }

    // 메시지를 UI 형식으로 변환
    const messages = state.values.messages.map((msg: any) => ({
      role:
        msg._getType() === "human" || msg._getType() === "user"
          ? "user"
          : "assistant",
      content: msg.content,
    }));

    return {
      ok: true,
      messages,
    };
  } catch (error) {
    console.error("Get chat history error:", error);
    return {
      ok: false,
      messages: [],
    };
  }
}
