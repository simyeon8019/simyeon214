import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/service-role";

const BUCKET = "avatars";
const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * 프로필 이미지 업로드 전용 API
 * POST /api/storage/upload-avatars
 *
 * 프로필 사진을 `avatars` 버킷에 업로드합니다.
 * FormData로 파일만 받아서 업로드합니다.
 */
export async function POST(request: NextRequest) {
  try {
    console.log("[Storage API - Avatars] 프로필 이미지 업로드 요청 시작");

    // 1. Clerk 인증 확인
    const { userId } = await auth();
    if (!userId) {
      console.warn("[Storage API - Avatars] 인증되지 않은 사용자 업로드 시도");
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 },
      );
    }

    console.log("[Storage API - Avatars] 사용자 인증 확인:", userId);

    // 2. FormData 파싱
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      console.warn("[Storage API - Avatars] 파일이 제공되지 않음");
      return NextResponse.json(
        { error: "파일이 필요합니다." },
        { status: 400 },
      );
    }

    // 2-1. MIME 타입 검증
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      console.warn("[Storage API - Avatars] 허용되지 않은 MIME 타입", {
        fileName: file.name,
        fileType: file.type,
        allowed: [...ALLOWED_IMAGE_TYPES],
      });
      return NextResponse.json(
        {
          error: "허용되지 않은 파일 형식입니다.",
          allowed: [...ALLOWED_IMAGE_TYPES],
        },
        { status: 400 },
      );
    }

    // 2-2. 파일 크기 검증
    if (file.size > MAX_SIZE) {
      console.warn("[Storage API - Avatars] 파일 크기 초과:", {
        fileName: file.name,
        fileSize: file.size,
        maxSize: MAX_SIZE,
      });
      return NextResponse.json(
        {
          error: `파일 크기는 최대 ${Math.floor(
            MAX_SIZE / (1024 * 1024),
          )}MB까지 허용됩니다.`,
        },
        { status: 400 },
      );
    }

    console.log("[Storage API - Avatars] 파일 정보:", {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    });

    // 3. 경로 규칙: avatars/{user_id}.{ext}
    const fileExt = file.name.split(".").pop();
    const filePath = `${userId}.${fileExt}`;

    // 4. Service Role로 Storage에 업로드
    const supabase = getServiceRoleClient();

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true, // 프로필 이미지는 덮어쓰기 허용
      });

    if (error) {
      console.error("[Storage API - Avatars] 파일 업로드 실패:", {
        userId,
        filePath,
        error: error.message,
        code: (error as any)?.status ?? null,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          error: "파일 업로드에 실패했습니다.",
          details: error.message,
        },
        { status: 500 },
      );
    }

    console.log("[Storage API - Avatars] 파일 업로드 성공:", {
      userId,
      filePath: data.path,
      fullPath: (data as any)?.fullPath ?? null,
      id: (data as any)?.id ?? null,
      bucket: BUCKET,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      file: {
        id: (data as any)?.id ?? null,
        path: data.path,
        fullPath: (data as any)?.fullPath ?? null,
      },
    });
  } catch (error) {
    console.error("[Storage API - Avatars] 파일 업로드 API 에러:", error);
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}

