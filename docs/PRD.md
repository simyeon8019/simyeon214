# Instagram Clone SNS - PRD (Product Requirements Document)

## 1. 프로젝트 개요

### 1.1 프로젝트 목표
- 인스타그램 스타일의 이미지 중심 소셜 네트워크 서비스 구축
- 20-40세대 타겟의 직관적이고 현대적인 UX 제공
- Next.js + Supabase + Clerk 기반의 확장 가능한 아키텍처 구현

### 1.2 기술 스택
- **Frontend**: Next.js 14+ (App Router)
- **Backend/Database**: Supabase (PostgreSQL, Storage, Realtime)
- **Authentication**: Clerk (Google, GitHub, Apple 로그인)
- **Development**: Cursor AI
- **Deployment**: Vercel
- **보고/관리**: Notion MCP (신고 데이터 저장)

### 1.3 기술 아키텍처 특이사항

#### Clerk + Supabase 통합
- **인증 방식**: Clerk JWT 토큰 기반
- **User ID 참조**: `auth.jwt()->>'sub'` 함수로 Clerk의 `sub` claim 사용
- **헬퍼 함수**: `requesting_user_id()` 함수로 현재 사용자 ID 조회
- Supabase의 기본 `auth.uid()` 대신 Clerk user ID 직접 참조

#### 보안 정책
- **개발 단계**: RLS(Row Level Security) 비활성화
- **프로덕션 전**: RLS 정책 수동 활성화 예정
- 모든 테이블은 RLS 비활성화 상태로 시작

---

## 2. 핵심 기능 명세

### Phase 1 (MVP) - 필수 기능

#### 2.1 인증 시스템
- **소셜 로그인**: Google, GitHub, Apple (Clerk 제공)
- **사용자 데이터 저장**: Clerk user ID를 `users.clerk_id`에 저장
- **프로필 초기 설정**
  - 닉네임 (2-20자, 중복 불가)
  - 프로필 사진 (선택, Supabase Storage 'avatars' 버킷)
  - 관심사 선택 (최소 3개, 최대 10개)
  
#### 2.2 온보딩 플로우
1. Clerk 소셜 로그인 (Google/GitHub/Apple)
2. Supabase users 테이블에 사용자 레코드 생성
3. 닉네임 설정 (중복 확인)
4. 관심사 선택 (15개 카테고리 중 선택)
   - 여행, 음식, 패션, 뷰티, 운동, 음악, 영화, 게임, 반려동물, 독서, 사진, 예술, 기술, 자동차, 인테리어
5. 추천 계정 팔로우 제안 (Skip 가능)
6. 메인 피드로 이동

#### 2.3 메인 피드 (홈 화면)
- **레이아웃**: 그리드형 게시물 목록 (3열)
- **필터링 옵션**
  - 전체 게시물
  - 사진만 (이미지 only)
  - 사진+글 (이미지 + 텍스트)
- **정렬**: 최신순 (created_at DESC)
- **무한 스크롤**: 20개씩 로드
- **관심사 기반 추천**: 선택한 관심사와 관련된 게시물 우선 표시
- **표시 정보**
  - 썸네일 이미지 (정사각형 크롭)
  - 좋아요 수 (아이콘 + 숫자)
  - 댓글 수 (아이콘 + 숫자)

#### 2.4 게시물 작성
- **이미지 업로드**
  - 최대 10장 (post_images 테이블 제약)
  - 지원 포맷: JPG, PNG, WEBP
  - 최대 파일 크기: 10MB/장
  - Supabase Storage 'posts' 버킷에 저장
  - 자동 썸네일 생성 (thumbnail_url)
  - display_order로 순서 관리
- **텍스트**
  - 최대 500자 (posts.caption CHECK 제약)
  - 줄바꿈 지원
- **해시태그**
  - `#` 로 시작
  - 자동 파싱 및 hashtags 테이블에 저장
  - 최대 30개
  - post_hashtags 테이블로 매핑
  - usage_count 자동 증가 (트리거)
- **위치 태그** (posts.location)
- **게시물 공개 범위**
  - 전체 공개 (기본값: 'public')
  - 팔로워만 ('followers')
  - 나만 보기 ('private')

#### 2.5 게시물 상세 보기
- **레이아웃**: 모달 또는 전체 페이지
  - 좌측: 이미지 슬라이더 (좌우 화살표, display_order 순)
  - 우측: 정보 패널
- **정보 표시**
  - 작성자 프로필 (사진, 닉네임, 팔로우 버튼)
  - 작성 시간 (상대 시간)
  - 본문 텍스트 (caption)
  - 해시태그 (클릭 가능 링크)
  - 좋아요 버튼 및 카운트 (likes_count)
  - 댓글 리스트 (최신 순, comments_count)
  - 댓글 입력창
- **작성자 전용 기능**
  - 수정 버튼 (caption, 이미지 순서 변경)
  - 삭제 버튼 (확인 모달 → CASCADE 삭제)

#### 2.6 댓글 시스템
- **댓글 작성**
  - 최대 200자 (comments.content CHECK 제약)
  - 해시태그 지원
  - 멘션 지원 (`@username`)
  - 알림 자동 생성 (트리거)
- **댓글 표시**
  - 작성자 프로필 사진
  - 닉네임
  - 작성 시간
  - 좋아요 버튼 (likes_count)
  - 답글 버튼
- **대댓글** (답글)
  - 1단계만 지원 (parent_comment_id 사용)
  - 들여쓰기 표시
  - 대대댓글 불가
- **댓글 삭제**
  - 본인 댓글만 삭제 가능
  - 게시물 작성자는 자기 게시물의 모든 댓글 삭제 가능
  - comments_count 자동 감소 (트리거)

#### 2.7 좋아요 시스템
- **게시물 좋아요**
  - 하트 아이콘 (빈 하트 ↔ 빨간 하트)
  - likes 테이블에 레코드 생성/삭제
  - posts.likes_count 자동 증감 (트리거)
  - 실시간 카운트 업데이트 (Supabase Realtime)
  - 알림 자동 생성 (본인 제외)
- **댓글 좋아요**
  - 작은 하트 아이콘
  - comments.likes_count 자동 증감 (트리거)
- **좋아요 한 사용자 목록**
  - 모달로 표시
  - 프로필 사진, 닉네임, 팔로우 버튼

#### 2.8 팔로우 시스템
- **양방향 팔로우** (친구 개념)
  - follows 테이블 사용
  - status: 'pending', 'accepted', 'rejected'
  - 공개 계정: 팔로우 즉시 'accepted'
  - 비공개 계정: 'pending' 상태로 대기
  - 수락/거절 기능
- **팔로우 요청 알림**
  - 팔로우 수락 시 알림 자동 생성 (트리거)
- **팔로워/팔로잉 목록**
  - 각 목록 별도 페이지
  - 프로필 사진, 닉네임, 팔로우 상태 버튼
  - 검색 기능 (username trigram 인덱스)

#### 2.9 프로필 페이지
- **레이아웃**
  - 좌측 사이드바: 마이페이지 메뉴
    - 내 게시물 (user_id 필터)
    - 저장한 게시물 (saved_posts 테이블)
    - 좋아요한 게시물 (likes 테이블)
    - 설정
  - 중앙: 프로필 정보
    - 프로필 사진 (큰 원형, profile_image_url)
    - 닉네임 (username)
    - 소개글 (bio, 최대 150자)
    - 웹사이트 링크 (website)
    - 게시물 수 / 팔로워 수 / 팔로잉 수
    - 팔로우/언팔로우 버튼 (follows 테이블 쿼리)
    - 메시지 보내기 버튼 (Phase 2)
- **게시물 그리드**: 3열 그리드 (post_details 뷰 사용)
- **공개/비공개 표시**: is_private 필드로 자물쇠 아이콘

#### 2.10 검색 기능
- **유저 검색**
  - 닉네임 검색 (부분 일치, pg_trgm 확장 사용)
  - 실시간 자동완성
  - 검색 결과: 프로필 사진, 닉네임, 팔로워 수
- **해시태그 검색**
  - 해시태그 클릭 시 post_hashtags 조인으로 관련 게시물 표시
  - 인기 해시태그 TOP 10 (usage_count DESC)
- **검색 히스토리**
  - 최근 검색어 저장 (로컬 스토리지)
  - 삭제 기능

#### 2.11 알림 시스템
- **알림 타입** (notifications.type)
  - 'follow': 새 팔로워
  - 'like_post': 게시물 좋아요
  - 'like_comment': 댓글 좋아요
  - 'comment': 새 댓글
  - 'reply': 답글 (대댓글)
  - 'mention': 멘션
- **알림 UI**
  - 헤더 벨 아이콘 (읽지 않은 알림 뱃지)
  - 드롭다운 알림 리스트
  - 알림 페이지 (전체 목록)
- **실시간 알림**
  - Supabase Realtime 구독
  - notifications 테이블 INSERT 이벤트 감지
- **알림 생성 로직** (트리거)
  - 본인이 자기 게시물에 좋아요/댓글 시 알림 생성하지 않음
  - actor_id, post_id, comment_id 연결

#### 2.12 신고/차단 시스템
- **신고 기능**
  - 게시물 신고
  - 댓글 신고
  - 사용자 신고
  - **신고 데이터 저장**: Notion MCP 연동 → Notion Database에 저장
  - 신고 사유 선택 (스팸, 폭력, 음란물, 기타)
  - 신고 정보: 신고자, 피신고자, 대상, 사유, 시간
- **차단 기능**
  - blocks 테이블 사용
  - 사용자 차단 (UNIQUE 제약)
  - 차단된 사용자의 게시물/댓글 숨김 (클라이언트 필터링)
  - 차단 목록 관리 (설정 페이지)
- **신고된 사용자 필터링**
  - Notion DB 조회 API
  - 피드/댓글 로드 시 신고된 사용자 게시물 자동 숨김
  - 관리자 검토 대기 상태 표시

#### 2.13 저장 기능
- **게시물 저장**
  - saved_posts 테이블 사용
  - 북마크 아이콘 토글
  - 프로필 > 저장한 게시물에서 확인

#### 2.14 계정 설정
- **공개/비공개 전환**
  - is_private 필드 토글
  - 비공개 계정: 팔로우 요청 승인 필요 (follows.status)
- **프로필 수정**
  - 닉네임 변경 (중복 확인, UNIQUE 제약)
  - 프로필 사진 변경 (avatars 버킷)
  - 소개글 수정 (bio)
  - 웹사이트 링크 (website)
- **관심사 수정**
  - user_interests 테이블 업데이트
- **로그아웃** (Clerk signOut)
- **회원 탈퇴**
  - users 테이블 DELETE
  - CASCADE로 모든 관련 데이터 자동 삭제

---

### Phase 2 - 확장 기능

#### 2.15 DM (다이렉트 메시지)
- messages 테이블 사용
- 1:1 채팅
- 이미지/파일 전송 (image_url)
- 읽음 표시 (is_read)
- 실시간 메시지 (Supabase Realtime 구독)

#### 2.16 스토리 기능
- stories 테이블 추가 필요
- 24시간 자동 삭제 (created_at + 24h)
- 이미지/동영상 업로드
- 스티커, 텍스트 오버레이

#### 2.17 릴스 (짧은 동영상)
- reels 테이블 추가 필요
- 세로형 동영상 (최대 90초)
- 음악 추가
- 효과 및 필터

#### 2.18 추천 알고리즘
- user_interests 기반 추천
- 팔로우 추천 (mutual friends)
- 인기 게시물 피드 (likes_count, comments_count 기반)

---

## 3. 데이터베이스 스키마

### 3.1 테이블 구조

#### Extensions
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- 텍스트 검색용
```

#### 핵심 테이블 (14개)
1. **users**: 사용자 정보 (clerk_id 연동)
2. **interests**: 관심사 카테고리 (15개 기본값)
3. **user_interests**: 사용자-관심사 매핑
4. **posts**: 게시물 (caption, visibility, counts)
5. **post_images**: 게시물 이미지 (1:N, 최대 10개)
6. **hashtags**: 해시태그 (usage_count 자동 관리)
7. **post_hashtags**: 게시물-해시태그 매핑
8. **comments**: 댓글/대댓글 (parent_comment_id)
9. **likes**: 좋아요 (게시물/댓글)
10. **follows**: 팔로우 관계 (status: pending/accepted/rejected)
11. **blocks**: 차단 목록
12. **saved_posts**: 저장한 게시물
13. **notifications**: 알림 (type별 분류)
14. **messages**: DM (Phase 2)

### 3.2 자동화 기능 (Triggers & Functions)

#### 1. update_updated_at()
- 적용 테이블: users, posts, comments, follows
- updated_at 자동 갱신

#### 2. update_likes_count()
- likes INSERT/DELETE 시 자동 실행
- posts.likes_count 또는 comments.likes_count 증감

#### 3. update_comments_count()
- comments INSERT/DELETE 시 자동 실행
- posts.comments_count 증감

#### 4. update_hashtag_usage_count()
- post_hashtags INSERT/DELETE 시 자동 실행
- hashtags.usage_count 증감

#### 5. create_notification()
- likes, comments, follows INSERT 시 자동 실행
- notifications 테이블에 레코드 생성
- 본인 액션 시 알림 생성하지 않음

#### 6. requesting_user_id() (헬퍼 함수)
- Clerk JWT의 sub claim 추출
- `auth.jwt()->>'sub'` 반환

### 3.3 인덱스 전략
- **주요 쿼리 패턴 고려**
  - 피드 조회: posts(created_at DESC)
  - 사용자 검색: users(username) + GIN trigram
  - 해시태그 검색: hashtags(name) + GIN trigram
  - 팔로우 관계: follows(follower_id, following_id)
  - 알림 조회: notifications(user_id, created_at DESC)

### 3.4 보안 및 권한 제어

#### Server-Side Authorization (Service Role Key 방식)
- **RLS 비활성화 유지**: 모든 테이블에서 RLS를 활성화하지 않음
- **서버에서 권한 제어**: Next.js API Routes에서 비즈니스 로직으로 권한 관리
- **Service Role Key 사용**: Supabase Admin 클라이언트로 모든 데이터 접근

#### Service Role 클라이언트 설정
```typescript
// lib/supabase-admin.ts
import { createClient } from '@supabase/supabase-js'

export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // 절대 브라우저 노출 금지
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)
```

#### 권한 제어 로직 (API Routes)
1. **사용자 인증**: Clerk의 `auth()`로 현재 사용자 확인
2. **데이터 조회**: Service Role로 필요한 데이터 쿼리
3. **권한 검증**: 코드 레벨에서 접근 권한 체크
   - 공개/비공개 게시물 필터링
   - 팔로우 관계 확인
   - 차단된 사용자 필터링
   - 본인 데이터 수정 권한 확인

#### 보안 주의사항
- **절대 금지**: `NEXT_PUBLIC_` 접두사로 Service Role Key 노출
- **서버 전용**: API Routes, Server Components, Edge Functions에서만 사용
- **클라이언트**: `anon` key만 사용 (제한된 권한)

### 3.5 Supabase Storage 버킷
1. **posts**
   - Public 액세스
   - 10MB 파일 제한
   - 허용 타입: image/jpeg, image/png, image/webp
   - 경로: `posts/{user_id}/{post_id}/{image_id}.{ext}`

2. **avatars**
   - Public 액세스
   - 5MB 파일 제한
   - 허용 타입: image/jpeg, image/png, image/webp
   - 경로: `avatars/{user_id}.{ext}`

---

## 4. API 엔드포인트 설계 및 데이터 타입

### 4.0 TypeScript 타입 정의

```typescript
// types/database.ts

export interface User {
  id: string // UUID
  clerk_id: string
  username: string // 2-20자
  email: string
  full_name: string | null
  bio: string | null // 최대 150자
  website: string | null
  profile_image_url: string | null
  is_private: boolean
  is_verified: boolean
  created_at: string // ISO 8601
  updated_at: string // ISO 8601
}

export interface Interest {
  id: string // UUID
  name: string
  slug: string
  icon: string | null
  created_at: string
}

export interface Post {
  id: string // UUID
  user_id: string // UUID
  caption: string | null // 최대 500자
  location: string | null
  visibility: 'public' | 'followers' | 'private'
  likes_count: number // >= 0
  comments_count: number // >= 0
  created_at: string
  updated_at: string
}

export interface PostImage {
  id: string // UUID
  post_id: string // UUID
  image_url: string
  thumbnail_url: string | null
  display_order: number // 0-9
  width: number | null
  height: number | null
  created_at: string
}

export interface PostDetail extends Post {
  username: string
  profile_image_url: string | null
  user_is_private: boolean
  user_is_verified: boolean
  images_count: number
  images: PostImage[]
}

export interface Comment {
  id: string // UUID
  post_id: string // UUID
  user_id: string // UUID
  parent_comment_id: string | null // UUID
  content: string // 1-200자
  likes_count: number // >= 0
  created_at: string
  updated_at: string
}

export interface CommentDetail extends Comment {
  username: string
  profile_image_url: string | null
  user_is_verified: boolean
  is_reply: boolean
}

export interface Hashtag {
  id: string // UUID
  name: string // without '#'
  usage_count: number // >= 0
  created_at: string
}

export interface Like {
  id: string // UUID
  user_id: string // UUID
  post_id: string | null // UUID
  comment_id: string | null // UUID
  created_at: string
}

export interface Follow {
  id: string // UUID
  follower_id: string // UUID
  following_id: string // UUID
  status: 'pending' | 'accepted' | 'rejected'
  created_at: string
  updated_at: string
}

export interface Notification {
  id: string // UUID
  user_id: string // UUID
  actor_id: string | null // UUID
  type: 'follow' | 'like_post' | 'like_comment' | 'comment' | 'reply' | 'mention'
  post_id: string | null // UUID
  comment_id: string | null // UUID
  is_read: boolean
  created_at: string
}

export interface SavedPost {
  id: string // UUID
  user_id: string // UUID
  post_id: string // UUID
  created_at: string
}

export interface Block {
  id: string // UUID
  blocker_id: string // UUID
  blocked_id: string // UUID
  created_at: string
}

// Request/Response 타입
export interface PaginationParams {
  page?: number // >= 1
  limit?: number // 1-100, default: 20
  cursor?: string // ISO 8601 timestamp or UUID
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    total: number
    page: number
    limit: number
    has_more: boolean
    next_cursor: string | null
  }
}
```

### 4.1 Next.js API Routes 구조

#### Authentication (Clerk)
- `POST /api/webhooks/clerk` - 사용자 생성/업데이트/삭제 동기화 (Service Role)

#### Posts
- `GET /api/posts` - 피드 조회 (권한: 공개 게시물 + 팔로잉 게시물)
- `GET /api/posts/[id]` - 게시물 상세 (권한: 공개 범위 체크)
- `POST /api/posts` - 게시물 작성 (권한: 본인만)
- `PUT /api/posts/[id]` - 게시물 수정 (권한: 작성자만)
- `DELETE /api/posts/[id]` - 게시물 삭제 (권한: 작성자만)

#### Comments
- `GET /api/posts/[id]/comments` - 댓글 목록 (권한: 게시물 볼 수 있는 사람)
- `POST /api/posts/[id]/comments` - 댓글 작성 (권한: 인증된 사용자)
- `DELETE /api/comments/[id]` - 댓글 삭제 (권한: 작성자 또는 게시물 작성자)

#### Likes
- `POST /api/posts/[id]/like` - 좋아요 토글 (권한: 인증된 사용자)
- `POST /api/comments/[id]/like` - 댓글 좋아요 토글 (권한: 인증된 사용자)

#### Follow
- `POST /api/users/[id]/follow` - 팔로우/언팔로우 (권한: 본인만)
- `PUT /api/follows/[id]/accept` - 팔로우 요청 수락 (권한: 요청 받은 사람)
- `PUT /api/follows/[id]/reject` - 팔로우 요청 거절 (권한: 요청 받은 사람)

#### Search
- `GET /api/search/users?q=` - 사용자 검색 (권한: 모든 사용자)
- `GET /api/search/hashtags?q=` - 해시태그 검색 (권한: 모든 사용자)

#### Notifications
- `GET /api/notifications` - 알림 목록 (권한: 본인만)
- `PUT /api/notifications/[id]/read` - 알림 읽음 처리 (권한: 본인만)

#### Reports (Notion MCP)
- `POST /api/reports` - 신고 제출 (권한: 인증된 사용자, Notion DB 저장)

### 4.2 권한 제어 패턴

모든 API Route는 다음 패턴을 따릅니다:

```typescript
export async function POST(request: Request) {
  // 1. Clerk 인증 확인
  const { userId } = auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 2. Supabase Admin으로 사용자 정보 조회
  const { data: user } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single()

  // 3. 비즈니스 로직으로 권한 검증
  // 예: 본인 게시물인지, 팔로우 관계인지 등

  // 4. Service Role로 데이터 작업
  const { data } = await supabaseAdmin
    .from('posts')
    .insert({ user_id: user.id, ... })

  return Response.json({ data })
}
```

### 4.3 클라이언트 Supabase 사용

클라이언트에서는 읽기 전용 쿼리만 제한적으로 사용:
- Realtime 구독 (알림, 댓글, 좋아요)
- 공개 데이터 조회 (캐싱용)
- **쓰기 작업은 항상 API Routes를 통해**

---

## 5. UI/UX 와이어프레임

### 5.1 화면 구성
1. **로그인/회원가입 페이지** (Clerk UI 컴포넌트)
2. **온보딩 (관심사 선택)** - 15개 카테고리 그리드
3. **메인 피드 (그리드)** - 3열, 필터 옵션, 무한 스크롤
4. **게시물 상세** - 모달 또는 전체 페이지
5. **게시물 작성** - 드래그 앤 드롭 이미지 업로드
6. **프로필 페이지** - 사이드바 + 그리드
7. **검색 페이지** - 탭 (사용자/해시태그)
8. **알림 페이지** - 타입별 분류
9. **설정 페이지** - 프로필 수정, 계정 설정

### 5.2 네비게이션
- **헤더**
  - 로고 (홈 링크)
  - 검색바
  - 알림 아이콘 (뱃지)
  - 프로필 아이콘 (드롭다운)
- **하단 네비게이션 (모바일)**
  - 홈
  - 검색
  - 게시물 작성
  - 알림
  - 프로필

### 5.3 반응형 디자인
- 데스크톱: 최대 1200px 컨테이너
- 태블릿: 2열 그리드
- 모바일: 2열 그리드, 하단 네비게이션

---

## 6. 기술적 고려사항

### 6.1 성능 최적화
- Next.js Image 컴포넌트 (자동 최적화)
- 이미지 Lazy Loading
- 무한 스크롤 가상화 (react-window)
- Supabase 쿼리 최적화 (인덱스 활용)
- 카운트 필드 비정규화 (likes_count, comments_count)

### 6.2 보안
- **Clerk 인증**: 모든 API Routes에서 `auth()` 사용
- **Service Role Key 보호**: 
  - 환경변수로 관리 (`SUPABASE_SERVICE_ROLE_KEY`)
  - 절대 `NEXT_PUBLIC_` 접두사 사용 금지
  - 서버 컴포넌트/API Routes에서만 사용
- **권한 제어**: 코드 레벨에서 비즈니스 로직으로 검증
- **XSS 방지**: DOMPurify로 사용자 입력 sanitization
- **CSRF 토큰**: Next.js 기본 제공
- **Rate Limiting**: Clerk, Vercel Edge Functions 활용
- **파일 업로드 검증**: MIME type, 크기, 확장자 체크

### 6.3 실시간 기능
- Supabase Realtime 구독
  - 새 알림 (notifications 테이블)
  - 새 댓글 (comments 테이블)
  - 좋아요 업데이트 (likes 테이블)
  - DM (messages 테이블, Phase 2)

### 6.4 파일 업로드
- Supabase Storage 사용
- 클라이언트 직접 업로드 (presigned URL)
- 이미지 리사이징 (Sharp, Next.js API Route)
- 썸네일 자동 생성
- CDN 캐싱 (Supabase 기본 제공)

### 6.5 Notion MCP 통합
- 신고 데이터 Notion Database 저장
- API 호출: `/api/reports` → Notion API
- 주기적으로 Notion DB 조회해 신고된 사용자 필터링

---

## 7. 개발 로드맵

### Week 1: 초기 설정
- [ ] Next.js 프로젝트 생성 (App Router)
- [ ] Clerk 설정 (Google, GitHub, Apple 로그인)
- [ ] Supabase 프로젝트 생성
- [ ] Supabase SQL 스키마 실행
- [ ] Clerk-Supabase 연동 (`requesting_user_id()` 함수)
- [ ] 환경변수 설정

### Week 2: 인증 및 온보딩
- [ ] Clerk UI 통합
- [ ] 사용자 프로필 생성 (users 테이블)
- [ ] 관심사 선택 UI (user_interests)
- [ ] 프로필 초기 설정 페이지

### Week 3-4: 게시물 기능
- [ ] 게시물 작성 (이미지 업로드, Supabase Storage)
- [ ] 게시물 목록 (그리드, 무한 스크롤)
- [ ] 게시물 상세 보기
- [ ] 게시물 수정/삭제
- [ ] 필터링 (사진만, 사진+글)

### Week 5: 소셜 기능 (좋아요, 댓글)
- [ ] 좋아요 기능 (posts, comments)
- [ ] 댓글 작성/삭제
- [ ] 대댓글 (답글)
- [ ] 실시간 카운트 업데이트 (Realtime)

### Week 6: 팔로우 시스템
- [ ] 팔로우/언팔로우
- [ ] 팔로우 요청 수락/거절
- [ ] 팔로워/팔로잉 목록
- [ ] 공개/비공개 계정 설정

### Week 7: 프로필 및 검색
- [ ] 프로필 페이지 (그리드)
- [ ] 프로필 수정
- [ ] 사용자 검색 (trigram)
- [ ] 해시태그 검색
- [ ] 저장한 게시물

### Week 8: 알림 시스템
- [ ] 알림 목록 UI
- [ ] 실시간 알림 (Supabase Realtime)
- [ ] 알림 읽음 처리
- [ ] 알림 뱃지

### Week 9: 신고/차단
- [ ] 신고 UI (모달)
- [ ] Notion MCP 연동
- [ ] 차단 기능
- [ ] 신고된 사용자 필터링

### Week 10: 최적화
- [ ] 이미지 최적화 (썸네일)
- [ ] 쿼리 최적화 (인덱스 확인)
- [ ] 코드 스플리팅
- [ ] Lighthouse 성능 테스트

### Week 11: 테스트
- [ ] E2E 테스트 (Playwright)
- [ ] 유닛 테스트 (주요 함수)
- [ ] 버그 수정
- [ ] 크로스 브라우저 테스트

### Week 12: 배포
- [ ] RLS 정책 활성화
- [ ] 환경변수 설정 (프로덕션)
- [ ] Vercel 배포
- [ ] Supabase 프로덕션 설정
- [ ] 모니터링 설정 (Sentry)

---

## 8. 성공 지표 (KPI)

### 8.1 사용자 지표
- DAU (일일 활성 사용자)
- MAU (월간 활성 사용자)
- 신규 가입자 수
- 재방문율

### 8.2 참여 지표
- 게시물 작