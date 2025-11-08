"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function HeroSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      id: 1,
      image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwxfHxvcGVuJTIwbGFuZHNjYXBlJTIwdHJhdmVsJTIwZnJlZWRvbXxlbnwwfHx8fHwxNzYyNTE5OTQ1fDA&ixlib=rb-4.1.0&q=80&w=1920",
      title: "자유로운 여행",
      description: "탁 트인 풍경과 함께하는 자유로운 여행의 시작",
    },
    {
      id: 2,
      image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwxfHxmb3Jlc3QlMjBoZWFsaW5nJTIwcmVsYXhpbmclMjBuYXR1cmV8ZW58MHx8fHx8MTc2MjUxOTk0Nnww&ixlib=rb-4.1.0&q=80&w=1920",
      title: "힐링의 순간",
      description: "숲속에서 느끼는 평온과 힐링의 시간",
    },
    {
      id: 3,
      image: "https://images.unsplash.com/photo-1584932246941-64032bfcbf5b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4MTU3Nzh8MHwxfHNlYXJjaHwxfHxjb3VwbGUlMjBjeWNsaW5nJTIwYmljeWNsZSUyMGhpbGwlMjBvY2VhbiUyMHZpZXclMjBzY2VuaWMlMjBsYW5kc2NhcGV8ZW58MHwwfHx8MTc2MjUyMjE2OHww&ixlib=rb-4.1.0&q=80&w=1920",
      title: "아름다운 여정",
      description: "바다가 보이는 언덕에서 만끽하는 자유로운 순간",
    },
  ];

  // 자동 슬라이드 기능
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
      console.log(`[히어로 슬라이드] 자동 전환: 슬라이드 ${(currentSlide + 1) % slides.length + 1}`);
    }, 5000); // 5초마다 자동 전환

    return () => clearInterval(interval);
  }, [currentSlide, slides.length]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
    console.log(`[히어로 슬라이드] 수동 전환: 슬라이드 ${index + 1}`);
  };

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
    console.log(`[히어로 슬라이드] 이전 슬라이드로 이동`);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
    console.log(`[히어로 슬라이드] 다음 슬라이드로 이동`);
  };

  return (
    <section className="relative h-screen w-full overflow-hidden">
      {/* 슬라이드 컨테이너 */}
      <div className="relative h-full w-full">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === currentSlide ? "opacity-100 z-10" : "opacity-0 z-0"
            }`}
          >
            <div className="relative h-full w-full">
              {/* 배경 이미지 */}
              <div 
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${slide.image})` }}
              />
              <img
                src={slide.image}
                alt={slide.title}
                className="w-full h-full object-cover"
                onLoad={() => {
                  console.log(`[이미지 로드 성공] ${slide.title} 슬라이드 이미지`);
                }}
                onError={(e) => {
                  console.log(`[이미지 로드 실패] ${slide.title} 슬라이드 이미지`);
                  e.currentTarget.style.display = "none";
                }}
              />
              {/* 그라데이션 오버레이 */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/60 z-10" />
              
              {/* 텍스트 오버레이 */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="text-center text-white px-4 max-w-4xl">
                  <h2 className="text-5xl md:text-7xl font-bold mb-4 drop-shadow-lg">
                    {slide.title}
                  </h2>
                  <p className="text-xl md:text-2xl text-white/90 drop-shadow-md">
                    {slide.description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 네비게이션 화살표 */}
      <button
        onClick={goToPrevious}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-3 transition-all"
        aria-label="이전 슬라이드"
      >
        <ChevronLeft className="w-6 h-6 text-white" />
      </button>
      <button
        onClick={goToNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-3 transition-all"
        aria-label="다음 슬라이드"
      >
        <ChevronRight className="w-6 h-6 text-white" />
      </button>

      {/* 인디케이터 */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex gap-2">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`h-2 rounded-full transition-all ${
              index === currentSlide
                ? "w-8 bg-white"
                : "w-2 bg-white/50 hover:bg-white/75"
            }`}
            aria-label={`슬라이드 ${index + 1}로 이동`}
          />
        ))}
      </div>
    </section>
  );
}

