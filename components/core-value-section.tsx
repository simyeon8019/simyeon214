"use client";

import { useState } from "react";
import { BarChart3, Heart, Accessibility } from "lucide-react";

export function CoreValueSection() {
  const [flippedCards, setFlippedCards] = useState<boolean[]>([false, false, false]);

  const values = [
    {
      icon: BarChart3,
      title: "데이터 기반 인사이트",
      description: "지역 소상공인이 업체 등록 시 자신의 가게를 선택한 이유를 분석한 대시보드 형태의 데이터 제공",
      image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwxfHxkYXNoYm9hcmQlMjBhbmFseXRpY3MlMjBkYXRhfGVufDB8fHx8fDE3NjI1MTk5NDJ8MA&ixlib=rb-4.1.0&q=80&w=800",
    },
    {
      icon: Heart,
      title: "공익적 가치 실현",
      description: "지역 소상공인 및 관광객에게 합리적인 가격으로 정보 및 인프라 제공",
      image: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwxfHxjb21tdW5pdHklMjBoZWxwJTIwc29jaWFsJTIwc2VydmljZXxlbnwwfHx8fHwxNzYyNTE5OTQzfDA&ixlib=rb-4.1.0&q=80&w=800",
    },
    {
      icon: Accessibility,
      title: "모두를 위한 접근성",
      description: "사회적 약자분들이 편리하게 지자체 시설을 이용할 수 있도록 코스 추천 시 편의시설을 포함한 코스로 추천",
      image: "https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwxfHxhY2Nlc3NpYmlsaXR5JTIwd2hlZWxjaGFpciUyMHJhbXB8ZW58MHx8fHx8MTc2MjUxOTk0NHww&ixlib=rb-4.1.0&q=80&w=800",
    },
  ];

  const handleCardClick = (index: number) => {
    const newFlippedCards = [...flippedCards];
    newFlippedCards[index] = !newFlippedCards[index];
    setFlippedCards(newFlippedCards);
    console.log(`[카드 뒤집기] 카드 ${index + 1} ${newFlippedCards[index] ? "뒤집힘" : "원래대로"}`);
  };

  return (
    <section id="values" className="py-20 px-4 md:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#FFD166]/10 via-background to-[#3C6E71]/10" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <div className="inline-block mb-4 px-4 py-2 bg-[#3C6E71]/10 rounded-full">
            <span className="text-sm font-medium text-[#3C6E71]">
              핵심 가치
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4 tracking-wide md:tracking-wider">
            여담과 함께하면 더 좋은이유
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {values.map((value, index) => (
            <div
              key={index}
              className="relative h-[400px] perspective-1000"
              onClick={() => handleCardClick(index)}
            >
              <div
                className={`relative w-full h-full transition-transform duration-700 transform-style-preserve-3d cursor-pointer ${
                  flippedCards[index] ? "rotate-y-180" : ""
                }`}
              >
                {/* 앞면 */}
                <div className="absolute inset-0 backface-hidden bg-white rounded-3xl p-8 shadow-lg flex flex-col items-center justify-center">
                  <div className="relative mb-6 w-full h-48 rounded-xl overflow-hidden">
                    <img
                      src={value.image}
                      alt={value.title}
                      className="w-full h-full object-cover"
                      onLoad={() => {
                        console.log(`[이미지 로드 성공] ${value.title} 카드 이미지`);
                      }}
                      onError={(e) => {
                        console.log(`[이미지 로드 실패] ${value.title} 카드 이미지`);
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground mb-4 text-center">
                    {value.title}
                  </h3>
                  <p className="text-muted-foreground text-center text-sm">
                    클릭하세요
                  </p>
                </div>

                {/* 뒷면 */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-white rounded-3xl p-8 shadow-lg flex flex-col justify-center">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FFD166] to-[#FFD166]/60 flex items-center justify-center mb-6">
                    <value.icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground mb-4">
                    {value.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {value.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
