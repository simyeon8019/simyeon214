import { GoogleGenerativeAI } from "@google/generative-ai";

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  return new GoogleGenerativeAI(apiKey);
}

export function getChatbotModel() {
  const client = getGeminiClient();
  // Gemini Flash 2.5 모델 사용
  return client.getGenerativeModel({
    model: "gemini-2.0-flash-exp",
    systemInstruction: `당신은 친절하고 전문적인 고객 상담 챗봇입니다. 
사용자의 질문에 명확하고 도움이 되는 답변을 제공하세요.
답변은 한국어로 작성하며, 존댓말을 사용합니다.`,
  });
}
