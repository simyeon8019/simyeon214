# subcategory 컬럼 오류 해결 가이드

## 오류 메시지

```
❌ 서브카테고리 상품 조회 실패: {
  code: '42703',
  message: 'column products.subcategory does not exist'
}
```

## 원인 분석

이 오류는 **애플리케이션이 연결한 Supabase 프로젝트에 마이그레이션이 적용되지 않았기 때문**입니다.

가능한 원인:

1. **로컬 Supabase 사용**: 로컬 개발 환경을 사용 중인데, 로컬 데이터베이스에 마이그레이션이 적용되지 않음
2. **다른 Supabase 프로젝트**: 환경 변수가 다른 Supabase 프로젝트를 가리키고 있음
3. **마이그레이션 미적용**: 마이그레이션 SQL을 실행했다고 생각했지만 실제로는 적용되지 않음

## 해결 방법

### 방법 1: 로컬 Supabase를 사용하는 경우

로컬 Supabase를 사용 중이라면, 로컬 데이터베이스에 마이그레이션을 적용해야 합니다.

#### 1-1. Supabase CLI로 확인

```bash
# Supabase 로컬 서버 상태 확인
supabase status

# 마이그레이션 목록 확인
supabase migration list

# 로컬 데이터베이스에 마이그레이션 적용
supabase db reset
```

#### 1-2. Supabase Dashboard (로컬) 사용

1. 로컬 Supabase Studio 접속: http://localhost:54323
2. SQL Editor 열기
3. 마이그레이션 파일 내용 실행:
   - `supabase/migrations/20251103135828_add_subcategory_to_products.sql`
   - `supabase/migrations/20251103140000_match_legacy_fashion_products.sql`

### 방법 2: 원격 Supabase 프로젝트를 사용하는 경우

#### 2-1. 연결된 프로젝트 확인

`.env.local` 또는 `.env` 파일에서 Supabase URL 확인:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
```

#### 2-2. 해당 프로젝트에 마이그레이션 적용

1. **Supabase Dashboard 접속**

   - https://supabase.com/dashboard
   - 환경 변수에 있는 프로젝트 선택

2. **SQL Editor 열기**

   - 좌측 메뉴에서 **SQL Editor** 클릭
   - **New query** 버튼 클릭

3. **마이그레이션 실행**

   - 첫 번째 마이그레이션 파일 내용 붙여넣기 및 실행:
     - `supabase/migrations/20251103135828_add_subcategory_to_products.sql`
   - 두 번째 마이그레이션 파일 내용 붙여넣기 및 실행:
     - `supabase/migrations/20251103140000_match_legacy_fashion_products.sql`

4. **검증**
   ```sql
   SELECT column_name FROM information_schema.columns
   WHERE table_name = 'products' AND column_name = 'subcategory';
   ```
   - 결과가 나와야 정상

### 방법 3: Supabase CLI 사용 (원격 프로젝트)

```bash
# Supabase 로그인
supabase login

# 프로젝트 링크
supabase link --project-ref <your-project-ref>

# 마이그레이션 적용
supabase db push
```

## 빠른 확인 방법

애플리케이션이 실제로 연결하고 있는 Supabase 프로젝트를 확인하려면:

### 1. 환경 변수 확인

```bash
# .env.local 또는 .env 파일 확인
cat .env.local
# 또는 Windows에서
type .env.local
```

### 2. 연결된 프로젝트 URL 확인

환경 변수의 `NEXT_PUBLIC_SUPABASE_URL` 값이 실제로 마이그레이션이 적용된 프로젝트인지 확인하세요.

### 3. Supabase Dashboard에서 직접 확인

1. Supabase Dashboard 접속
2. 해당 프로젝트 선택
3. Table Editor → products 테이블 열기
4. 컬럼 목록에서 `subcategory` 컬럼이 있는지 확인

## 예방 조치

향후 이런 문제를 방지하려면:

1. **로컬 개발 시**: Supabase CLI를 사용하여 마이그레이션 관리
2. **프로덕션 배포 시**: 환경 변수와 마이그레이션 적용 상태를 항상 확인
3. **문서화**: 어떤 Supabase 프로젝트에 마이그레이션을 적용했는지 기록

## 추가 디버깅

오류가 계속 발생하면:

1. **브라우저 개발자 도구**에서 실제 요청 URL 확인
2. **네트워크 탭**에서 Supabase API 요청 확인
3. **환경 변수 재확인**: 개발 서버 재시작 후에도 환경 변수가 올바르게 로드되는지 확인

## 참고

- 마이그레이션 가이드: `docs/MIGRATION_GUIDE_subcategory.md`
- 완료 보고서: `docs/MIGRATION_COMPLETE_subcategory.md`

## 관련 문서

데이터 유효성 검증과 관련된 오류를 확인하려면:

- 데이터 유효성 검증 오류 리포트: `docs/error-report-data-validation.md`
  - 상품 가격 NaN 표시 문제
  - 상품 목록이 표시되지 않는 문제
  - API 파라미터 검증 부재 문제
