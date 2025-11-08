"use client";

import type React from "react";

import { useState } from "react";
import { saveWaitingListToNotion } from "@/actions/notion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2 } from "lucide-react";

export function WaitingListSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(""); // 문의 내용
  const [phone, setPhone] = useState(""); // 전화번호
  const [budget, setBudget] = useState(""); // 견적
  const [company, setCompany] = useState(""); // 회사 이름
  const [position, setPosition] = useState(""); // 직급

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await saveWaitingListToNotion({
        name,
        email,
        message,
        phone,
        budget,
        company,
        position,
      });
      setIsSubmitted(true);
    } catch (err) {
      console.error("Failed to save to Notion", err);
      alert("저장 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <section
        id="waiting-list"
        className="py-20 px-4 md:px-6 lg:px-8 bg-gradient-to-br from-[#3C6E71] to-[#2d5456]"
      >
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mx-auto text-center">
          <div className="bg-white rounded-3xl p-12 shadow-2xl">
            <div className="w-20 h-20 rounded-full bg-[#FFD166] flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              문의하기 완료! 영업팀 담당자분이 확인 후 연락드리겠습니다.
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              출시되면 가장 먼저 알려드릴게요.
            </p>
            <Button
              size="lg"
              className="bg-[#3C6E71] hover:bg-[#2d5456] text-white rounded-full px-8"
              onClick={() => window.open("https://instagram.com", "_blank")}
            >
              인스타그램 팔로우하기
            </Button>
          </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="waiting-list"
      className="py-20 px-4 md:px-6 lg:px-8 bg-gradient-to-br from-[#3C6E71] to-[#2d5456]"
    >
      <div className="max-w-6xl mx-auto">
        <div className="relative z-10 max-w-2xl mx-auto text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 text-balance">
          곧, 당신의 여행이 달라집니다.
        </h2>
        <p className="text-xl text-white/90 mb-12">
          지금 등록하면 출시 소식을 가장 먼저 받아보세요.
        </p>

        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Input
                type="text"
                placeholder="이름"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
            </div>
            <div>
              <Input
                type="email"
                placeholder="이메일"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
            </div>
            <div>
              <Textarea
                placeholder="문의 내용"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-28 text-base rounded-2xl border-2 focus:border-[#3C6E71]"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <Input
                type="tel"
                placeholder="전화번호"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
              <Input
                type="text"
                placeholder="견적"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <Input
                type="text"
                placeholder="회사 이름"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
              <Input
                type="text"
                placeholder="직급"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={isLoading}
              className="w-full h-14 text-lg bg-[#3C6E71] hover:bg-[#2d5456] text-white rounded-2xl"
            >
              {isLoading ? "등록 중..." : "문의하기"}
            </Button>
          </form>

          <p className="text-sm text-muted-foreground mt-6">
            이메일은 출시 알림 용도로만 사용되며, 언제든 구독 해지가 가능합니다.
          </p>
        </div>
        </div>
      </div>
    </section>
  );
}
