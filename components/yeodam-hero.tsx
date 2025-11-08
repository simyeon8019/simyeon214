"use client";

import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function YeodamHero() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [filterType, setFilterType] = useState<"accuracy" | "latest">("accuracy");
  const [typingText, setTypingText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showCursor, setShowCursor] = useState(true);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [convenienceFacility, setConvenienceFacility] = useState<string>("");
  const [withChildren, setWithChildren] = useState(false);
  const [withPets, setWithPets] = useState(false);
  const [showClickHere, setShowClickHere] = useState(true);
  const [showArrowHint, setShowArrowHint] = useState(false);

  const exampleQuery = "강원도 지역에 부모님을 모시고 바다가 보이는 가게의 짬뽕 순두부를 먹으러 가고 싶어.";

  // 커서 깜빡임 효과
  useEffect(() => {
    if (isTyping) {
      const blinkInterval = setInterval(() => {
        setShowCursor((prev) => !prev);
      }, 500); // 0.5초마다 깜빡임

      return () => {
        clearInterval(blinkInterval);
      };
    } else {
      setShowCursor(true);
    }
  }, [isTyping]);

  // 타자 효과 애니메이션
  useEffect(() => {
    if (isTyping && typingText.length < exampleQuery.length) {
      typingTimeoutRef.current = setTimeout(() => {
        setTypingText(exampleQuery.slice(0, typingText.length + 1));
      }, 50); // 한 글자씩 50ms 간격으로 입력
    } else if (isTyping && typingText.length === exampleQuery.length) {
      setIsTyping(false);
      console.log("[타자 효과] 예시 검색어 입력 완료");
    }

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [isTyping, typingText, exampleQuery]);

  // 예시 검색어로 검색 실행
  const handleExampleClick = () => {
    setIsTyping(true);
    setTypingText("");
    setSearchQuery("");
    setShowClickHere(false); // "클릭하세요" 숨기기
    console.log("[검색 실행] 예시 검색어 클릭 - 타자 효과 시작");
  };

  // 타자 효과가 완료되면 검색창에 반영
  useEffect(() => {
    if (!isTyping && typingText === exampleQuery && typingText.length > 0) {
      setSearchQuery(typingText);
      setShowArrowHint(true); // 화살표 버튼 힌트 표시
      console.log("[타자 효과] 검색어 입력 완료 - 화살표 버튼 클릭 대기");
    }
  }, [isTyping, typingText, exampleQuery]);

  // 검색 실행
  const handleSearch = () => {
    if (searchQuery.trim()) {
      setShowResults(true);
      setShowArrowHint(false); // 검색 실행 시 힌트 숨기기
      console.log("[검색 실행] 검색어:", searchQuery);
      console.log("[검색 실행] 필터 타입:", filterType);
    }
  };

  // Enter 키 처리
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  // 키워드 하이라이트 함수
  const highlightKeywords = (text: string, keywords: string[]) => {
    let highlightedText = text;
    keywords.forEach((keyword) => {
      const regex = new RegExp(`(${keyword})`, "gi");
      highlightedText = highlightedText.replace(
        regex,
        '<mark class="bg-yellow-200 px-1 rounded">$1</mark>'
      );
    });
    return highlightedText;
  };

  // 검색 결과 데이터 (예시)
  const searchResults = [
    {
      id: 1,
      title: "강원도 바다뷰 짬뽕 순두부 맛집 - 부모님과 함께하기 좋은 식당",
      description: "강원도 해안가에 위치한 바다가 보이는 식당으로, 신선한 짬뽕과 순두부를 제공합니다. 부모님과 함께 편안하게 식사할 수 있는 분위기입니다.",
      keywords: ["강원도", "바다", "짬뽕", "순두부", "부모님"],
      matchScore: 95,
      imageUrl: "https://images.unsplash.com/photo-1573470571028-a0ca7a723959?w=400&h=400&fit=crop",
    },
    {
      id: 2,
      title: "강원도 해안가 순두부 짬뽕 전문점 - 바다 전망 좋은 맛집",
      description: "강원도 해안가에서 바다를 바라보며 즐기는 순두부와 짬뽕 전문점입니다. 부모님과 함께 가족 단위로 방문하기 좋은 식당입니다.",
      keywords: ["강원도", "해안가", "순두부", "짬뽕", "바다"],
      matchScore: 92,
      imageUrl: "https://images.unsplash.com/photo-1625540002162-00320b5c6b63?w=400&h=400&fit=crop",
    },
    {
      id: 3,
      title: "강원도 바다 전망 좋은 짬뽕 순두부 맛집 추천",
      description: "강원도 지역에서 바다 전망을 즐기며 맛있는 짬뽕과 순두부를 드실 수 있는 식당입니다. 부모님 모시고 가기 좋은 분위기입니다.",
      keywords: ["강원도", "바다", "짬뽕", "순두부", "전망"],
      matchScore: 88,
      imageUrl: "https://images.unsplash.com/photo-1746718547557-1a0e05bed94b?w=400&h=400&fit=crop",
    },
  ];

  // 검색어에서 키워드 추출
  const extractKeywords = (query: string) => {
    const keywords = ["강원도", "부모님", "바다", "짬뽕", "순두부", "가게"];
    return keywords.filter((keyword) => query.includes(keyword));
  };

  const keywords = extractKeywords(searchQuery || exampleQuery);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-24 pb-16 px-4 md:px-6 lg:px-8">
      <div className="relative z-10 max-w-6xl mx-auto w-full">
        <div className="text-center mb-8">
          <div className="inline-block mb-6 px-4 py-2 bg-[#FFD166]/20 rounded-full">
            <span className="text-sm font-medium text-[#3C6E71]">
              🌿 AI 기반 로컬 여행 컨시어지
            </span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-foreground mb-6 leading-tight text-balance">
            여행, 이제 '검색' 말고
            <br />
            <span className="text-[#3C6E71]">'대화'</span>로 하세요.
          </h1>

          <p className="text-xl md:text-2xl text-muted-foreground mb-12 text-balance max-w-2xl mx-auto">
            AI와의 대화 한 번으로
            <br className="md:hidden" /> 나만의 로컬 여행 코스 완성 🌿
          </p>
        </div>

        {/* 검색 섹션 */}
        <div className="bg-white rounded-3xl shadow-2xl p-6 md:p-8">
          {/* 사용법 Tip */}
          <div className="mb-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
            <p className="text-sm text-blue-900 mb-2 font-medium">
              💡 사용법 Tip
            </p>
            <p className="text-sm text-blue-800 mb-3">
              실제 사용 방법에 대한 이해를 돕기 위해서 <strong className="font-bold text-blue-900">아래 문구를 클릭하시고</strong> <strong className="font-bold text-blue-900">화살표 버튼을 클릭하시면</strong> 검색결과 예시가 나타납니다.
            </p>
            <div className="relative">
              <button
                onClick={handleExampleClick}
                className="text-left w-full p-3 bg-white rounded-lg border-2 border-blue-300 hover:border-blue-400 transition-colors text-sm text-blue-900"
              >
                <span className="text-blue-600">예시: </span>
                {exampleQuery}
              </button>
              {showClickHere && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500 font-medium text-xs animate-blink">
                  클릭하세요
                </span>
              )}
            </div>
          </div>

          {/* 검색창 */}
          <div className="relative">
            <div className="flex items-center gap-3 w-full border-2 border-gray-200 rounded-lg px-6 py-4 hover:border-[#3C6E71] focus-within:border-[#3C6E71] transition-colors shadow-sm">
              <svg
                className="w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <Input
                type="text"
                value={isTyping ? typingText + (showCursor ? "|" : "") : searchQuery}
                onChange={(e) => {
                  if (!isTyping) {
                    setSearchQuery(e.target.value);
                  }
                }}
                onKeyPress={handleKeyPress}
                placeholder={isTyping ? "" : "여행 계획을 자세히 설명해주세요..."}
                className="flex-1 border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-base md:text-lg"
                disabled={isTyping}
                style={isTyping ? { caretColor: 'transparent' } : {}}
              />
              <div className="relative">
                <button
                  onClick={handleSearch}
                  className={`p-2 hover:bg-gray-100 rounded-full transition-colors ${
                    showArrowHint ? "border-2 border-blue-500 animate-pulse-border" : ""
                  }`}
                  aria-label="검색"
                >
                  <svg
                    className="w-5 h-5 text-[#3C6E71]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                    />
                  </svg>
                </button>
                {showArrowHint && (
                  <span className="absolute -right-12 top-1/2 -translate-y-1/2 text-blue-500 font-medium text-xs animate-blink whitespace-nowrap">
                    클릭
                  </span>
                )}
              </div>
            </div>

            {/* 음성/텍스트 검색 안내 */}
            <div className="mt-4 flex items-center justify-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                  />
                </svg>
                <span>음성 검색</span>
              </div>
              <div className="w-1 h-1 bg-muted-foreground rounded-full"></div>
              <div className="flex items-center gap-2">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                <span>텍스트 검색</span>
              </div>
            </div>

          </div>

          {/* 검색 결과 */}
          {showResults && (
            <div className="mt-8 pt-6 border-t">
              {/* 필터링 섹션 */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm font-medium text-foreground mb-3">
                  🔍 검색 결과 필터링
                </p>
                <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                  {/* 편의시설 선택 */}
                  <div className="flex items-center gap-3">
                    <Label htmlFor="convenience-facility" className="text-sm font-medium text-foreground whitespace-nowrap">
                      편의시설:
                    </Label>
                    <Select
                      value={convenienceFacility}
                      onValueChange={(value) => {
                        setConvenienceFacility(value);
                        console.log("[필터 변경] 편의시설 선택:", value);
                        console.log("[검색 결과 업데이트] 필터 적용으로 검색 결과 재정렬");
                      }}
                    >
                      <SelectTrigger id="convenience-facility" className="w-[180px]">
                        <SelectValue placeholder="선택하세요" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nursing-room">수유실</SelectItem>
                        <SelectItem value="restroom">화장실</SelectItem>
                        <SelectItem value="elevator">승강기</SelectItem>
                        <SelectItem value="escalator">에스컬레이터</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* 체크박스 옵션 */}
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="with-children"
                        checked={withChildren}
                        onCheckedChange={(checked) => {
                          setWithChildren(checked === true);
                          console.log("[필터 변경] 유아동반:", checked === true);
                          console.log("[검색 결과 업데이트] 필터 적용으로 검색 결과 재정렬");
                        }}
                      />
                      <Label
                        htmlFor="with-children"
                        className="text-sm font-normal cursor-pointer"
                      >
                        유아동반
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="with-pets"
                        checked={withPets}
                        onCheckedChange={(checked) => {
                          setWithPets(checked === true);
                          console.log("[필터 변경] 반려동물동반가능:", checked === true);
                          console.log("[검색 결과 업데이트] 필터 적용으로 검색 결과 재정렬");
                        }}
                      />
                      <Label
                        htmlFor="with-pets"
                        className="text-sm font-normal cursor-pointer"
                      >
                        반려동물동반가능
                      </Label>
                    </div>
                  </div>
                </div>
              </div>

              {/* 필터링 버튼 */}
              <div className="flex items-center gap-3 mb-6">
                <span className="text-sm text-muted-foreground">정렬:</span>
                <div className="flex gap-2">
                  <Button
                    variant={filterType === "accuracy" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setFilterType("accuracy");
                      console.log("[필터 변경] 정확도 순으로 변경");
                    }}
                  >
                    정확도
                  </Button>
                  <Button
                    variant={filterType === "latest" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setFilterType("latest");
                      console.log("[필터 변경] 최신데이터 순으로 변경");
                    }}
                  >
                    최신데이터
                  </Button>
                </div>
              </div>

              {/* 키워드 표시 */}
              {keywords.length > 0 && (
                <div className="mb-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <p className="text-sm text-yellow-900 mb-2 font-medium">
                    검색 키워드:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {keywords.map((keyword, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-yellow-200 text-yellow-900 rounded-full text-sm font-medium"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-yellow-800 mt-3">
                    아래 검색 결과가 가장 많이 일치합니다.
                  </p>
                </div>
              )}

              {/* 검색 결과 리스트 */}
              <div className="space-y-4">
                {searchResults.map((result, index) => (
                  <div
                    key={result.id}
                    className="p-5 border rounded-xl hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start gap-4">
                      {/* 순위 번호 */}
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#3C6E71] text-white flex items-center justify-center font-bold">
                        {index + 1}
                      </div>
                      {/* 식당 이미지 */}
                      <div className="flex-shrink-0 w-24 h-24 md:w-32 md:h-32 bg-gray-200 rounded-lg overflow-hidden flex items-center justify-center">
                        <img
                          src={result.imageUrl}
                          alt={result.title}
                          className="w-full h-full object-cover min-w-full min-h-full"
                          onError={(e) => {
                            console.log("[이미지 로드 실패] 이미지 URL:", result.imageUrl);
                            // 기본 순두부찌개 이미지로 대체
                            e.currentTarget.src = "https://images.unsplash.com/photo-1573470571028-a0ca7a723959?w=400&h=400&fit=crop";
                          }}
                          onLoad={() => {
                            console.log("[이미지 로드 성공] 검색 결과:", result.title);
                          }}
                        />
                      </div>
                      {/* 검색 결과 내용 */}
                      <div className="flex-1">
                        <h3
                          className="text-lg font-semibold mb-2"
                          dangerouslySetInnerHTML={{
                            __html: highlightKeywords(result.title, keywords),
                          }}
                        />
                        <p
                          className="text-muted-foreground text-sm leading-relaxed"
                          dangerouslySetInnerHTML={{
                            __html: highlightKeywords(
                              result.description,
                              keywords
                            ),
                          }}
                        />
                        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                          <span>일치도: {result.matchScore}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
