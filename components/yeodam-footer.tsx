import Link from "next/link";
import { Instagram, Twitter } from "lucide-react";

export function YeodamFooter() {
  return (
    <footer className="bg-[#3C6E71] text-white py-12 px-4 md:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="text-2xl font-bold mb-2">여담</div>
            <Link
              href="/"
              className="text-white/80 text-sm hover:text-white transition-colors"
            >
              AI 기반 로컬 여행 컨시어지
            </Link>
          </div>

          <div>
            <h3 className="font-semibold mb-4">서비스</h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <a
                  href="/restaurants"
                  className="hover:text-white transition-colors"
                >
                  예약하기
                </a>
              </li>
              <li>
                <a
                  href="/facilities"
                  className="hover:text-white transition-colors"
                >
                  편의시설
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">계정</h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <a href="#" className="hover:text-white transition-colors">
                  로그인
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">소셜 미디어</h3>
            <div className="flex gap-4">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/20 text-center text-sm text-white/60">
          <p>© 2025 YEODAM — AI 기반 로컬 여행 컨시어지</p>
        </div>
      </div>
    </footer>
  );
}
