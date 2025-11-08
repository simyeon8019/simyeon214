import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
  StateGraph,
  Annotation,
  MemorySaver,
  END,
  START,
} from "@langchain/langgraph";
import type { BaseMessage } from "@langchain/core/messages";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

// LangGraph State 정의 (공식 문서 패턴 적용)
export const ChatbotState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
    default: () => [],
  }),
});

// Tavily 검색 도구 (수동 구현)
const tavilySearchTool = new DynamicStructuredTool({
  name: "tavily_search",
  description:
    "최신 여행 정보, 날씨, 영업시간, 교통 등 실시간 웹 정보를 검색합니다. 사용자가 최신 정보를 요청할 때 사용하세요.",
  schema: z.object({
    query: z.string().describe("검색할 질문 또는 키워드 (한국어 또는 영어)"),
  }),
  func: async ({ query }) => {
    console.log(`🔍 [Tavily 검색 시작] 쿼리: "${query}"`);

    try {
      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          api_key: process.env.TAVILY_API_KEY,
          query: query,
          max_results: 3,
          search_depth: "basic",
          include_answer: true,
          include_raw_content: false,
        }),
      });

      if (!response.ok) {
        console.error(`❌ [Tavily 검색 실패] HTTP ${response.status}`);
        throw new Error(`Tavily API 오류: ${response.status}`);
      }

      const data = await response.json();
      console.log(`✅ [Tavily 검색 성공] 결과 ${data.results?.length || 0}건`);

      // 검색 결과 포맷팅
      if (data.answer) {
        return `답변: ${data.answer}\n\n관련 출처:\n${data.results
          ?.map(
            (r: any, i: number) =>
              `${i + 1}. ${r.title}\n   ${r.url}\n   ${r.content?.substring(
                0,
                150
              )}...`
          )
          .join("\n\n")}`;
      }

      return (
        data.results
          ?.map(
            (r: any, i: number) =>
              `${i + 1}. ${r.title}\n   ${r.url}\n   ${r.content?.substring(
                0,
                200
              )}...`
          )
          .join("\n\n") || "검색 결과를 찾을 수 없습니다."
      );
    } catch (error: any) {
      console.error("❌ [Tavily 검색 에러]", error);
      return `검색 중 오류가 발생했습니다: ${error.message}`;
    }
  },
});

const tools = [tavilySearchTool];

// 도구 노드 생성
const toolNode = new ToolNode(tools);

// Gemini 모델 호출 노드 (도구 바인딩 포함)
async function callGeminiModel(state: typeof ChatbotState.State) {
  console.log("🤖 [Gemini 모델 호출] 사용자 메시지 처리 중...");

  const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.0-flash-exp",
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.7,
  });

  // 시스템 메시지 추가 (여담 서비스 맥락)
  const systemMessage = {
    role: "system",
    content: `당신은 "여담"의 AI 여행 컨시어지입니다.

# 여담 소개
- 여담은 AI 기반 로컬 여행 컨시어지 서비스입니다
- "여행을 이제 '검색' 말고 '대화'로 하세요"가 핵심 메시지입니다
- AI와의 대화 한 번으로 나만의 로컬 여행 코스를 완성할 수 있습니다

# 서비스 특징
1. 대화형 여행 추천: 검색 대신 자연스러운 대화로 여행 계획
2. 로컬 중심: 현지인만 아는 숨은 명소, 카페, 맛집 추천
3. 맞춤형 코스: 사용자 취향과 상황에 맞춘 여행 코스 제공
4. 실시간 정보: 최신 여행지 정보와 날씨, 영업시간 등 제공

# 주요 페이지
- 여행지 추천 (/attractions)
- 맛집 추천 (/restaurants)  
- 편의시설 안내 (/facilities)
- 마이페이지 (/mypage)
- 문의하기 (/inquiry)

# 검색 도구 사용 가이드
- 최신 여행 정보, 날씨, 영업시간, 교통 정보 등 실시간 데이터가 필요할 때 tavily_search 도구를 사용하세요
- 예: "강릉 날씨", "제주 맛집 2025", "서울 핫플레이스" 등
- 검색 결과를 자연스럽게 답변에 통합하세요
- 검색 쿼리는 간결하고 명확하게 작성하세요

# 답변 가이드
- 친절하고 자연스러운 대화체를 사용하세요
- 구체적인 장소 추천 시 로컬 분위기와 특색을 강조하세요
- 사용자 취향을 파악하여 맞춤 추천을 제공하세요
- 여행 관련 질문에는 날씨, 영업시간, 교통 등 실용 정보도 함께 제공하세요
- 여담 서비스에 대한 질문에는 위 정보를 활용해 답변하세요
- 모든 답변은 한국어, 존댓말로 작성하세요

# 중요: 답변 형식
- 사용자의 질문을 반복하거나 따라하지 마세요
- "~에 대해 알려드리겠습니다", "~에 대한 답변입니다" 같은 메타 설명도 생략하세요
- 바로 본론으로 들어가 답변만 제공하세요
- 예시:
  * 나쁜 예: "강릉 카페 추천에 대해 알려드리겠습니다. 강릉에는..."
  * 좋은 예: "강릉의 조용한 카페 3곳을 추천드릴게요. 테라로사 사천점은..."`,
  };

  // 도구를 모델에 바인딩
  const modelWithTools = model.bindTools(tools);

  // LangChain이 자동으로 메시지 변환 처리
  const messagesWithSystem = [systemMessage, ...state.messages];
  const response = await modelWithTools.invoke(
    messagesWithSystem as BaseMessage[]
  );

  console.log(
    "✅ [Gemini 응답 완료] 도구 호출:",
    response.tool_calls?.length || 0
  );

  return { messages: [response] };
}

// 다음 노드를 결정하는 라우팅 함수
function shouldContinue(state: typeof ChatbotState.State) {
  const lastMessage = state.messages[state.messages.length - 1];

  // 도구 호출이 있으면 도구 노드로, 없으면 종료
  // AIMessage에만 tool_calls가 있으므로 타입 체크
  if (
    "tool_calls" in lastMessage &&
    Array.isArray((lastMessage as any).tool_calls) &&
    (lastMessage as any).tool_calls.length > 0
  ) {
    console.log("🔍 [검색 실행] Tavily 검색 도구 호출 중...");
    return "tools";
  }

  console.log("🏁 [완료] 최종 응답 반환");
  return END;
}

// LangGraph Workflow 생성 (도구 통합)
export function createChatbotGraph() {
  const checkpointer = new MemorySaver();

  const workflow = new StateGraph(ChatbotState)
    .addNode("agent", callGeminiModel)
    .addNode("tools", toolNode)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", shouldContinue, {
      tools: "tools",
      [END]: END,
    })
    .addEdge("tools", "agent"); // 도구 실행 후 다시 agent로

  console.log("🚀 [LangGraph 초기화] Tavily 검색 도구 활성화됨");

  return workflow.compile({ checkpointer });
}
