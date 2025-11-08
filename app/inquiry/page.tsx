"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveWaitingListToNotion } from "@/actions/notion";

export default function InquiryPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [phone, setPhone] = useState("");
  const [budget, setBudget] = useState("");
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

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
      console.error(err);
      alert("저장 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <section className="min-h-[80vh] py-20 px-4 bg-gradient-to-br from-[#3C6E71] to-[#2d5456] flex items-center justify-center">
        <div className="relative max-w-2xl w-full text-center">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl" />
            <div className="absolute bottom-10 right-10 w-80 h-80 bg-[#FFD166] rounded-full blur-3xl" />
          </div>
          <div className="relative z-10 bg-white rounded-3xl p-12 shadow-2xl">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              문의하기 완료! 영업팀 담당자분이 확인 후 연락드리겠습니다.
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              빠르게 확인 후 연락드릴게요.
            </p>
            <Button
              onClick={() => (window.location.href = "/")}
              className="bg-[#3C6E71] hover:bg-[#2d5456] text-white rounded-full px-8"
            >
              홈으로 돌아가기
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[80vh] py-20 px-4 bg-gradient-to-br from-[#3C6E71] to-[#2d5456] relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-[#FFD166] rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
          문의하기
        </h1>
        <p className="text-xl text-white/90 mb-12">
          아래 양식을 작성해 주세요. 빠르게 도와드릴게요.
        </p>

        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-2xl text-left">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              type="text"
              placeholder="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
            />
            <Input
              type="email"
              placeholder="mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
            />
            <Textarea
              placeholder="content"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-28 text-base rounded-2xl border-2 focus:border-[#3C6E71]"
            />
            <div className="grid md:grid-cols-2 gap-4">
              <Input
                type="tel"
                placeholder="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
              <Input
                type="text"
                placeholder="price"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <Input
                type="text"
                placeholder="company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="h-14 text-lg rounded-2xl border-2 focus:border-[#3C6E71]"
              />
              <Input
                type="text"
                placeholder="part"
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
        </div>
      </div>
    </section>
  );
}
