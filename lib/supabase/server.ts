import { createClient } from "@supabase/supabase-js";
import { auth } from "@clerk/nextjs/server";

/**
 * Clerk + Supabase 네이티브 통합 클라이언트 (Server Component용)
 *
 * 2025년 4월부터 권장되는 방식:
 * - JWT 템플릿 불필요
 * - Clerk 토큰을 Supabase가 자동 검증
 * - auth().getToken()으로 현재 세션 토큰 사용
 *
 * @example
 * ```tsx
 * // Server Component
 * import { createClerkSupabaseClient } from '@/lib/supabase/server';
 *
 * export default async function MyPage() {
 *   const supabase = createClerkSupabaseClient();
 *   const { data } = await supabase.from('table').select('*');
 *   return <div>...</div>;
 * }
 * ```
 */
export function createClerkSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {},
    },
    auth: {
      autoRefreshToken: true,
      persistSession: false,
    },
    async accessToken() {
      try {
        const clerkAuth = await auth();
        // Clerk JWT 템플릿 이름 지정 (없으면 기본 토큰 사용)
        // Clerk 대시보드에서 Supabase용 JWT 템플릿을 생성했다면 'supabase'로 변경
        const token = await clerkAuth.getToken({ template: 'supabase' });
        console.log('[Clerk Supabase Server] Token retrieved:', token ? 'Yes' : 'No');
        return token ?? null;
      } catch (error) {
        console.error('[Clerk Supabase Server] Error getting token:', error);
        // 템플릿이 없으면 기본 토큰 시도
        try {
          const clerkAuth = await auth();
          const defaultToken = await clerkAuth.getToken();
          console.log('[Clerk Supabase Server] Using default token');
          return defaultToken ?? null;
        } catch (fallbackError) {
          console.error('[Clerk Supabase Server] Error getting default token:', fallbackError);
          return null;
        }
      }
    },
  });
}
