# 오류 리포트: cart_items 테이블 size 컬럼 NOT NULL 제약 조건 위반

## 📋 기본 정보

- **발생 일시**: 2025년 11월 3일 05:44:51 UTC
- **오류 유형**: PostgreSQL 제약 조건 위반 (NOT NULL Constraint Violation)
- **에러 코드**: `23502`
- **영향받는 파일**:
  - `supabase/migrations/*_create_cart_items_table.sql` (기존 마이그레이션)
  - `app/api/cart/route.ts`
  - `app/api/cart/[id]/route.ts`
- **심각도**: 🔴 Critical (장바구니 기능 완전 중단)

---

## 🐛 오류 메시지

### 서버 터미널 로그

```
❌ 장바구니 추가 실패: {
  error: {
    code: '23502',
    details: 'Failing row contains (a34bf41a-d00a-442b-85db-c2b2e89d4b6e, user_34lhre9lLDjKar55o58Eiivg7RA, 1f4e6c57-e666-4ff3-a85a-3d7225f59518, null, 3, 2025-11-03 05:44:51.546934+00, 2025-11-03 05:44:51.546934+00).',
    hint: null,
    message: 'null value in column "size" of relation "cart_items" violates not-null constraint'
  },
  userId: 'user_34lhre9lLDjKar55o58Eiivg7RA',
  productId: '1f4e6c57-e666-4ff3-a85a-3d7225f59518',
  quantity: 3,
  timestamp: '2025-11-03T05:44:51.581Z'
}
POST /api/cart 500 in 1236ms
```

### 브라우저 콘솔 로그

```
❌ 장바구니 추가 실패:
  에러 메시지: 장바구니에 추가하는데 실패했습니다.
  상품 ID: 1f4e6c57-e666-4ff3-a85a-3d7225f59518
  수량: 3
  발생 시간: 2025-11-03T05:48:14.529Z
```

### 네트워크 요청

```
POST http://localhost:3000/api/cart
Status: 500 Internal Server Error
```

---

## 🔍 원인 분석

### 문제점

1. **데이터베이스 스키마 설계 오류**

   `cart_items` 테이블의 `size` 컬럼이 `NOT NULL` 제약 조건으로 정의되어 있습니다.

   ```sql
   -- 기존 스키마 (문제 있음)
   CREATE TABLE cart_items (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     clerk_id TEXT NOT NULL,
     product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
     size TEXT NOT NULL,  -- ❌ NOT NULL 제약 조건
     quantity INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 99),
     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
     updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
   );
   ```

2. **API 코드 문제**

   `app/api/cart/route.ts`에서 장바구니에 상품을 추가할 때 `size` 필드를 전달하지 않고 있습니다.

   ```typescript
   // 기존 코드 (문제 있음)
   const { data, error: insertError } = await supabase
     .from("cart_items")
     .insert({
       clerk_id: userId,
       product_id,
       quantity: quantityNum,
       // size 필드 누락 ❌
     })
     .select()
     .single();
   ```

3. **비즈니스 로직 불일치**

   - 모든 상품이 사이즈를 가지는 것은 아님:
     - 전자제품: 사이즈 불필요
     - 도서: 사이즈 불필요
     - 식품: 사이즈 불필요
     - **의류/신발**: 사이즈 필수
   - 현재 스키마는 모든 상품에 사이즈를 강제하여 비즈니스 로직과 불일치

### 실패한 데이터 분석

```
Failing row:
- id: a34bf41a-d00a-442b-85db-c2b2e89d4b6e
- clerk_id: user_34lhre9lLDjKar55o58Eiivg7RA
- product_id: 1f4e6c57-e666-4ff3-a85a-3d7225f59518 (갤럭시 S24 울트라 - 전자제품)
- size: null  ❌ (NOT NULL 제약 조건 위반)
- quantity: 3
- created_at: 2025-11-03 05:44:51.546934+00
- updated_at: 2025-11-03 05:44:51.546934+00
```

**분석**:
- 상품은 "갤럭시 S24 울트라" (전자제품)
- 전자제품은 사이즈가 없어야 정상
- 하지만 `size` 컬럼이 `NOT NULL`로 정의되어 삽입 실패

---

## ✅ 해결 방법

### 1. 데이터베이스 스키마 수정 (마이그레이션)

**파일**: `supabase/migrations/20251103064900_alter_cart_items_size_nullable.sql`

```sql
-- 마이그레이션: cart_items 테이블의 size 컬럼을 NULL 허용으로 변경
-- 이유: 모든 상품이 사이즈를 가지는 것은 아님 (전자제품, 도서 등)
-- 사이즈가 필요한 상품(의류, 신발 등)만 size 값을 저장

-- size 컬럼의 NOT NULL 제약 조건 제거
ALTER TABLE cart_items
ALTER COLUMN size DROP NOT NULL;

-- 기존 데이터에 대한 처리 (필요시)
-- 이미 NULL 값이 있을 수 있으므로 안전하게 처리
COMMENT ON COLUMN cart_items.size IS '상품 사이즈 (선택 사항, 의류/신발 등에만 적용)';
```

### 2. API 코드 수정

#### `app/api/cart/route.ts` (GET 메서드)

**변경 전**:
```typescript
const { data: cartItems, error } = await supabase
  .from("cart_items")
  .select(
    `
    id,
    product_id,
    quantity,
    created_at,
    updated_at,
    products (
      id,
      name,
      price,
      image_url,
      category
    )
  `
  )
  .eq("clerk_id", userId)
  .order("created_at", { ascending: false });
```

**변경 후**:
```typescript
const { data: cartItems, error } = await supabase
  .from("cart_items")
  .select(
    `
    id,
    product_id,
    quantity,
    size,  // ✅ size 필드 추가 (optional)
    created_at,
    updated_at,
    products (
      id,
      name,
      price,
      image_url,
      category
    )
  `
  )
  .eq("clerk_id", userId)
  .order("created_at", { ascending: false });
```

#### `app/api/cart/route.ts` (POST 메서드)

**변경 전**:
```typescript
const { product_id, quantity } = body;

// 입력 검증
if (!product_id || typeof product_id !== "string" || product_id.trim().length === 0) {
  return NextResponse.json(
    { error: "유효한 상품 ID가 필요합니다." },
    { status: 400 }
  );
}
```

**변경 후**:
```typescript
const { product_id, quantity, size } = body;  // ✅ size 추가

// 입력 검증
if (!product_id || typeof product_id !== "string" || product_id.trim().length === 0) {
  return NextResponse.json(
    { error: "유효한 상품 ID가 필요합니다." },
    { status: 400 }
  );
}

// ✅ size 필드 검증 (선택 사항)
if (size !== undefined && size !== null && (typeof size !== "string" || size.trim().length === 0)) {
  return NextResponse.json(
    { error: "사이즈는 문자열이어야 합니다." },
    { status: 400 }
  );
}
```

**기존 장바구니 아이템 확인 로직 변경**:

**변경 전**:
```typescript
// 기존 장바구니 아이템 확인
const { data: existingItems, error: checkError } = await supabase
  .from("cart_items")
  .select("*")
  .eq("clerk_id", userId)
  .eq("product_id", product_id);
```

**변경 후**:
```typescript
// ✅ 기존 장바구니 아이템 확인 (같은 상품, 같은 사이즈)
const { data: existingItems, error: checkError } = await supabase
  .from("cart_items")
  .select("*")
  .eq("clerk_id", userId)
  .eq("product_id", product_id)
  .is("size", size || null);  // ✅ size도 비교
```

**삽입 로직 변경**:

**변경 전**:
```typescript
// 새 아이템 추가
const { data, error: insertError } = await supabase
  .from("cart_items")
  .insert({
    clerk_id: userId,
    product_id,
    quantity: quantityNum,
  })
  .select()
  .single();
```

**변경 후**:
```typescript
// ✅ 새 아이템 추가 (size optional 처리)
const insertData: {
  clerk_id: string;
  product_id: string;
  quantity: number;
  size?: string | null;
} = {
  clerk_id: userId,
  product_id,
  quantity: quantityNum,
};

// size가 제공된 경우에만 추가
if (size !== undefined && size !== null) {
  insertData.size = size;
}

const { data, error: insertError } = await supabase
  .from("cart_items")
  .insert(insertData)
  .select()
  .single();
```

#### `app/api/cart/[id]/route.ts`

주석 추가:

```typescript
/**
 * 장바구니 아이템 수량 변경 API
 * PUT /api/cart/[id]
 * 
 * 참고: size 필드는 변경 불가 (새로운 사이즈는 별도 장바구니 아이템으로 추가)
 */
```

---

## 📊 영향 범위

### 해결 전

- ❌ 모든 상품의 장바구니 추가 실패 (전자제품, 도서, 식품 등)
- ❌ 사용자는 장바구니 기능을 전혀 사용할 수 없음
- ❌ 500 에러로 인한 사용자 경험 저하

### 해결 후

- ✅ 모든 카테고리의 상품을 장바구니에 추가 가능
- ✅ 의류/신발 등 사이즈가 필요한 상품은 `size` 필드 전달
- ✅ 전자제품, 도서 등은 `size` 필드 없이 장바구니 추가 가능
- ✅ 같은 상품이지만 다른 사이즈는 별도 장바구니 아이템으로 관리

---

## 🔄 마이그레이션 적용 방법

### 로컬 환경

```bash
# Supabase CLI를 사용하여 마이그레이션 적용
npx supabase db push

# 또는 Supabase Studio에서 SQL 에디터로 수동 실행
```

### 프로덕션 환경

```bash
# Supabase 대시보드 > SQL Editor에서 실행
# 또는 CI/CD 파이프라인에서 자동 실행
```

---

## 🧪 테스트 시나리오

### 1. 전자제품 장바구니 추가 (사이즈 없음)

**요청**:
```json
POST /api/cart
{
  "product_id": "1f4e6c57-e666-4ff3-a85a-3d7225f59518",
  "quantity": 3
}
```

**기대 결과**:
- ✅ 200 OK
- ✅ 장바구니에 성공적으로 추가
- ✅ `size` 필드는 `null`

### 2. 의류 장바구니 추가 (사이즈 있음)

**요청**:
```json
POST /api/cart
{
  "product_id": "clothing-product-id",
  "quantity": 1,
  "size": "L"
}
```

**기대 결과**:
- ✅ 200 OK
- ✅ 장바구니에 성공적으로 추가
- ✅ `size` 필드는 `"L"`

### 3. 같은 의류 다른 사이즈 추가

**요청 1**:
```json
POST /api/cart
{
  "product_id": "clothing-product-id",
  "quantity": 1,
  "size": "L"
}
```

**요청 2**:
```json
POST /api/cart
{
  "product_id": "clothing-product-id",
  "quantity": 1,
  "size": "M"
}
```

**기대 결과**:
- ✅ 두 개의 별도 장바구니 아이템 생성
- ✅ 각 아이템은 서로 다른 `size` 값 보유

### 4. 장바구니 조회

**요청**:
```
GET /api/cart
```

**기대 결과**:
- ✅ 200 OK
- ✅ `size` 필드 포함된 장바구니 아이템 목록 반환
- ✅ `size`가 `null`인 아이템도 정상 반환

---

## 📝 관련 문서

- `docs/TODO.md`: 작업 목록
- `docs/CHANGELOG.md`: 변경 이력
- `supabase/migrations/`: 데이터베이스 마이그레이션 파일들

---

## 🔮 향후 개선 사항

### 1. 타입 정의 추가

```typescript
// types/cart.ts (새 파일 생성 예정)
export interface CartItem {
  id: string;
  clerk_id: string;
  product_id: string;
  quantity: number;
  size?: string | null;  // optional
  created_at: string;
  updated_at: string;
}

export interface CartItemWithProduct extends CartItem {
  products: {
    id: string;
    name: string;
    price: number;
    image_url: string | null;
    category: string;
  };
}
```

### 2. 프론트엔드 UI 개선

- 의류/신발 상품 상세 페이지에 사이즈 선택 UI 추가
- 장바구니 페이지에 사이즈 정보 표시
- 사이즈별 재고 관리 기능 추가

### 3. 데이터베이스 인덱스 추가

```sql
-- 성능 개선을 위한 복합 인덱스
CREATE INDEX idx_cart_items_clerk_product_size 
ON cart_items (clerk_id, product_id, size);
```

---

## ✅ 완료 체크리스트

- [x] 마이그레이션 파일 생성 (`20251103064900_alter_cart_items_size_nullable.sql`)
- [x] `app/api/cart/route.ts` 수정 (GET, POST 메서드)
- [x] `app/api/cart/[id]/route.ts` 주석 추가
- [x] 에러 리포트 문서 작성
- [ ] 마이그레이션 적용 (로컬 환경)
- [ ] 테스트 실행 (모든 시나리오)
- [ ] 프로덕션 배포

---

**작성일**: 2025년 11월 3일  
**작성자**: AI Assistant  
**최종 업데이트**: 2025년 11월 3일

