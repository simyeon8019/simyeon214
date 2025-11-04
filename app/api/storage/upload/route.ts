import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/service-role";

const STORAGE_BUCKET = process.env.NEXT_PUBLIC_STORAGE_BUCKET || "uploads";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SIZE_BY_BUCKET: Record<string, number> = {
  posts: 10 * 1024 * 1024, // 10MB
  avatars: 5 * 1024 * 1024, // 5MB
};

/**
 * Storage 파일 업로드 API (공용 - 개발/테스트용)
 * POST /api/storage/upload
 *
 * 현재 로그인한 사용자의 파일을 Storage에 업로드합니다.
 * FormData로 파일을 받아서 업로드합니다.
 *
 * ⚠️ 주의: 이 API는 개발/테스트용입니다.
 * 프로덕션에서는 기능별 전용 API 사용을 권장합니다:
 * - 게시물 이미지: `/api/storage/upload-posts`
 * - 프로필 이미지: `/api/storage/upload-avatars`
 *
 * 버킷은 환경변수 `NEXT_PUBLIC_STORAGE_BUCKET`으로 결정됩니다.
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
        { status: 401 },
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
        { status: 400 },
      );
    }

    // 2-1. MIME 타입 검증
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      console.warn("[Storage API] 허용되지 않은 MIME 타입", {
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

    // 2-2. 파일 크기 검증 (버킷별 상한)
    const maxSize = MAX_SIZE_BY_BUCKET[STORAGE_BUCKET] ?? 6 * 1024 * 1024;
    if (file.size > maxSize) {
      console.warn("[Storage API] 파일 크기 초과:", {
        fileName: file.name,
        fileSize: file.size,
        maxSize,
      });
      return NextResponse.json(
        {
          error: `파일 크기는 최대 ${Math.floor(
            maxSize / (1024 * 1024),
          )}MB까지 허용됩니다.`,
        },
        { status: 400 },
      );
    }

    console.log("[Storage API] 파일 정보:", {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    });

    // 3. 경로 규칙 강제
    const fileExt = file.name.split(".").pop();
    const randomPart = Math.random().toString(36).substring(7);

    let filePath: string;
    if (STORAGE_BUCKET === "posts") {
      const postId = (formData.get("postId") as string) || "";
      if (!postId) {
        console.warn("[Storage API] posts 버킷 업로드 시 postId 누락", {
          userId,
        });
        return NextResponse.json(
          { error: "postId가 필요합니다." },
          { status: 400 },
        );
      }
      const imageId = `${Date.now()}-${randomPart}`;
      filePath = `${userId}/${postId}/${imageId}.${fileExt}`; // posts/{user_id}/{post_id}/{image_id}.{ext}
    } else if (STORAGE_BUCKET === "avatars") {
      filePath = `${userId}.${fileExt}`; // avatars/{user_id}.{ext}
    } else {
      // 기타 버킷: 기존 규칙 유지 (userId/랜덤파일)
      const fileName = `${Date.now()}-${randomPart}.${fileExt}`;
      filePath = `${userId}/${fileName}`;
    }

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

    console.log("[Storage API] 파일 업로드 성공:", {
      userId,
      filePath: data.path,
      fullPath: (data as any)?.fullPath ?? null,
      id: (data as any)?.id ?? null,
      bucket: STORAGE_BUCKET,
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
    console.error("[Storage API] 파일 업로드 API 에러:", error);
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}
