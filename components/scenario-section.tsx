"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export function ScenarioSection() {
  return (
    <section className="py-20 px-4 md:px-6 lg:px-8 bg-gradient-to-b from-muted/30 to-background">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4 tracking-wide md:tracking-wider">
            자주 묻는 질문 FAQ
          </h2>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 font-readable">
          <h3 className="text-xl md:text-2xl font-bold text-foreground mb-4">
            여담은 어떤 서비스 인가요?
          </h3>
          <Accordion type="single" collapsible className="w-full font-readable">
            <AccordionItem value="q1">
              <AccordionTrigger>
                Q1. 어떤 문제를 해결하기 위해 이 서비스를 만들었나요?
              </AccordionTrigger>
              <AccordionContent>
                여행 정보를 찾기 위해 여러 앱과 웹사이트를 번거롭게 오가야 하는
                불편, 단순 키워드 검색의 한계, 신뢰하기 어려운 광고성 정보의
                범람, 개인 취향이 반영되지 않는 추천 문제를 해결합니다. 한곳에서
                상황/취향에 맞는 장소를 추천해 탐색 피로를 줄이고 만족도를
                높입니다.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q2">
              <AccordionTrigger>
                Q2. 기존 맛집/여행 앱이나 블로그 검색과 무엇이 다른가요?
              </AccordionTrigger>
              <AccordionContent>
                <span className="font-medium">개인화</span>와{" "}
                <span className="font-medium">신뢰성</span>이 핵심입니다. 단순
                키워드 나열이 아니라 사용자의 상황(예: 비 오는 날 조용한 카페,
                해산물 못 먹는 아이 동반 등)을 반영한 맞춤 추천을 제공하며,
                광고성 리뷰를 걸러 실제 경험 기반의 정보를 제공합니다.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q3">
              <AccordionTrigger>
                Q3. 특별한 여행 경험을 원하는 사람에게 어떤 도움이 되나요?
              </AccordionTrigger>
              <AccordionContent>
                로컬만 아는 숨은 장소와 지역 특색 있는 공간을 발굴해 제안합니다.
                취향을 세밀하게 분석해 현지인 친구가 알려주는 듯한 코스를 받아
                뻔하지 않은, 나만의 이야기가 담긴 여행을 만들 수 있습니다.
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <h3 className="text-xl md:text-2xl font-bold text-foreground mt-8 mb-4">
            여담은 어떤 사용자가 이용하면 좋을까요?
          </h3>
          <Accordion type="single" collapsible className="w-full font-readable">
            <AccordionItem value="q4">
              <AccordionTrigger>
                Q4. 이 서비스는 주로 어떤 사람들을 위한가요?
              </AccordionTrigger>
              <AccordionContent>
                주말에 짧은 국내 여행을 즐기며 숨은 로컬을 탐험하려는 20대
                후반~30대의 로컬 탐험가, 아이 동반 3040 부모, 로컬 문화를 깊게
                체험하고 싶은 외국인 자유 여행객에게 특히 유용합니다.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q5">
              <AccordionTrigger>
                Q5. 여행 계획에 시간을 많이 쓰기 싫어요. 도움이 되나요?
              </AccordionTrigger>
              <AccordionContent>
                정보 파편화와 광고성 정보로 인한 시간 낭비를 줄이는 것이 핵심
                목표입니다. 신뢰 가능한 정보로 취향 맞춤 장소를 효율적으로
                제안해 최소한의 시간으로 최대 만족의 계획을 세울 수 있습니다.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q6">
              <AccordionTrigger>
                Q6. 아이와 함께하는 여행엔 어떻게 활용하나요?
              </AccordionTrigger>
              <AccordionContent>
                유모차 입장 가능한 식당, 아이가 뛰놀기 좋은 마당 있는 카페 등
                상황별 니즈를 반영해 쉽게 찾도록 돕습니다. 맘카페/블로그를
                전전할 필요 없이 편하게 계획할 수 있습니다.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>
    </section>
  );
}
