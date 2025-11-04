"use client";

import { createClient } from "@supabase/supabase-js";
import { useAuth } from "@clerk/nextjs";
import { useMemo } from "react";

/**
 * Clerk + Supabase 네이티브 통합 클라이언트 (Client Component용)
 *
 * 2025년 4월부터 권장되는 방식:
 * - JWT 템플릿 불필요
 * - useAuth().getToken()으로 현재 세션 토큰 사용
 * - React Hook으로 제공되어 Client Component에서 사용
 *
 * @example
 * ```tsx
 * 'use client';
 *
 * import { useClerkSupabaseClient } from '@/lib/supabase/clerk-client';
 *
 * export default function MyComponent() {
 *   const supabase = useClerkSupabaseClient();
 *
 *   async function fetchData() {
 *     const { data } = await supabase.from('table').select('*');
 *     return data;
 *   }
 *
 *   return <div>...</div>;
 * }
 * ```
 */
export function useClerkSupabaseClient() {
  const { getToken } = useAuth();

  const supabase = useMemo(() => {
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
          // Clerk JWT 템플릿 이름 지정 (없으면 기본 토큰 사용)
          // Clerk 대시보드에서 Supabase용 JWT 템플릿을 생성했다면 'supabase'로 변경
          const token = await getToken({ template: 'supabase' });
          console.log('[Clerk Supabase Client] Token retrieved:', token ? 'Yes' : 'No');
          return token ?? null;
        } catch (error) {
          console.error('[Clerk Supabase Client] Error getting token:', error);
          // 템플릿이 없으면 기본 토큰 시도
          try {
            const defaultToken = await getToken();
            console.log('[Clerk Supabase Client] Using default token');
            return defaultToken ?? null;
          } catch (fallbackError) {
            console.error('[Clerk Supabase Client] Error getting default token:', fallbackError);
            return null;
          }
        }
      },
    });
  }, [getToken]);

  return supabase;
}
