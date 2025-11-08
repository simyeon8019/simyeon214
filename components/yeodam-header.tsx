"use client";
import Link from "next/link";

export function YeodamHeader() {
  return (
    <header className="fixed top-6 left-6 z-50">
      <Link href="/" className="flex items-center gap-3">
        {/* 로고 SVG */}
        <div className="relative">
          <svg
            width="44"
            height="44"
            viewBox="0 0 44 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-sm"
          >
            {/* 배경 원 */}
            <circle cx="22" cy="22" r="20" fill="#3C6E71" opacity="0.08" />
            {/* 말풍선 모양 (대화/여담을 상징) */}
            <path
              d="M14 18C14 15.7909 15.7909 14 18 14H26C28.2091 14 30 15.7909 30 18V24C30 26.2091 28.2091 28 26 28H20L16 32V28C14.8954 28 14 27.1046 14 26V18Z"
              fill="#3C6E71"
            />
            {/* 여행 가방 (여행을 상징) */}
            <rect x="18" y="20" width="8" height="6" rx="1" fill="#FFD166" />
            <path
              d="M18 20L20 18H24L26 20"
              stroke="#FFD166"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* 작은 별 장식 (특별한 경험을 상징) */}
            <circle cx="27" cy="17" r="1.5" fill="#FFD166" />
            <circle cx="17" cy="17" r="1" fill="#FFD166" opacity="0.7" />
          </svg>
        </div>
        <div className="text-2xl font-bold text-[#3C6E71]">여담</div>
      </Link>
    </header>
  );
}
