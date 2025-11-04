import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/service-role";

const STORAGE_BUCKET = process.env.NEXT_PUBLIC_STORAGE_BUCKET || "uploads";

/**
 * Storage 파일 목록 조회 API
 * GET /api/storage/files
 *
 * 현재 로그인한 사용자의 파일 목록을 반환합니다.
 */
export async function GET() {
  try {
    console.log("[Storage API] 파일 목록 조회 요청 시작");

    // 1. Clerk 인증 확인
    const { userId } = await auth();
    if (!userId) {
      console.warn("[Storage API] 인증되지 않은 사용자 요청");
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    console.log("[Storage API] 사용자 인증 확인:", userId);

    // 2. Service Role로 Storage 파일 목록 조회
    const supabase = getServiceRoleClient();

    const { data: files, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(userId, {
        limit: 100,
        offset: 0,
        sortBy: { column: "created_at", order: "desc" },
      });

    if (error) {
      console.error("[Storage API] 파일 목록 조회 실패:", {
        userId,
        error: error.message,
        code: (error as any)?.status ?? null,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          error: "파일 목록을 가져오는데 실패했습니다.",
          details: error.message,
        },
        { status: 500 }
      );
    }

    console.log("[Storage API] 파일 목록 조회 성공:", {
      userId,
      fileCount: files?.length || 0,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      files: files || [],
    });
  } catch (error) {
    console.error("[Storage API] 파일 목록 조회 API 에러:", error);
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

