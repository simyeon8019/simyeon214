# Instagram Clone SNS - 구현 계획

> **아키텍처:** Clerk (인증) + Supabase (Service Role Key 방식) + Next.js 15  
> **보안:** RLS 비활성화, API Routes에서 권한 체크  
> **PRD 준수:** Service Role Key 방식 유지

---

## 📋 Phase 0: 준비 단계 (Foundation Setup)

### ⚠️ 주의사항(필독): 방법 1 - 기존 public.users 컬럼 보강

`mysns-schema-001.sql`을 실행하기 전에, 이미 존재하는 `public.users` 테이블에 `username` 등 필요한 컬럼이 없을 수 있습니다. 이 경우 인덱스/뷰 생성 시 `ERROR: 42703: column "username" does not exist`가 발생합니다. 아래 순서로 "방법 1"을 먼저 적용한 뒤 스키마를 실행하세요.

- **원인**: 기본 `public.users`에 `username` 등이 없어 스키마의 인덱스/뷰에서 참조 실패
- **조치 순서**:
  1. `public.users`에 필요한 컬럼/기본값을 우선 nullable로 추가
  2. 관련 인덱스 생성
  3. 이후 `mysns-schema-001.sql` 실행 시, "1. USERS TABLE" 생성 블록은 스킵(또는 주석 처리)하고 나머지 실행
- **운영 팁**: 기존 데이터 때문에 곧바로 `NOT NULL`/`UNIQUE` 강제 시 실패할 수 있습니다. 온보딩 완료 후 데이터 정리 → 제약 강화 순으로 진행하세요.
- **빠른 점검**:
  ```sql
  SELECT column_name
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='users';
  ```

간단 SQL 스니펫(요약판):

```sql
-- 확장 설치 (이미 설치되어 있으면 영향 없음)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- users 테이블에 필요한 컬럼 추가 (있는 경우는 건너뜀)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS username TEXT CHECK (LENGTH(username) BETWEEN 2 AND 20),
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS website TEXT,
  ADD COLUMN IF NOT EXISTS profile_image_url TEXT,
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- id 기본값이 없는 경우 uuid 기본값 설정 (없으면 에러 없이 무시)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'id'
      AND (column_default LIKE '%uuid_generate_v4()%'
           OR column_default LIKE '%gen_random_uuid()%')
  ) THEN
    BEGIN
      ALTER TABLE public.users ALTER COLUMN id SET DEFAULT uuid_generate_v4();
    EXCEPTION WHEN others THEN
      NULL;
    END;
  END IF;
END $$;

-- 인덱스들
CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON public.users(clerk_id);
CREATE INDEX IF NOT EXISTS idx_users_username ON public.users(username);
CREATE INDEX IF NOT EXISTS idx_users_username_trgm ON public.users USING gin(username gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON public.users(created_at DESC);
```

### 0.1 데이터베이스 스키마 적용

- [x] 방법 1 사전 컬럼/인덱스 보강 완료 (아래 주의사항 절차 수행)
- [x] Supabase Dashboard → SQL Editor에서 `mysns-schema-001.sql` 전체 실행
- [x] 14개 테이블 생성 확인
- [x] 트리거 5개 생성 확인
- [x] View 2개 생성 확인
- [x] 15개 관심사 데이터 INSERT 확인

### 0.2 Users 테이블 수정 (비파괴적 마이그레이션)

- [x] username NULL 허용으로 변경 (Clerk 최초 로그인 대응)
- [x] onboarding_completed 컬럼 추가
- [x] CHECK 제약 조건 NULL 안전 개선
- [x] 인덱스 조정 (NULL 값 제외)
- [x] 마이그레이션 SQL 실행 (`20250105000000_update_users_for_clerk.sql`)

### 0.3 Storage 버킷 생성

- [x] `posts` 버킷 생성 (Public, 10MB, image/jpeg,png,webp)
- [x] `avatars` 버킷 생성 (Public, 5MB, image/jpeg,png,webp)
- [x] 버킷 정책 확인

- [x] 업로드 API 서버 검증 추가 (비파괴)
  - [x] MIME 타입 검증: posts/avatars 모두 image/jpeg, image/png, image/webp만 허용
  - [x] 파일 크기 검증: posts 10MB, avatars 5MB 초과 시 거절
  - [x] 버킷별 경로 규칙 강제: `posts/{user_id}/{post_id}/{image_id}.{ext}`, `avatars/{user_id}.{ext}`
  - [x] 성공/실패 및 사유 로그 남김 (사용자 요청 반영)
- [x] 기능별 업로드 API 분리 (환경변수 없이 동시 사용 가능)
  - [x] `/api/storage/upload-posts` 생성 (posts 버킷 전용, 10MB, postId 필수)
  - [x] `/api/storage/upload-avatars` 생성 (avatars 버킷 전용, 5MB, postId 불필요)
  - [x] 기존 `/api/storage/upload`에 개발/테스트용 주석 추가

#### 버킷 사용 규칙 (이후 구현 전반에 적용)

- **게시물 이미지 업로드/썸네일**: `posts` 버킷 사용
  - 경로 규칙: `posts/{user_id}/{post_id}/{image_id}.{ext}`
  - 허용 타입: image/jpeg, image/png, image/webp
  - 최대 크기: 10MB/파일
  - **API 호출**: `/api/storage/upload-posts` 사용 (권장) 또는 `/api/storage/upload` + FormData에 `postId` 필수
- **프로필 이미지 업로드(온보딩/프로필 편집)**: `avatars` 버킷 사용
  - 경로 규칙: `avatars/{user_id}.{ext}`
  - 허용 타입: image/jpeg, image/png, image/webp
  - 최대 크기: 5MB/파일
  - **API 호출**: `/api/storage/upload-avatars` 사용 (권장) 또는 `/api/storage/upload` + `.env`에 `NEXT_PUBLIC_STORAGE_BUCKET=avatars` 설정
- **기능별 전용 API**: 환경변수 변경 없이 동시 사용 가능
  - `/api/storage/upload-posts`: 게시물 이미지 전용 (posts 버킷, 10MB, postId 필수)
  - `/api/storage/upload-avatars`: 프로필 이미지 전용 (avatars 버킷, 5MB, postId 불필요)
- **개발 중 공용 업로드 API(`/api/storage/upload`)**: 개발/테스트용으로 유지. 프로덕션에서는 기능별 전용 API 사용 권장.
- **업로드 API 응답 타입 변경 주의**:
  - 응답: `{ success: boolean; file: { id: string | null; path: string; fullPath: string | null } }`
  - ⚠️ `data.name` 속성 제거됨 (supabase-js v2 타입 변경 반영)
  - `path` 또는 `fullPath` 사용 권장
- **DB 저장 시 URL 변환 주의**:
  - Storage API 응답의 `path`는 상대 경로입니다 (예: `userId/postId/imageId.jpg`)
  - DB에 저장할 때는 전체 Public URL로 변환 필수
    - 형식: `{SUPABASE_URL}/storage/v1/object/public/{bucket}/{path}`
    - 또는 `supabase.storage.from(bucket).getPublicUrl(path)` 메서드 사용
  - 예: `post_images.image_url`, `users.profile_image_url` 저장 시 적용

### 0.4 환경 변수 설정 확인

- [ ] `.env` 파일 존재 확인
- [ ] Clerk Keys 확인 (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`)
- [ ] Supabase Keys 확인 (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)
- [ ] Clerk Webhook Secret 추가 예정 (`CLERK_WEBHOOK_SECRET`)
- [ ] (선택) 개발 중 공용 업로드 API 테스트용 기본 버킷: `NEXT_PUBLIC_STORAGE_BUCKET=posts`

### 0.5 Clerk 설정 (추가 작업 1 - JWT Template)

- [ ] Clerk Dashboard → JWT Templates → New Template
- [ ] Template name: `supabase`
- [ ] Claims 설정: `{"aud": "authenticated", "role": "authenticated"}`
- [ ] Token lifetime: 60 seconds

### 0.6 Clerk Session Token 커스터마이징 (추가 작업 2)

- [ ] Clerk Dashboard → Configure → Sessions → Customize session token
- [ ] 클레임 추가: `{"role": "authenticated"}`

### 0.7 TypeScript 타입 정의 생성

- [ ] `types/database.ts` 파일 생성
- [ ] PRD 4.0절의 모든 인터페이스 정의
- [ ] User 인터페이스에 `onboarding_completed` 추가
- [ ] API 요청/응답 타입 정의
- [ ] Storage 업로드 API 응답 타입 정의 (`{ success: boolean; file: { id: string | null; path: string; fullPath: string | null } }`)

---

## 📋 Phase 1: 인증 및 사용자 관리 (Authentication)

### 1.1 Clerk Webhook 설정

- [ ] `app/api/webhooks/clerk/route.ts` 생성
- [ ] Webhook 검증 로직 구현 (svix)
- [ ] `user.created` 이벤트 처리
- [ ] `user.updated` 이벤트 처리
- [ ] `user.deleted` 이벤트 처리
- [ ] 안전한 데이터 추출 (email, full_name, profile_image_url)
- [ ] Supabase Service Role로 users 테이블 INSERT/UPDATE/DELETE
- [ ] 성공/실패 로그 추가

### 1.2 Clerk Dashboard Webhook 등록

- [ ] Clerk Dashboard → Webhooks → Add Endpoint
- [ ] Endpoint URL 등록 (예: `https://yourdomain.com/api/webhooks/clerk`)
- [ ] Events 선택: `user.created`, `user.updated`, `user.deleted`
- [ ] Signing Secret 복사 → `.env`에 `CLERK_WEBHOOK_SECRET` 추가

### 1.3 Supabase 클라이언트 설정 (추가 작업 3)

- [ ] `lib/supabase/clerk-client.ts` 생성
- [ ] Clerk Session Token을 Supabase에 전달하는 hook 구현
- [ ] `getToken({ template: 'supabase' })` 사용
- [ ] Service Role 클라이언트 확인 (`lib/supabase/service-role.ts`)

### 1.4 인증 미들웨어 설정

- [ ] `middleware.ts` 확인/수정
- [ ] 보호된 라우트 설정 (/, /profile, /posts/new 등)
- [ ] 공개 라우트 설정 (/sign-in, /sign-up)
- [ ] 온보딩 미완료 사용자 리다이렉트 로직

### 1.5 로그인/회원가입 페이지

- [ ] `app/(auth)/sign-in/[[...sign-in]]/page.tsx` 생성
- [ ] `app/(auth)/sign-up/[[...sign-up]]/page.tsx` 생성
- [ ] Clerk UI 컴포넌트 통합 (Korean localization)
- [ ] 소셜 로그인 버튼 표시 (Google, GitHub)

---

## 📋 Phase 2: 온보딩 플로우 (Onboarding)

### 2.1 온보딩 체크 API

- [ ] `app/api/check-onboarding/route.ts` 생성
- [ ] Clerk userId로 users 테이블 조회
- [ ] onboarding_completed 상태 반환

### 2.2 온보딩 페이지 라우트

- [ ] `app/onboarding/page.tsx` 생성
- [ ] 다단계 온보딩 상태 관리 (Step 1/2/3)
- [ ] 진행 상황 표시 컴포넌트

### 2.3 Step 1: 닉네임 설정

- [ ] 닉네임 입력 폼 (2-20자 제한)
- [ ] 실시간 중복 확인 API (`/api/users/check-username`)
- [ ] 중복 시 에러 메시지 표시
- [ ] 사용 가능 시 체크 아이콘 표시

### 2.4 Step 2: 프로필 사진 업로드 (선택)

- [ ] 이미지 업로드 컴포넌트 생성
- [ ] Supabase Storage `avatars` 버킷에 업로드
  - **API 사용**: `/api/storage/upload-avatars` 사용 (권장) 또는 `/api/storage/upload` + `.env` 설정
  - **응답 타입**: `{ success: boolean; file: { id: string | null; path: string; fullPath: string | null } }` (주의: `name` 속성 없음)
  - **DB 저장 시**: `users.profile_image_url`에 저장할 때 `path`를 전체 Public URL로 변환 필요
    - 형식: `{SUPABASE_URL}/storage/v1/object/public/avatars/{file.path}`
    - 또는 Supabase Storage의 `getPublicUrl()` 메서드 사용
- [ ] 이미지 미리보기 기능
- [ ] Skip 버튼 제공

### 2.5 Step 3: 관심사 선택

- [ ] `interests` 테이블에서 15개 카테고리 조회 API
- [ ] 3x5 그리드 UI
- [ ] 최소 3개, 최대 10개 선택 제약
- [ ] 선택된 항목 시각적 표시

### 2.6 온보딩 완료 API

- [ ] `app/api/onboarding/complete/route.ts` 생성
- [ ] users 테이블 업데이트 (username, profile_image_url, onboarding_completed=true)
  - **주의**: `profile_image_url` 저장 시 Storage API 응답의 `path`를 전체 Public URL로 변환 필요
    - 형식: `{SUPABASE_URL}/storage/v1/object/public/avatars/{file.path}`
- [ ] user_interests 테이블에 선택한 관심사 저장
- [ ] 완료 후 메인 피드로 리다이렉트

---

## 📋 Phase 3: 게시물 작성 (Post Creation)

### 3.1 게시물 작성 페이지

- [ ] `app/posts/new/page.tsx` 생성
- [ ] 헤더 (취소, 완료 버튼)
- [ ] 이미지 업로드 영역 (드래그 앤 드롭)
- [ ] 본문 입력 (caption, 최대 500자)
- [ ] 위치 태그 입력 (선택)
- [ ] 공개 범위 선택 (public, followers, private)

### 3.2 이미지 업로드 컴포넌트

- [ ] `components/post/image-uploader.tsx` 생성
- [ ] 다중 파일 선택 (최대 10장)
- [ ] 파일 타입 검증 (JPG, PNG, WEBP)
- [ ] 파일 크기 검증 (10MB/장)
- [ ] 이미지 순서 변경 (드래그 앤 드롭)
- [ ] 이미지 삭제 버튼
- [ ] 미리보기 그리드
- [ ] **서버 API 호출**: `/api/storage/upload-posts` 사용 (권장) 또는 `/api/storage/upload` + FormData에 `postId` 필수

### 3.3 해시태그 파싱 유틸

- [ ] `lib/utils/hashtag-parser.ts` 생성
- [ ] 본문에서 `#`로 시작하는 단어 추출
- [ ] 최대 30개 제한
- [ ] 중복 제거

### 3.4 게시물 작성 API

- [ ] `app/api/posts/route.ts` (POST) 생성
- [ ] Clerk 인증 확인 (`auth()`)
- [ ] Service Role로 사용자 정보 조회
- [ ] 이미지 Supabase Storage 업로드
  - **API 사용**: `/api/storage/upload-posts` 사용 (권장) 또는 `/api/storage/upload` + `.env` 설정
  - **FormData**: `file` + `postId` 필수
  - **응답 타입**: `{ success: boolean; file: { id: string | null; path: string; fullPath: string | null } }` (주의: `name` 속성 없음)
  - **DB 저장 시**: `post_images.image_url`에 저장할 때 `path`를 전체 Public URL로 변환 필요
    - 형식: `{SUPABASE_URL}/storage/v1/object/public/posts/{file.path}`
    - 또는 Supabase Storage의 `getPublicUrl()` 메서드 사용
- [ ] 썸네일 자동 생성 (Sharp 라이브러리)
- [ ] posts 테이블 INSERT
- [ ] post_images 테이블 INSERT (display_order 순)
- [ ] 해시태그 파싱 후 hashtags/post_hashtags INSERT
- [ ] 성공 로그 + 생성된 게시물 ID 반환

---

## 📋 Phase 4: 메인 피드 (Feed)

### 4.1 메인 레이아웃

- [ ] `app/(main)/layout.tsx` 생성
- [ ] 헤더 (로고, 검색바, 알림, 프로필 메뉴)
- [ ] 하단 네비게이션 (모바일)

### 4.2 피드 페이지

- [ ] `app/(main)/page.tsx` 생성
- [ ] 필터 옵션 (전체, 사진만, 사진+글)
- [ ] 3열 그리드 레이아웃
- [ ] 무한 스크롤 (Intersection Observer)

### 4.3 게시물 카드 컴포넌트

- [ ] `components/post/post-card.tsx` 생성
- [ ] 썸네일 이미지 (정사각형 크롭)
- [ ] 좋아요 수 표시
- [ ] 댓글 수 표시
- [ ] 호버 시 작성자 정보

### 4.4 피드 조회 API

- [ ] `app/api/posts/route.ts` (GET) 생성
- [ ] Service Role로 post_details 뷰 조회
- [ ] 페이지네이션 (cursor 기반)
- [ ] 필터링 (사진만, 사진+글)
- [ ] 정렬 (created_at DESC)
- [ ] 공개 범위 필터링 (Clerk userId 기반)
- [ ] 20개씩 반환

---

## 📋 Phase 5: 게시물 상세 보기 (Post Detail)

### 5.1 게시물 상세 페이지

- [ ] `app/posts/[id]/page.tsx` 생성
- [ ] 모달 또는 전체 페이지 레이아웃
- [ ] 좌측: 이미지 슬라이더
- [ ] 우측: 정보 패널

### 5.2 이미지 슬라이더 컴포넌트

- [ ] `components/post/image-slider.tsx` 생성
- [ ] 좌우 화살표 버튼
- [ ] 인디케이터 (현재 위치 표시)
- [ ] display_order 순서대로 표시
- [ ] 터치/스와이프 지원 (모바일)

### 5.3 정보 패널 컴포넌트

- [ ] 작성자 프로필 (사진, 닉네임, 팔로우 버튼)
- [ ] 작성 시간 (상대 시간)
- [ ] 본문 텍스트 (caption)
- [ ] 해시태그 (클릭 가능한 링크)
- [ ] 위치 태그 (있으면 표시)
- [ ] 좋아요 버튼 및 카운트
- [ ] 댓글 리스트 영역
- [ ] 댓글 입력창

### 5.4 게시물 상세 조회 API

- [ ] `app/api/posts/[id]/route.ts` (GET) 생성
- [ ] Service Role로 post_details 뷰 조회
- [ ] 공개 범위 권한 체크 (Clerk userId 기반)
- [ ] 차단된 사용자 필터링
- [ ] 현재 사용자의 좋아요 여부 포함

### 5.5 게시물 수정/삭제 API

- [ ] `app/api/posts/[id]/route.ts` (PUT, DELETE) 생성
- [ ] 작성자 권한 체크
- [ ] 수정: caption, 이미지 순서 변경
- [ ] 삭제: CASCADE 삭제 확인

---

## 📋 Phase 6: 좋아요 시스템 (Like System)

### 6.1 좋아요 버튼 컴포넌트

- [ ] `components/post/like-button.tsx` 생성
- [ ] 하트 아이콘 (빈 하트 ↔ 빨간 하트)
- [ ] 애니메이션 효과
- [ ] 낙관적 UI 업데이트
- [ ] 로딩 상태 처리

### 6.2 게시물 좋아요 API

- [ ] `app/api/posts/[id]/like/route.ts` (POST) 생성
- [ ] Clerk 인증 확인
- [ ] Service Role로 likes 테이블 INSERT/DELETE (토글)
- [ ] 트리거가 자동으로 likes_count 업데이트
- [ ] 알림 자동 생성 (트리거)
- [ ] 성공/실패 로그

### 6.3 댓글 좋아요 버튼

- [ ] `components/comment/like-button.tsx` 생성
- [ ] 작은 하트 아이콘
- [ ] 게시물 좋아요와 동일한 로직

### 6.4 댓글 좋아요 API

- [ ] `app/api/comments/[id]/like/route.ts` (POST) 생성
- [ ] 토글 방식
- [ ] 알림 자동 생성

---

## 📋 Phase 7: 댓글 시스템 (Comment System)

### 7.1 댓글 리스트 컴포넌트

- [ ] `components/comment/comment-list.tsx` 생성
- [ ] 최신순 정렬 (created_at DESC)
- [ ] 댓글/대댓글 구분 표시
- [ ] 대댓글은 들여쓰기

### 7.2 댓글 아이템 컴포넌트

- [ ] `components/comment/comment-item.tsx` 생성
- [ ] 작성자 프로필 사진, 닉네임, 작성 시간
- [ ] 댓글 내용 (content)
- [ ] 좋아요 버튼 및 카운트
- [ ] 답글 버튼
- [ ] 삭제 버튼 (작성자 또는 게시물 작성자)

### 7.3 댓글 입력 컴포넌트

- [ ] `components/comment/comment-input.tsx` 생성
- [ ] 텍스트 입력창 (최대 200자)
- [ ] 제출 버튼
- [ ] 멘션 기능 (`@username`)
- [ ] 해시태그 지원

### 7.4 댓글 조회 API

- [ ] `app/api/posts/[id]/comments/route.ts` (GET) 생성
- [ ] Service Role로 comment_details 뷰 조회
- [ ] 페이지네이션 (20개씩)
- [ ] 댓글과 대댓글 그룹핑

### 7.5 댓글 작성 API

- [ ] `app/api/posts/[id]/comments/route.ts` (POST) 생성
- [ ] Clerk 인증 확인
- [ ] Service Role로 comments 테이블 INSERT
- [ ] parent_comment_id 처리 (대댓글)
- [ ] 트리거가 자동으로 comments_count 업데이트
- [ ] 알림 자동 생성 (트리거)
- [ ] 성공/실패 로그

### 7.6 댓글 삭제 API

- [ ] `app/api/comments/[id]/route.ts` (DELETE) 생성
- [ ] 권한 체크 (작성자 또는 게시물 작성자)
- [ ] Service Role로 comments 테이블 DELETE
- [ ] CASCADE로 대댓글 자동 삭제

---

## 📋 Phase 8: 프로필 페이지 (Profile)

### 8.1 프로필 페이지 레이아웃

- [ ] `app/profile/[username]/page.tsx` 생성
- [ ] 좌측 사이드바 (내 게시물, 저장한 게시물, 좋아요, 설정)
- [ ] 중앙: 프로필 정보 + 게시물 그리드

### 8.2 프로필 정보 컴포넌트

- [ ] `components/profile/profile-header.tsx` 생성
- [ ] 큰 원형 프로필 사진
- [ ] 닉네임, 소개글 (bio)
- [ ] 웹사이트 링크
- [ ] 게시물 수 / 팔로워 수 / 팔로잉 수
- [ ] 팔로우/언팔로우 버튼
- [ ] 설정 버튼 (본인 프로필만)

### 8.3 사용자 프로필 조회 API

- [ ] `app/api/users/[username]/route.ts` (GET) 생성
- [ ] Service Role로 users 테이블 조회
- [ ] 팔로우 관계 확인
- [ ] 게시물 수, 팔로워 수, 팔로잉 수 계산

### 8.4 사용자 게시물 조회 API

- [ ] `app/api/users/[username]/posts/route.ts` (GET) 생성
- [ ] Service Role로 조회
- [ ] 공개 범위 필터링
- [ ] 페이지네이션

---

## 📋 Phase 9: 팔로우 시스템 (Follow System)

### 9.1 팔로우 버튼 컴포넌트

- [ ] `components/user/follow-button.tsx` 생성
- [ ] 팔로우 / 팔로잉 / 요청됨 상태 표시
- [ ] 버튼 클릭 시 토글

### 9.2 팔로우 API

- [ ] `app/api/users/[id]/follow/route.ts` (POST) 생성
- [ ] Clerk 인증 확인
- [ ] Service Role로 follows 테이블 INSERT/DELETE (토글)
- [ ] 공개 계정: status = 'accepted'
- [ ] 비공개 계정: status = 'pending'
- [ ] 알림 자동 생성 (수락 시)

### 9.3 팔로워/팔로잉 목록 페이지

- [ ] `app/profile/[username]/followers/page.tsx` 생성
- [ ] `app/profile/[username]/following/page.tsx` 생성
- [ ] 사용자 리스트 (프로필 사진, 닉네임, 팔로우 버튼)

### 9.4 팔로우 목록 조회 API

- [ ] `app/api/users/[id]/followers/route.ts` (GET) 생성
- [ ] `app/api/users/[id]/following/route.ts` (GET) 생성
- [ ] Service Role로 조회
- [ ] status = 'accepted'인 관계만
- [ ] 페이지네이션

---

## 📋 Phase 10: 테스트 및 검증

### 10.1 기능 테스트

- [ ] 회원가입 → 온보딩 → 메인 피드 플로우
- [ ] 게시물 작성 → 이미지 업로드 → 해시태그 파싱
- [ ] 게시물 상세 → 좋아요 → 댓글 작성
- [ ] 프로필 → 팔로우/언팔로우

### 10.2 에러 핸들링 확인

- [ ] API 에러 메시지 사용자 친화적으로 수정
- [ ] 네트워크 에러 처리
- [ ] 토스트 알림 추가

### 10.3 로그 확인

- [ ] 각 단계의 console.log 확인
- [ ] 성공/실패 로그 검증
- [ ] 트리거 실행 결과 확인

---

## 🔒 주요 참고사항

### Service Role Key 보안

- ✅ 절대 `NEXT_PUBLIC_` 접두사 사용 금지
- ✅ 서버 컴포넌트/API Routes에서만 사용
- ✅ 클라이언트는 `anon` key만 사용

### Clerk 통합 (PRD 방식 + 추가 작업)

- ✅ JWT Template 설정 (supabase)
- ✅ Session Token 커스터마이징 (role: authenticated)
- ✅ Webhook으로 users 테이블 동기화

### RLS 비활성화

- ✅ 모든 테이블에서 RLS 비활성화 유지
- ✅ API Routes에서 비즈니스 로직으로 권한 체크

---

## 📝 진행 상황 업데이트

현재 진행 중인 Phase를 여기에 기록합니다:

- **현재 Phase:** Phase 0 - 준비 단계
- **다음 Phase:** Phase 1 - 인증 및 사용자 관리
