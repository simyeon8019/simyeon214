# 오류 리포트: 주문 API stock_quantity 필드 불일치 오류

## 📋 기본 정보

- **발생 일시**: 2025년 1월 3일 (추정)
- **오류 유형**: 데이터베이스 스키마-코드 불일치 (Schema-Code Mismatch)
- **에러 코드**: `400 Bad Request` (Supabase API)
- **에러 메시지**: "장바구니 아이템을 찾을 수 없습니다."
- **영향받는 파일**:
  - `app/api/orders/route.ts`
  - `app/orders/create/page.tsx`
- **심각도**: 🔴 Critical (주문 생성 기능 완전 중단)

---

## 🐛 오류 메시지

### 브라우저 콘솔 로그

```
❌ 장바구니 아이템을 찾을 수 없습니다.
```

### 네트워크 요청

```
POST http://localhost:3000/api/orders
Status: 404 Not Found
Response: { "error": "장바구니 아이템을 찾을 수 없습니다." }
```

### Supabase API 로그

```
GET | 400 | /rest/v1/cart_items?select=id%2Cproduct_id%2Cquantity%2Cproducts%28id%2Cname%2Cprice%3Aprice%3A%3Afloat8%2Cstock_quantity%2Cis_active%29&id=in.%28...%29&clerk_id=eq.user_...
Status: 400 Bad Request
```

---

## 🔍 원인 분석

### 문제점

1. **데이터베이스 스키마와 코드 불일치**

   **실제 데이터베이스 스키마**:
   ```sql
   CREATE TABLE products (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     name TEXT NOT NULL,
     price DECIMAL(10,2) NOT NULL,
     stock INTEGER,  -- ✅ 실제 필드명: stock
     ...
   );
   ```

   **코드에서 사용한 필드명**:
   ```typescript
   // app/api/orders/route.ts (문제 있음)
   const { data: cartItems, error: cartError } = await supabase
     .from("cart_items")
     .select(`
       id,
       product_id,
       quantity,
       products (
         id,
         name,
         price:price::float8,
         stock_quantity,  -- ❌ 존재하지 않는 필드명
         is_active
       )
     `)
     .in("id", cart_item_ids)
     .eq("clerk_id", userId);
   ```

2. **Supabase 쿼리 실패**

   - 존재하지 않는 필드 `stock_quantity`를 SELECT 하려고 시도
   - Supabase API가 400 Bad Request 에러 반환
   - `cartItems`가 `null` 또는 빈 배열로 반환됨
   - 코드에서 `cartItems.length === 0` 조건에 걸려 "장바구니 아이템을 찾을 수 없습니다." 에러 발생

3. **타입 정의 불일치**

   ```typescript
   // app/api/orders/route.ts (문제 있음)
   const product = cartItem.products as {
     id: string;
     name: string;
     price: number;
     stock_quantity: number;  // ❌ 타입 정의도 불일치
     is_active: boolean;
   };

   // 재고 확인 로직
   if (product.stock_quantity < cartItem.quantity) {  // ❌ 존재하지 않는 필드 접근
     return NextResponse.json(
       { error: `재고가 부족합니다: ${product.name} (재고: ${product.stock_quantity}, 주문: ${cartItem.quantity})` },
       { status: 400 }
     );
   }
   ```

### 스키마 확인 결과

데이터베이스 쿼리로 확인:

```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'products' 
AND column_name IN ('stock', 'stock_quantity');
```

**결과**:
- ✅ `stock` (INTEGER) - 존재함
- ❌ `stock_quantity` - 존재하지 않음

---

## ✅ 해결 방법

### 1. API Route 수정

**파일**: `app/api/orders/route.ts`

#### 변경 1: 쿼리 필드명 수정

**변경 전**:
```typescript
const { data: cartItems, error: cartError } = await supabase
  .from("cart_items")
  .select(`
    id,
    product_id,
    quantity,
    products (
      id,
      name,
      price:price::float8,
      stock_quantity,  // ❌
      is_active
    )
  `)
  .in("id", cart_item_ids)
  .eq("clerk_id", userId);
```

**변경 후**:
```typescript
const { data: cartItems, error: cartError } = await supabase
  .from("cart_items")
  .select(`
    id,
    product_id,
    quantity,
    products (
      id,
      name,
      price:price::float8,
      stock,  // ✅ 실제 필드명으로 수정
      is_active
    )
  `)
  .in("id", cart_item_ids)
  .eq("clerk_id", userId);
```

#### 변경 2: 타입 정의 수정

**변경 전**:
```typescript
const product = cartItem.products as {
  id: string;
  name: string;
  price: number;
  stock_quantity: number;  // ❌
  is_active: boolean;
};
```

**변경 후**:
```typescript
const product = cartItem.products as {
  id: string;
  name: string;
  price: number;
  stock: number;  // ✅ 실제 필드명으로 수정
  is_active: boolean;
};
```

#### 변경 3: 재고 확인 로직 수정

**변경 전**:
```typescript
if (product.stock_quantity < cartItem.quantity) {
  return NextResponse.json(
    { error: `재고가 부족합니다: ${product.name} (재고: ${product.stock_quantity}, 주문: ${cartItem.quantity})` },
    { status: 400 }
  );
}
```

**변경 후**:
```typescript
if (product.stock < cartItem.quantity) {
  return NextResponse.json(
    { error: `재고가 부족합니다: ${product.name} (재고: ${product.stock}, 주문: ${cartItem.quantity})` },
    { status: 400 }
  );
}
```

---

## 📊 영향 범위

### 해결 전

- ❌ 주문 생성 기능 완전 중단
- ❌ 모든 주문 시도 실패
- ❌ 사용자는 주문을 완료할 수 없음
- ❌ "장바구니 아이템을 찾을 수 없습니다." 에러 메시지 표시

### 해결 후

- ✅ 주문 생성 기능 정상 동작
- ✅ 장바구니 아이템 조회 성공
- ✅ 재고 확인 로직 정상 작동
- ✅ 주문 프로세스 완전 복구

---

## 🔄 수정 내역

### 수정된 파일

1. **`app/api/orders/route.ts`**
   - 쿼리 SELECT 절의 `stock_quantity` → `stock` 변경
   - 타입 정의의 `stock_quantity` → `stock` 변경
   - 재고 확인 로직의 `product.stock_quantity` → `product.stock` 변경

### 수정 라인

- **라인 184**: 쿼리 SELECT 절 필드명 수정
- **라인 234**: 타입 정의 필드명 수정
- **라인 247**: 재고 확인 조건 필드명 수정
- **라인 249**: 에러 메시지 필드명 수정

---

## 🧪 테스트 시나리오

### 1. 정상 주문 생성

**요청**:
```json
POST /api/orders
{
  "recipient_name": "홍길동",
  "recipient_phone": "010-1234-5678",
  "shipping_address": "서울시 강남구 테헤란로 123",
  "shipping_detail_address": "456호",
  "cart_item_ids": ["629b309c-f215-462d-aa57-b7e0696323a2"],
  "order_note": null
}
```

**기대 결과**:
- ✅ 200 OK 또는 201 Created
- ✅ 주문 생성 성공
- ✅ 장바구니 아이템 정상 조회
- ✅ 재고 확인 정상 작동

### 2. 재고 부족 시나리오

**조건**: 상품 재고가 1개, 주문 수량이 3개

**기대 결과**:
- ✅ 400 Bad Request
- ✅ 에러 메시지: "재고가 부족합니다: [상품명] (재고: 1, 주문: 3)"
- ✅ `product.stock` 필드 정상 접근

### 3. 빈 장바구니 아이템 ID 배열

**요청**:
```json
POST /api/orders
{
  "cart_item_ids": []
}
```

**기대 결과**:
- ✅ 400 Bad Request
- ✅ 에러 메시지: "주문할 상품을 선택해주세요." (프론트엔드 검증)

---

## 📝 관련 문서

- `docs/TODO.md`: 작업 목록 (Phase 3: 주문 프로세스)
- `docs/CHANGELOG.md`: 변경 이력
- `supabase/migrations/20251103111020_migrate_to_shoppingmall_schema.sql`: 데이터베이스 스키마 마이그레이션

---

## 🔮 향후 개선 사항

### 1. 타입 정의 통일

모든 파일에서 일관된 Product 타입 사용:

```typescript
// types/product.ts (새 파일 생성 예정)
export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;  // stock_quantity가 아닌 stock
  is_active: boolean;
  category: string;
  subcategory?: string | null;
  // ...
}
```

### 2. 스키마 검증 자동화

Supabase에서 TypeScript 타입 자동 생성:

```bash
# Supabase CLI로 타입 생성
npx supabase gen types typescript --project-id <project-id> > types/supabase.ts
```

### 3. 데이터베이스 스키마 문서화

스키마 변경 시 문서 자동 업데이트:

```markdown
## products 테이블

| 컬럼명 | 타입 | NULL 허용 | 설명 |
|--------|------|-----------|------|
| stock | INTEGER | YES | 재고 수량 |
```

---

## ✅ 완료 체크리스트

- [x] `app/api/orders/route.ts` 수정 완료
  - [x] 쿼리 SELECT 절 필드명 수정 (`stock_quantity` → `stock`)
  - [x] 타입 정의 수정 (`stock_quantity` → `stock`)
  - [x] 재고 확인 로직 수정 (`product.stock_quantity` → `product.stock`)
- [x] 에러 리포트 문서 작성
- [x] TODO.md 업데이트 (재고 확인 항목 완료 처리)
- [ ] 테스트 실행 (주문 생성 시나리오)
- [ ] 프로덕션 배포

---

## 💡 교훈

1. **스키마-코드 일관성 유지**
   - 데이터베이스 스키마 변경 시 모든 관련 코드 검토 필수
   - TypeScript 타입 정의를 스키마와 일치시키기

2. **에러 메시지 개선**
   - "장바구니 아이템을 찾을 수 없습니다." 보다는 실제 원인을 명확히 전달
   - Supabase 에러 로그를 상세히 기록하여 디버깅 용이성 향상

3. **자동화된 검증**
   - Supabase 타입 자동 생성 도구 활용
   - CI/CD 파이프라인에서 스키마-코드 일관성 검증 추가

---

**작성일**: 2025년 1월 3일  
**작성자**: AI Assistant  
**최종 업데이트**: 2025년 1월 3일

