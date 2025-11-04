import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/service-role";

/**
 * Users 테이블 연결 테스트 API
 * GET /api/auth-test/connection
 *
 * Supabase 연결 상태를 테스트합니다.
 */
export async function GET() {
  try {
    console.log("[Auth Test API] 연결 테스트 시작");

    // 1. Clerk 인증 확인
    const { userId } = await auth();
    if (!userId) {
      console.warn("[Auth Test API] 인증되지 않은 사용자 요청");
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    // 2. Service Role로 간단한 쿼리 테스트
    const supabase = getServiceRoleClient();
    const { error } = await supabase.from("users").select("count");

    if (error) {
      console.error("[Auth Test API] 연결 테스트 실패:", {
        userId,
        error: error.message,
        code: error.code,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    console.log("[Auth Test API] 연결 테스트 성공:", {
      userId,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("[Auth Test API] 연결 테스트 API 에러:", error);
    return NextResponse.json(
      { success: false, error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

