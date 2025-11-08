"use client";

import { useState, useEffect } from "react";
import { Lightbulb, Navigation, Heart } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel";

export function SolutionSection() {
  const [api, setApi] = useState<CarouselApi | undefined>(undefined);
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // 자동 슬라이드 기능
  useEffect(() => {
    if (!api) {
      return;
    }

    setCurrent(api.selectedScrollSnap());

    const handleSelect = () => {
      setCurrent(api.selectedScrollSnap());
      console.log("[슬라이드 변경] 현재 슬라이드:", api.selectedScrollSnap() + 1);
      // 사용자가 수동으로 슬라이드를 변경한 경우 자동 슬라이드 일시 중지
      setIsPaused(true);
      // 5초 후 자동 슬라이드 재개
      setTimeout(() => {
        setIsPaused(false);
      }, 5000);
    };

    api.on("select", handleSelect);

    return () => {
      api.off("select", handleSelect);
    };
  }, [api]);

  // 자동 슬라이드 실행
  useEffect(() => {
    if (!api || isPaused) {
      return;
    }

    const interval = setInterval(() => {
      api.scrollNext();
      console.log("[자동 슬라이드] 다음 슬라이드로 이동");
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [api, isPaused]);
  const solutions = [
    {
      icon: Lightbulb,
      title: "AI 대화형 추천",
      description: "대화로 맛집, 명소, 숙소를 한 번에",
    },
    {
      icon: Navigation,
      title: "맞춤형 코스 생성",
      description: "이동 동선까지 자동 설계",
    },
    {
      icon: Heart,
      title: "나를 기억하는 AI",
      description: "대화가 쌓일수록 더 똑똑해지는 여행 파트너",
    },
  ];

  return (
    <section id="solution" className="py-20 px-4 md:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#3C6E71]/5 to-[#FFD166]/5" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4 text-balance">
            당신의 여행 컨시어지,
            <br />
            <span className="text-[#3C6E71]">'여담(旅談)'</span>이 해결합니다.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-16">
          {solutions.map((solution, index) => (
            <div
              key={index}
              className="bg-white rounded-3xl p-8 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3C6E71] to-[#3C6E71]/70 flex items-center justify-center mb-6">
                <solution.icon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">
                {solution.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {solution.description}
              </p>
            </div>
          ))}
        </div>

        {/* Testimonials */}
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground text-center mt-48 mb-12 text-balance tracking-wide md:tracking-wider">
            여담을 실제 사용해본 고객 후기
          </h2>

          <div className="max-w-4xl mx-auto relative">
            <Carousel
              setApi={setApi}
              opts={{
                align: "start",
                loop: true,
              }}
              className="w-full"
            >
              <CarouselPrevious 
                className="left-2 md:left-4 bg-white/90 hover:bg-white shadow-lg border-0 z-10" 
              />
              <CarouselNext 
                className="right-2 md:right-4 bg-white/90 hover:bg-white shadow-lg border-0 z-10" 
              />
              <CarouselContent>
                {/* Testimonial 1 - 김나연 */}
                <CarouselItem>
                  <div className="bg-white rounded-3xl p-8 md:p-10 shadow-2xl min-h-[320px] md:min-h-[360px]">
                    <div className="flex flex-col md:flex-row gap-6 md:gap-8 h-full">
                      {/* 왼쪽: 사진 및 고객 정보 */}
                      <div className="flex-shrink-0 flex flex-col items-center md:items-start">
                        <div className="relative mb-3 bg-gradient-to-br from-[#3C6E71]/10 to-[#FFD166]/10 p-2 rounded-xl">
                          <img
                            src="https://images.unsplash.com/photo-1751768542554-2d0469b7093c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwyfHxnYW5nbmV1bmclMjBrb3JlYSUyMHRyYXZlbCUyMGNhZmUlMjB3YWxraW5nfGVufDB8fHx8MTc2MjUxOTkzOXww&ixlib=rb-4.1.0&q=80&w=800"
                            alt="김나연 - 강릉 여행"
                            className="w-72 h-56 md:w-96 md:h-64 rounded-lg object-cover shadow-md"
                            onLoad={() => {
                              console.log("[이미지 로드 성공] 김나연 - 강릉 여행 사진");
                            }}
                            onError={(e) => {
                              console.log("[이미지 로드 실패] 김나연 - 강릉 여행 사진");
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        </div>
                        <div className="w-72 md:w-96 text-center text-sm font-medium text-foreground">
                          김나연 / 2박 3일 강릉 여행
                        </div>
                      </div>

                      {/* 오른쪽: 인터뷰 내용 */}
                      <div className="flex-1 flex flex-col justify-center">
                        <ul className="space-y-5 text-left">
                          <li className="text-base md:text-lg leading-relaxed break-words">
                            카페, 산책로, 숙소까지<br className="hidden md:block" /> 제 취향에 맞춰 한 번에 추천
                          </li>
                          <li className="text-base md:text-lg leading-relaxed break-words">
                            줄 서는 맛집 대신 한적한 코스로<br className="hidden md:block" /> 동선이 편해졌어요
                          </li>
                          <li className="text-base md:text-lg leading-relaxed font-medium text-[#3C6E71] mt-6 break-words">
                            "하루 코스가 자동 정리되어<br className="hidden md:block" /> 준비가 쉬워졌어요"
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </CarouselItem>

                {/* Testimonial 2 - 박지훈 */}
                <CarouselItem>
                  <div className="bg-white rounded-3xl p-8 md:p-10 shadow-2xl min-h-[320px] md:min-h-[360px]">
                    <div className="flex flex-col md:flex-row gap-6 md:gap-8 h-full">
                      {/* 왼쪽: 사진 및 고객 정보 */}
                      <div className="flex-shrink-0 flex flex-col items-center md:items-start">
                        <div className="relative mb-3 bg-gradient-to-br from-[#3C6E71]/10 to-[#FFD166]/10 p-2 rounded-xl">
                          <img
                            src="https://images.unsplash.com/photo-1717147507202-d0be928e3b7f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwxfHxidXNhbiUyMGtvcmVhJTIwYnVzaW5lc3MlMjB0cmF2ZWwlMjBjaXR5fGVufDB8fHx8MTc2MjUxOTk0MHww&ixlib=rb-4.1.0&q=80&w=800"
                            alt="박지훈 - 부산 출장"
                            className="w-72 h-56 md:w-96 md:h-64 rounded-lg object-cover shadow-md"
                            onLoad={() => {
                              console.log("[이미지 로드 성공] 박지훈 - 부산 출장 사진");
                            }}
                            onError={(e) => {
                              console.log("[이미지 로드 실패] 박지훈 - 부산 출장 사진");
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        </div>
                        <div className="w-72 md:w-96 text-center text-sm font-medium text-foreground">
                          박지훈 / 1박 2일 부산 출장
                        </div>
                      </div>

                      {/* 오른쪽: 인터뷰 내용 */}
                      <div className="flex-1 flex flex-col justify-center">
                        <ul className="space-y-5 text-left">
                          <li className="text-base md:text-lg leading-relaxed break-words">
                            회의 일정 사이 최적 동선으로<br className="hidden md:block" /> 점심/저녁 추천
                          </li>
                          <li className="text-base md:text-lg leading-relaxed break-words">
                            취향(매운맛 선호) 반영된 맛집이<br className="hidden md:block" /> 마음에 들었어요
                          </li>
                          <li className="text-base md:text-lg leading-relaxed font-medium text-[#3C6E71] mt-6 break-words">
                            "검색보다 대화가 훨씬<br className="hidden md:block" /> 빠르고 정확했어요"
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </CarouselItem>

                {/* Testimonial 3 - 이서준 */}
                <CarouselItem>
                  <div className="bg-white rounded-3xl p-8 md:p-10 shadow-2xl min-h-[320px] md:min-h-[360px]">
                    <div className="flex flex-col md:flex-row gap-6 md:gap-8 h-full">
                      {/* 왼쪽: 사진 및 고객 정보 */}
                      <div className="flex-shrink-0 flex flex-col items-center md:items-start">
                        <div className="relative mb-3 bg-gradient-to-br from-[#3C6E71]/10 to-[#FFD166]/10 p-2 rounded-xl">
                          <img
                            src="https://images.unsplash.com/photo-1650094460868-468d9209b53b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwzfHxqZWp1JTIwa29yZWElMjBmYW1pbHklMjB0cmF2ZWwlMjB2YWNhdGlvbnxlbnwwfHx8fDE3NjI1MTk5NDF8MA&ixlib=rb-4.1.0&q=80&w=800"
                            alt="이서준 - 제주 가족 여행"
                            className="w-72 h-56 md:w-96 md:h-64 rounded-lg object-cover shadow-md"
                            onLoad={() => {
                              console.log("[이미지 로드 성공] 이서준 - 제주 가족 여행 사진");
                            }}
                            onError={(e) => {
                              console.log("[이미지 로드 실패] 이서준 - 제주 가족 여행 사진");
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        </div>
                        <div className="w-72 md:w-96 text-center text-sm font-medium text-foreground">
                          이서준 / 가족과 제주 3박
                        </div>
                      </div>

                      {/* 오른쪽: 인터뷰 내용 */}
                      <div className="flex-1 flex flex-col justify-center">
                        <ul className="space-y-5 text-left">
                          <li className="text-base md:text-lg leading-relaxed break-words">
                            아이 동선 고려한 코스로<br className="hidden md:block" /> 이동 스트레스가 줄었어요
                          </li>
                          <li className="text-base md:text-lg leading-relaxed break-words">
                            비 오는 날 대체 코스까지<br className="hidden md:block" /> 자동으로 제안
                          </li>
                          <li className="text-base md:text-lg leading-relaxed font-medium text-[#3C6E71] mt-6 break-words">
                            "숙소-맛집-명소가<br className="hidden md:block" /> 자연스럽게 이어졌어요"
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </CarouselItem>
              </CarouselContent>
            </Carousel>
          </div>
        </div>
      </div>
    </section>
  );
}
