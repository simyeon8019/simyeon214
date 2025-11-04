import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/service-role";

const STORAGE_BUCKET = process.env.NEXT_PUBLIC_STORAGE_BUCKET || "uploads";

/**
 * Storage 파일 다운로드 API
 * GET /api/storage/download?filePath=...
 *
 * 현재 로그인한 사용자의 파일을 다운로드합니다.
 * 파일 경로의 첫 번째 폴더명이 사용자 ID와 일치해야 합니다.
 */
export async function GET(request: NextRequest) {
  try {
    console.log("[Storage API] 파일 다운로드 요청 시작");

    // 1. Clerk 인증 확인
    const { userId } = await auth();
    if (!userId) {
      console.warn("[Storage API] 인증되지 않은 사용자 다운로드 시도");
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 },
      );
    }

    // 2. 쿼리 파라미터에서 파일 경로 확인
    const searchParams = request.nextUrl.searchParams;
    const filePath = searchParams.get("filePath");

    if (!filePath) {
      console.warn("[Storage API] 파일 경로가 제공되지 않음");
      return NextResponse.json(
        { error: "파일 경로가 필요합니다." },
        { status: 400 },
      );
    }

    // 3. 파일 소유 확인 (경로의 첫 번째 폴더명이 사용자 ID와 일치해야 함)
    const pathParts = filePath.split("/");
    const fileOwnerId = pathParts[0];

    if (fileOwnerId !== userId) {
      console.warn("[Storage API] 파일 소유권 불일치:", {
        userId,
        fileOwnerId,
        filePath,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        { error: "파일 접근 권한이 없습니다." },
        { status: 403 },
      );
    }

    console.log("[Storage API] 파일 소유 확인 완료:", {
      userId,
      filePath,
    });

    // 4. Service Role로 파일 다운로드
    const supabase = getServiceRoleClient();

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(filePath);

    if (error) {
      console.error("[Storage API] 파일 다운로드 실패:", {
        userId,
        filePath,
        error: error.message,
        code: (error as any)?.status ?? null,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          error: "파일 다운로드에 실패했습니다.",
          details: error.message,
        },
        { status: 500 },
      );
    }

    if (!data) {
      console.warn("[Storage API] 파일 데이터 없음:", {
        userId,
        filePath,
      });
      return NextResponse.json(
        { error: "파일을 찾을 수 없습니다." },
        { status: 404 },
      );
    }

    console.log("[Storage API] 파일 다운로드 성공:", {
      userId,
      filePath,
      timestamp: new Date().toISOString(),
    });

    // 5. 파일명 추출
    const fileName = pathParts[pathParts.length - 1];

    // 6. Blob을 Response로 반환
    return new NextResponse(data, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(
          fileName,
        )}"`,
      },
    });
  } catch (error) {
    console.error("[Storage API] 파일 다운로드 API 에러:", error);
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}
