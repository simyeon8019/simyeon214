import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/service-role";

const STORAGE_BUCKET = process.env.NEXT_PUBLIC_STORAGE_BUCKET || "uploads";

/**
 * Storage 파일 업로드 API
 * POST /api/storage/upload
 *
 * 현재 로그인한 사용자의 파일을 Storage에 업로드합니다.
 * FormData로 파일을 받아서 업로드합니다.
 */
export async function POST(request: NextRequest) {
  try {
    console.log("[Storage API] 파일 업로드 요청 시작");

    // 1. Clerk 인증 확인
    const { userId } = await auth();
    if (!userId) {
      console.warn("[Storage API] 인증되지 않은 사용자 업로드 시도");
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    console.log("[Storage API] 사용자 인증 확인:", userId);

    // 2. FormData 파싱
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      console.warn("[Storage API] 파일이 제공되지 않음");
      return NextResponse.json(
        { error: "파일이 필요합니다." },
        { status: 400 }
      );
    }

    // 파일 크기 검증 (6MB 제한)
    const maxSize = 6 * 1024 * 1024; // 6MB
    if (file.size > maxSize) {
      console.warn("[Storage API] 파일 크기 초과:", {
        fileName: file.name,
        fileSize: file.size,
        maxSize,
      });
      return NextResponse.json(
        { error: "파일 크기는 6MB를 초과할 수 없습니다." },
        { status: 400 }
      );
    }

    console.log("[Storage API] 파일 정보:", {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    });

    // 3. 파일명 생성 (타임스탬프 + 랜덤 문자열)
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random()
      .toString(36)
      .substring(7)}.${fileExt}`;
    const filePath = `${userId}/${fileName}`;

    // 4. Service Role로 Storage에 업로드
    const supabase = getServiceRoleClient();

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("[Storage API] 파일 업로드 실패:", {
        userId,
        filePath,
        error: error.message,
        code: error.statusCode,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          error: "파일 업로드에 실패했습니다.",
          details: error.message,
        },
        { status: 500 }
      );
    }

    console.log("[Storage API] 파일 업로드 성공:", {
      userId,
      filePath: data.path,
      fileName: data.name,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      file: {
        id: data.id,
        name: data.name,
        path: data.path,
      },
    });
  } catch (error) {
    console.error("[Storage API] 파일 업로드 API 에러:", error);
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

