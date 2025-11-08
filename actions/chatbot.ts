"use server";

import { getChatbotModel } from "@/lib/gemini";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function sendChatMessage(
  message: string,
  history: ChatMessage[] = []
) {
  try {
    const model = getChatbotModel();

    // 대화 이력을 Gemini 형식으로 변환
    const chatHistory = history.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({
      history: chatHistory,
    });

    const result = await chat.sendMessage(message);
    const response = result.response;
    const text = response.text();

    return {
      ok: true,
      message: text,
    };
  } catch (error) {
    console.error("Chatbot error:", error);
    return {
      ok: false,
      message:
        "죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
    };
  }
}
