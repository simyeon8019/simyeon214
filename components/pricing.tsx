"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: "₩0",
    period: "",
    description: "데모 버전 이용자",
    features: ["우리동네 맛집 정보", "관광/명소 정보", "대중교통 정보"],
    cta: "",
    popular: false,
  },
  {
    name: "Premium",
    price: "₩3,900",
    period: "/월",
    description: "구독 이용자",
    features: [
      "여행 코스 저장/공유/수정 무제한",
      "광고 제거",
      "프리미엄 전용 코스(편의시설 정보 포함)",
    ],
    cta: "구독하기",
    popular: true,
  },
  {
    name: "B2B",
    price: "논의 후 결정",
    period: "",
    description: "지역 소상공인/자영업자 마케팅",
    features: [
      "소상공인 매장 대시보드 제공",
      "지역 타겟 맞춤 추천",
      "관광시설 예약 및 정보 제공",
    ],
    cta: "영업팀에 문의",
    popular: false,
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="bg-background py-20 sm:py-28 px-4 md:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mx-auto max-w-2xl text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4 text-balance tracking-wide md:tracking-wider">
            요금제
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            필요에 맞게 선택하세요. 언제든 변경할 수 있어요.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={`relative border-border/40 w-full flex flex-col ${
                plan.popular ? "border-accent shadow-lg shadow-accent/20" : ""
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center rounded-full bg-accent px-4 py-1 text-sm font-medium text-accent-foreground">
                    추천
                  </span>
                </div>
              )}
              <CardHeader>
                <CardTitle className="text-3xl break-words">{plan.name}</CardTitle>
                <CardDescription className="text-lg break-words leading-relaxed">
                  {plan.description}
                </CardDescription>
                <div className="mt-4">
                  <span className={`break-words ${
                    plan.name === "B2B" 
                      ? "text-2xl font-semibold text-gray-600" 
                      : "text-5xl font-bold text-foreground"
                  }`}>
                    {plan.price}
                  </span>
                  {plan.period && (
                    <span className="text-lg text-muted-foreground">{plan.period}</span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex-1 pb-6">
                <ul className="space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3">
                      <Check className="h-5 w-5 shrink-0 text-accent mt-0.5" />
                      <span className="text-base text-card-foreground break-words leading-relaxed">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              {plan.cta && (
                <CardFooter className="pt-6 mt-auto">
                  {plan.cta === "구독하기" ? (
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button className="w-full h-12 min-h-[48px] py-3 px-6 text-lg leading-none" variant="default">
                          {plan.cta}
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>서비스 오픈 예정</DialogTitle>
                          <DialogDescription>
                            추후 서비스 오픈 되었을 때 진행 가능합니다.
                          </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                          <DialogClose asChild>
                            <Button>확인</Button>
                          </DialogClose>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  ) : (
                    <Button
                      className="w-full h-12 min-h-[48px] py-3 px-6 text-lg leading-none"
                      variant="outline"
                    >
                      {plan.cta}
                    </Button>
                  )}
                </CardFooter>
              )}
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
