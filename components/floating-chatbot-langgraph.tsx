"use client";

import { useState, useRef, useEffect } from "react";
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  RotateCcw,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  sendChatMessageWithLangGraph,
  getChatHistory,
  type ChatMessage,
} from "@/actions/chatbot-langgraph";

// UUID 생성 (thread_id용)
function generateThreadId() {
  return `thread_${Date.now()}_${Math.random().toString(36).substring(7)}`;
}

export function FloatingChatbotLangGraph() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "안녕하세요! 여담 AI입니다. 여행 계획이나 로컬 추천이 필요하신가요? 🌿",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [threadId, setThreadId] = useState<string>("");
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 컴포넌트 마운트 시 thread_id 생성
  useEffect(() => {
    setThreadId(generateThreadId());
  }, []);

  // 메시지 추가 시 스크롤 하단으로 이동
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // 챗봇 열릴 때 입력창 포커스
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading || !threadId) return;

    const userMessage = input.trim();
    setInput("");
    setIsLoading(true);

    // 사용자 메시지 추가
    const newMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: userMessage },
    ];
    setMessages(newMessages);

    // 스트리밍 응답용 빈 메시지 추가
    const assistantMessageIndex = newMessages.length;
    setMessages([...newMessages, { role: "assistant", content: "" }]);

    try {
      // 스트리밍 API 호출
      const response = await fetch("/api/chat-stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: userMessage, threadId }),
      });

      if (!response.ok) {
        throw new Error("Stream failed");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let streamedContent = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value, { stream: true });
          streamedContent += text;

          // 실시간으로 메시지 업데이트
          setMessages((prev) => {
            const updated = [...prev];
            updated[assistantMessageIndex] = {
              role: "assistant",
              content: streamedContent,
            };
            return updated;
          });
        }
      }
    } catch (error) {
      console.error("Streaming error:", error);
      setMessages((prev) => {
        const updated = [...prev];
        updated[assistantMessageIndex] = {
          role: "assistant",
          content:
            "죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
        };
        return updated;
      });
    } finally {
      setIsLoading(false);
      // 추천 질문 생성 (백그라운드로 실행)
      fetchSuggestedQuestions();
    }
  };

  // 추천 질문 가져오기
  const fetchSuggestedQuestions = async () => {
    try {
      const response = await fetch("/api/suggest-questions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ recentMessages: messages }),
      });

      if (response.ok) {
        const data = await response.json();
        setSuggestedQuestions(data.suggestions || []);
      }
    } catch (error) {
      console.error("Failed to fetch suggestions:", error);
      setSuggestedQuestions([]);
    }
  };

  // 선택지 클릭 핸들러
  const handleSuggestionClick = async (question: string) => {
    if (!threadId || isLoading) return;

    setSuggestedQuestions([]);
    setInput("");
    setIsLoading(true);

    // 사용자 메시지 추가
    const newMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: question },
    ];
    setMessages(newMessages);

    // 스트리밍 응답용 빈 메시지 추가
    const assistantMessageIndex = newMessages.length;
    setMessages([...newMessages, { role: "assistant", content: "" }]);

    try {
      // 스트리밍 API 호출
      const response = await fetch("/api/chat-stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: question, threadId }),
      });

      if (!response.ok) {
        throw new Error("Stream failed");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let streamedContent = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value, { stream: true });
          streamedContent += text;

          // 실시간으로 메시지 업데이트
          setMessages((prev) => {
            const updated = [...prev];
            updated[assistantMessageIndex] = {
              role: "assistant",
              content: streamedContent,
            };
            return updated;
          });
        }
      }
    } catch (error) {
      console.error("Streaming error:", error);
      setMessages((prev) => {
        const updated = [...prev];
        updated[assistantMessageIndex] = {
          role: "assistant",
          content:
            "죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
        };
        return updated;
      });
    } finally {
      setIsLoading(false);
      // 추천 질문 생성 (백그라운드로 실행)
      fetchSuggestedQuestions();
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 대화 초기화 (새 thread_id 생성)
  const handleReset = () => {
    setThreadId(generateThreadId());
    setMessages([
      {
        role: "assistant",
        content:
          "새로운 여행 계획을 시작하시나요? 어디로 떠나시고 싶으세요? 🗺️",
      },
    ]);
  };

  // 대화 이력 불러오기
  const handleLoadHistory = async () => {
    if (!threadId) return;
    setIsLoading(true);
    try {
      const result = await getChatHistory(threadId);
      if (result.ok && result.messages.length > 0) {
        setMessages(result.messages);
      }
    } catch (error) {
      console.error("Load history error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* 플로팅 버튼 */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-[#3C6E71] hover:bg-[#2d5456] text-white rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110"
          aria-label="챗봇 열기"
        >
          <MessageCircle className="w-8 h-8" />
        </button>
      )}

      {/* 챗봇 대화창 */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[380px] h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200">
          {/* 헤더 - 상단 고정 */}
          <div className="bg-gradient-to-r from-[#3C6E71] to-[#2d5456] text-white p-4 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg">여담 AI</h3>
                <p className="text-xs text-white/80">당신의 여행 파트너</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleLoadHistory}
                className="hover:bg-white/20 p-2 rounded-full transition-colors"
                aria-label="대화 이력 불러오기"
                title="대화 이력 불러오기"
                disabled={isLoading}
              >
                <History className="w-4 h-4" />
              </button>
              <button
                onClick={handleReset}
                className="hover:bg-white/20 p-2 rounded-full transition-colors"
                aria-label="대화 초기화"
                title="새 대화 시작"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="hover:bg-white/20 p-2 rounded-full transition-colors"
                aria-label="챗봇 닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 메시지 영역 */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 scroll-smooth"
            style={{ scrollbarWidth: "thin" }}
          >
            <div className="space-y-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                      msg.role === "user"
                        ? "bg-[#3C6E71] text-white"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {msg.content}
                    </p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-2xl px-4 py-2 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#3C6E71]" />
                    <span className="text-sm text-gray-600">
                      답변 생성 중...
                    </span>
                  </div>
                </div>
              )}

              {/* 추천 질문 버튼들 */}
              {!isLoading && suggestedQuestions.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs text-gray-500 font-medium">
                    💡 이런 질문은 어떠세요?
                  </p>
                  <div className="flex flex-col gap-2">
                    {suggestedQuestions.map((question, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSuggestionClick(question)}
                        className="text-left px-4 py-2 bg-[#FFD166]/10 hover:bg-[#FFD166]/20 text-[#3C6E71] rounded-xl text-sm transition-colors border border-[#FFD166]/30"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 입력 영역 - 하단 고정 */}
          <div className="p-4 border-t border-gray-200 bg-gray-50 flex-shrink-0">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="메시지를 입력하세요..."
                disabled={isLoading}
                className="flex-1 rounded-full border-2 focus:border-[#3C6E71] bg-white"
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="rounded-full w-12 h-12 p-0 bg-[#3C6E71] hover:bg-[#2d5456] flex-shrink-0"
                aria-label="전송"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
            {threadId && (
              <p className="text-xs text-gray-400 mt-2 text-center">
                Thread: {threadId.substring(0, 20)}...
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
