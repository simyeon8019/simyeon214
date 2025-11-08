import type React from "react";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Analytics } from "@vercel/analytics/next";
import { Suspense } from "react";
import "./globals.css";

import {
  Geist as V0_Font_Geist,
  Geist_Mono as V0_Font_Geist_Mono,
  Source_Serif_4 as V0_Font_Source_Serif_4,
} from "next/font/google";

// Initialize fonts
const _geist = V0_Font_Geist({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});
const _geistMono = V0_Font_Geist_Mono({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});
const _sourceSerif_4 = V0_Font_Source_Serif_4({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  // Absolute URL 생성을 위해 base 설정 (프로덕션에서는 환경변수 설정 권장)
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: "여담 - AI 기반 로컬 여행 컨시어지",
  description: "AI와의 대화 한 번으로 나만의 로컬 여행 코스 완성",
  openGraph: {
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    title: "여담 - AI 기반 로컬 여행 컨시어지",
    description: "AI와의 대화 한 번으로 나만의 로컬 여행 코스 완성",
    siteName: "여담",
    locale: "ko_KR",
    type: "website",
    images: [
      {
        url: "/metadata.png",
        width: 1200,
        height: 630,
        alt: "여담 - AI 기반 로컬 여행 컨시어지",
      },
    ],
  },
  generator: "v0.app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <Suspense fallback={<div>Loading...</div>}>
          {children}
          <Analytics />
        </Suspense>
      </body>
    </html>
  );
}
