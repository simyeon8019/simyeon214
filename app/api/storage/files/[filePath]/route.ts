import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/service-role";

const STORAGE_BUCKET = process.env.NEXT_PUBLIC_STORAGE_BUCKET || "uploads";

/**
 * Storage 파일 삭제 API
 * DELETE /api/storage/files/[filePath]
 *
 * 현재 로그인한 사용자의 파일을 삭제합니다.
 * 파일 경로의 첫 번째 폴더명이 사용자 ID와 일치해야 합니다.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ filePath: string }> }
) {
  try {
    console.log("[Storage API] 파일 삭제 요청 시작");

    // 1. Clerk 인증 확인
    const { userId } = await auth();
    if (!userId) {
      console.warn("[Storage API] 인증되지 않은 사용자 삭제 시도");
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    // 2. 파일 경로 파라미터 확인
    const { filePath } = await params;
    const decodedFilePath = decodeURIComponent(filePath);

    if (!decodedFilePath) {
      console.warn("[Storage API] 파일 경로가 제공되지 않음");
      return NextResponse.json(
        { error: "파일 경로가 필요합니다." },
        { status: 400 }
      );
    }

    // 3. 파일 소유 확인 (경로의 첫 번째 폴더명이 사용자 ID와 일치해야 함)
    const pathParts = decodedFilePath.split("/");
    const fileOwnerId = pathParts[0];

    if (fileOwnerId !== userId) {
      console.warn("[Storage API] 파일 소유권 불일치:", {
        userId,
        fileOwnerId,
        filePath: decodedFilePath,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        { error: "파일 삭제 권한이 없습니다." },
        { status: 403 }
      );
    }

    console.log("[Storage API] 파일 소유 확인 완료:", {
      userId,
      filePath: decodedFilePath,
    });

    // 4. Service Role로 파일 삭제
    const supabase = getServiceRoleClient();

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([decodedFilePath]);

    if (error) {
      console.error("[Storage API] 파일 삭제 실패:", {
        userId,
        filePath: decodedFilePath,
        error: error.message,
        code: (error as any)?.status ?? null,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          error: "파일 삭제에 실패했습니다.",
          details: error.message,
        },
        { status: 500 }
      );
    }

    console.log("[Storage API] 파일 삭제 성공:", {
      userId,
      filePath: decodedFilePath,
      deletedFiles: data,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      deletedFiles: data,
    });
  } catch (error) {
    console.error("[Storage API] 파일 삭제 API 에러:", error);
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

