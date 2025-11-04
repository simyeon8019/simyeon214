import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/service-role";

/**
 * Users 테이블 데이터 조회/생성 API
 * GET /api/auth-test/user
 *
 * 현재 로그인한 사용자의 데이터를 조회하거나 생성합니다.
 */
export async function GET() {
  try {
    console.log("[Auth Test API] 사용자 데이터 조회 시작");

    // 1. Clerk 인증 확인
    const { userId } = await auth();
    if (!userId) {
      console.warn("[Auth Test API] 인증되지 않은 사용자 요청");
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    console.log("[Auth Test API] 사용자 인증 확인:", userId);

    // 2. Service Role로 사용자 데이터 조회
    const supabase = getServiceRoleClient();

    const { data, error: fetchError } = await supabase
      .from("users")
      .select("*")
      .eq("clerk_id", userId)
      .single();

    // 사용자가 없으면 생성
    if (fetchError && fetchError.code === "PGRST116") {
      console.log("[Auth Test API] 사용자 데이터 없음, 생성 시작:", userId);

      // Clerk에서 사용자 정보 가져오기
      const client = await clerkClient();
      const clerkUser = await client.users.getUser(userId);

      if (!clerkUser) {
        return NextResponse.json(
          { error: "Clerk 사용자를 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      const userName =
        clerkUser.fullName ||
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
        clerkUser.emailAddresses[0]?.emailAddress.split("@")[0] ||
        "익명";

      const { data: newUser, error: createError } = await supabase
        .from("users")
        .insert({
          clerk_id: userId,
          name: userName,
        })
        .select()
        .single();

      if (createError) {
        console.error("[Auth Test API] 사용자 생성 실패:", {
          userId,
          error: createError.message,
          code: createError.code,
          timestamp: new Date().toISOString(),
        });
        throw createError;
      }

      console.log("[Auth Test API] 사용자 생성 성공:", {
        userId,
        userData: newUser,
        timestamp: new Date().toISOString(),
      });

      return NextResponse.json({
        success: true,
        user: newUser,
      });
    }

    if (fetchError) {
      console.error("[Auth Test API] 사용자 조회 실패:", {
        userId,
        error: fetchError.message,
        code: fetchError.code,
        timestamp: new Date().toISOString(),
      });
      throw fetchError;
    }

    console.log("[Auth Test API] 사용자 조회 성공:", {
      userId,
      userData: data,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      user: data,
    });
  } catch (error) {
    console.error("[Auth Test API] 사용자 데이터 조회 API 에러:", error);
    return NextResponse.json(
      {
        error: "사용자 데이터 조회/생성에 실패했습니다.",
        details: error instanceof Error ? error.message : "알 수 없는 오류",
      },
      { status: 500 }
    );
  }
}

/**
 * Users 테이블 이름 업데이트 API
 * PUT /api/auth-test/user
 *
 * 현재 로그인한 사용자의 이름을 업데이트합니다.
 */
export async function PUT(request: NextRequest) {
  try {
    console.log("[Auth Test API] 사용자 이름 업데이트 시작");

    // 1. Clerk 인증 확인
    const { userId } = await auth();
    if (!userId) {
      console.warn("[Auth Test API] 인증되지 않은 사용자 업데이트 시도");
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    // 2. 요청 Body 파싱
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { error: "이름이 필요합니다." },
        { status: 400 }
      );
    }

    console.log("[Auth Test API] 이름 업데이트 요청:", {
      userId,
      newName: name.trim(),
    });

    // 3. Service Role로 이름 업데이트
    const supabase = getServiceRoleClient();

    const { data, error: updateError } = await supabase
      .from("users")
      .update({ name: name.trim() })
      .eq("clerk_id", userId)
      .select()
      .single();

    if (updateError) {
      console.error("[Auth Test API] 이름 업데이트 실패:", {
        userId,
        error: updateError.message,
        code: updateError.code,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          error: "이름 업데이트에 실패했습니다.",
          details: updateError.message,
        },
        { status: 500 }
      );
    }

    console.log("[Auth Test API] 이름 업데이트 성공:", {
      userId,
      updatedUser: data,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      user: data,
    });
  } catch (error) {
    console.error("[Auth Test API] 이름 업데이트 API 에러:", error);
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

