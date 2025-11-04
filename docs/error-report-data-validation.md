# 오류 리포트: 데이터 유효성 검증 부재로 인한 런타임 에러

## 📋 기본 정보

- **발생 일시**: 2025년 11월
- **오류 유형**: 데이터 유효성 검증 부재로 인한 런타임 에러
- **영향받는 파일**:
  - `app/api/products/route.ts`
  - `app/api/products/[id]/route.ts`
  - `app/api/cart/route.ts`
  - `app/api/cart/[id]/route.ts`
  - `app/products/page.tsx`
  - `app/products/[id]/page.tsx`
  - `app/categories/[category]/[subcategory]/page.tsx`
  - `app/page.tsx`
  - `components/ProductCard.tsx`
  - `lib/utils/image-placeholder.ts`
  - `actions/storage.ts`
- **심각도**: 🔴 High (데이터 무결성 문제, 사용자 경험 저하)

---

## 🐛 오류 메시지

### 1. 상품 가격 NaN 표시

```
가격이 "NaN원"으로 표시됨
```

**발생 위치**: `components/ProductCard.tsx` (23번째 줄)
**원인**: `price` 필드가 숫자가 아니거나 유효하지 않은 값

### 2. 상품 목록이 표시되지 않음

```
상품 목록이 비어 있거나 일부만 표시됨
```

**발생 위치**:

- `app/categories/[category]/[subcategory]/page.tsx`
- `app/products/page.tsx`
- `app/page.tsx`

**원인**:

- ProductCard에 잘못된 props 전달
- 유효하지 않은 데이터가 필터링되지 않음

### 3. API 파라미터 검증 부재

```
잘못된 쿼리 파라미터로 인한 예상치 못한 동작
예: page=-1, limit=999999, sort=invalid_value
```

**발생 위치**:

- `app/api/products/route.ts`
- `app/api/cart/route.ts`

**원인**: 쿼리 파라미터 및 요청 body 데이터 검증 부재

### 4. 장바구니 추가 응답 파싱 오류

```
장바구니에 추가하는데 실패했습니다.
```

**발생 위치**: `app/products/[id]/page.tsx` (161번째 줄, `handleAddToCart` 함수)

**원인**:

- API 응답 JSON 파싱 실패 시 에러 처리 부재
- 응답이 이미 소비된 후 재사용 시도
- 에러 응답의 구조가 예상과 다를 때 처리 부재

### 5. 최신 상품 조회 에러 로깅 부족

```
최신 상품 조회 실패: {}
```

**발생 위치**: `app/page.tsx` (179번째 줄)

**원인**: Supabase 에러 객체가 빈 객체로 표시되거나 에러 상세 정보가 로깅되지 않음

---

## 🔍 원인 분석

### 문제점

1. **API 라우트 파라미터 검증 부재**

   - 쿼리 파라미터(`page`, `limit`, `sort`)의 타입 및 범위 검증 없음
   - 요청 body 데이터의 타입 검증 없음
   - 잘못된 값이 그대로 쿼리에 전달되어 예상치 못한 결과 발생

2. **Supabase 쿼리 결과 검증 부재**

   - 데이터베이스에서 조회한 데이터의 필수 필드 검증 없음
   - `null`, `undefined`, 잘못된 타입의 데이터가 그대로 전달됨
   - 유효하지 않은 데이터가 UI에 렌더링되어 오류 발생

3. **Client Component 응답 검증 부재**

   - API 응답 데이터의 유효성 검증 없음
   - 타입 정의만 있고 런타임 검증 없음
   - 잘못된 데이터로 인한 렌더링 오류

4. **유틸리티 함수 파라미터 검증 부재**

   - 함수 파라미터의 타입 및 값 검증 없음
   - 보안 관련 함수(파일 경로 등)의 보안 검증 없음
   - 예상치 못한 입력값으로 인한 오류

5. **서버 컴포넌트 데이터 검증 부재**

   - Supabase에서 조회한 데이터를 그대로 사용
   - 필수 필드 누락, 타입 불일치 데이터가 전달됨

6. **API 응답 파싱 에러 처리 부재**

   - JSON 파싱 실패 시 처리 로직 부족
   - 응답 본문이 이미 읽힌 경우 재사용 시도
   - 에러 응답 구조가 예상과 다를 때 대응 부족

7. **에러 로깅 상세 정보 부족**
   - Supabase 에러 객체의 상세 정보가 로깅되지 않음
   - 디버깅에 필요한 정보 부족

---

## ✅ 해결 방법

### 해결 단계

1. **API 라우트 쿼리 파라미터 검증 추가**

   - `page`, `limit` 범위 검증 (1 이상, limit은 1-100)
   - `sort` 옵션 검증 (허용된 값만 허용)
   - 요청 body JSON 파싱 에러 처리
   - 타입 및 형식 검증

2. **Supabase 쿼리 결과 검증 추가**

   - 모든 상품 조회 API/페이지에서 필수 필드 검증
   - 유효하지 않은 데이터 필터링 및 로그 기록
   - 필수 필드: `id`, `name`, `price`, `category`

3. **API 요청 Body 검증 강화**

   - JSON 파싱 에러 처리
   - 타입 검증 (문자열, 숫자, 정수 등)
   - 범위 검증 (수량 1-99, 만료 시간 1-3600초 등)
   - 필수 필드 검증

4. **Client Component 응답 검증 추가**

   - API 응답 데이터 검증 및 필터링
   - 페이지네이션 데이터 검증
   - 유효하지 않은 데이터 제외 및 로그 기록

5. **유틸리티 함수 파라미터 검증 추가**

   - 파라미터 타입 및 값 검증
   - 보안 검증 (파일 경로 탐색 공격 방지)
   - 범위 검증 (만료 시간 등)

6. **Server Component 데이터 검증 추가**

   - Supabase 쿼리 결과 검증 및 필터링
   - 유효하지 않은 데이터 제외

7. **API 응답 파싱 에러 처리 개선**

   - JSON 파싱 실패 시 텍스트 응답 시도
   - 응답 데이터 유효성 검증 추가
   - 상세한 에러 로깅

8. **에러 로깅 개선**
   - Supabase 에러 객체의 모든 속성 로깅
   - 디버깅에 필요한 상세 정보 기록

### 적용된 변경사항

#### 변경 전

```typescript
// app/api/products/route.ts
const page = parseInt(searchParams.get("page") || "1", 10);
const limit = parseInt(searchParams.get("limit") || "16", 10);
const sort = searchParams.get("sort") || "latest";

// 검증 없이 바로 사용
query = query.range((page - 1) * limit, page * limit - 1);
```

```typescript
// components/ProductCard.tsx
const formattedPrice = new Intl.NumberFormat("ko-KR").format(price);
// price가 NaN이면 "NaN원" 표시
```

```typescript
// app/products/page.tsx
if (data.success) {
  setProducts(data.products); // 검증 없이 바로 사용
  setPagination(data.pagination);
}
```

#### 변경 후

```typescript
// app/api/products/route.ts
// 페이지네이션 파라미터 검증
const pageParam = searchParams.get("page");
const page = parseInt(pageParam || "1", 10);
if (isNaN(page) || page < 1) {
  return NextResponse.json(
    { error: "잘못된 페이지 번호입니다. 1 이상의 숫자여야 합니다." },
    { status: 400 }
  );
}

const limitParam = searchParams.get("limit");
const limit = parseInt(limitParam || "16", 10);
if (isNaN(limit) || limit < 1 || limit > 100) {
  return NextResponse.json(
    { error: "잘못된 페이지 크기입니다. 1 이상 100 이하여야 합니다." },
    { status: 400 }
  );
}

// 정렬 옵션 검증
const sortParam = searchParams.get("sort");
const validSortOptions = ["latest", "name", "price"];
const sort = validSortOptions.includes(sortParam || "")
  ? sortParam || "latest"
  : "latest";

// 상품 데이터 필터링
const productsWithImages =
  products && products.length > 0
    ? await Promise.all(
        products
          .filter((product) => {
            // 필수 필드 검증
            const isValid =
              product &&
              typeof product.id === "string" &&
              product.id.length > 0 &&
              typeof product.name === "string" &&
              product.name.length > 0 &&
              typeof product.price === "number" &&
              !isNaN(product.price) &&
              product.price >= 0 &&
              typeof product.category === "string" &&
              product.category.length > 0;

            if (!isValid) {
              console.warn("⚠️ 유효하지 않은 상품 데이터 필터링:", {
                productId: product?.id,
                productName: product?.name,
                price: product?.price,
                category: product?.category,
                timestamp: new Date().toISOString(),
              });
            }
            return isValid;
          })
          .map(async (product) => {
            /* ... */
          })
      )
    : [];
```

```typescript
// components/ProductCard.tsx
// 가격 유효성 검사 및 포맷팅
const validPrice =
  typeof price === "number" && !isNaN(price) && price >= 0 ? price : 0;
const formattedPrice = new Intl.NumberFormat("ko-KR").format(validPrice);

// 가격 데이터 유효성 검사 로그 (개발 환경에서만)
if (
  process.env.NODE_ENV === "development" &&
  (typeof price !== "number" || isNaN(price))
) {
  console.warn("⚠️ ProductCard: 유효하지 않은 가격 데이터:", {
    productId: id,
    productName: name,
    price,
    timestamp: new Date().toISOString(),
  });
}
```

```typescript
// app/products/page.tsx
if (data.success) {
  // 응답 데이터 유효성 검증 및 필터링
  const validProducts = (data.products || []).filter((product) => {
    const isValid =
      product &&
      typeof product.id === "string" &&
      product.id.length > 0 &&
      typeof product.name === "string" &&
      product.name.length > 0 &&
      typeof product.price === "number" &&
      !isNaN(product.price) &&
      product.price >= 0 &&
      typeof product.category === "string" &&
      product.category.length > 0;

    if (!isValid) {
      console.warn("⚠️ 유효하지 않은 상품 데이터 필터링:", {
        productId: product?.id,
        productName: product?.name,
        price: product?.price,
        category: product?.category,
        timestamp: new Date().toISOString(),
      });
    }
    return isValid;
  });

  // 페이지네이션 데이터 검증
  const pagination = data.pagination;
  if (
    !pagination ||
    typeof pagination.page !== "number" ||
    typeof pagination.limit !== "number" ||
    typeof pagination.total !== "number" ||
    typeof pagination.totalPages !== "number"
  ) {
    console.warn("⚠️ 유효하지 않은 페이지네이션 데이터, 기본값 사용:", {
      pagination: data.pagination,
      timestamp: new Date().toISOString(),
    });
    setPagination({
      page: 1,
      limit: 16,
      total: validProducts.length,
      totalPages: Math.ceil(validProducts.length / 16),
    });
  } else {
    setPagination(pagination);
  }

  setProducts(validProducts);
}
```

```typescript
// app/api/cart/route.ts
let body;
try {
  body = await request.json();
} catch (error) {
  return NextResponse.json(
    { error: "잘못된 요청 형식입니다. JSON 형식이 필요합니다." },
    { status: 400 }
  );
}

const { product_id, quantity } = body;

// 입력 검증
if (
  !product_id ||
  typeof product_id !== "string" ||
  product_id.trim().length === 0
) {
  return NextResponse.json(
    { error: "유효한 상품 ID가 필요합니다." },
    { status: 400 }
  );
}

// 수량 타입 및 값 검증
const quantityNum =
  typeof quantity === "string" ? parseInt(quantity, 10) : quantity;

if (typeof quantityNum !== "number" || isNaN(quantityNum)) {
  return NextResponse.json(
    { error: "수량은 숫자여야 합니다." },
    { status: 400 }
  );
}

// 수량 범위 검증 (1-99)
if (quantityNum < 1 || quantityNum > 99 || !Number.isInteger(quantityNum)) {
  return NextResponse.json(
    { error: "수량은 1개 이상 99개 이하의 정수여야 합니다." },
    { status: 400 }
  );
}
```

```typescript
// actions/storage.ts
export async function deleteUserFile(userId: string, fileName: string) {
  // 파라미터 유효성 검증
  if (typeof userId !== "string" || userId.trim().length === 0) {
    throw new Error("유효한 사용자 ID가 필요합니다.");
  }

  if (typeof fileName !== "string" || fileName.trim().length === 0) {
    throw new Error("유효한 파일명이 필요합니다.");
  }

  // 파일명 보안 검증 (경로 탐색 공격 방지)
  if (
    fileName.includes("..") ||
    fileName.includes("/") ||
    fileName.includes("\\")
  ) {
    throw new Error("잘못된 파일명 형식입니다.");
  }

  // ... 나머지 로직
}
```

```typescript
// lib/utils/image-placeholder.ts
export async function getProductImageUrl(
  existingImageUrl: string | null,
  productName: string,
  category?: string
): Promise<string | null> {
  // 파라미터 유효성 검증
  if (typeof productName !== "string" || productName.trim().length === 0) {
    console.warn("⚠️ getProductImageUrl: 유효하지 않은 productName:", {
      productName,
      category,
      timestamp: new Date().toISOString(),
    });
    return null;
  }

  if (
    category !== undefined &&
    (typeof category !== "string" || category.trim().length === 0)
  ) {
    console.warn(
      "⚠️ getProductImageUrl: 유효하지 않은 category, undefined로 처리:",
      {
        productName,
        category,
        timestamp: new Date().toISOString(),
      }
    );
    category = undefined;
  }

  // ... 나머지 로직
}
```

---

## 📊 영향 범위

### 영향받는 API 엔드포인트

- ✅ `GET /api/products` - 상품 목록 조회
- ✅ `GET /api/products/[id]` - 상품 상세 조회
- ✅ `POST /api/cart` - 장바구니 추가
- ✅ `PUT /api/cart/[id]` - 장바구니 수량 변경
- ✅ `DELETE /api/cart/[id]` - 장바구니 삭제

### 영향받는 페이지

- ✅ 홈페이지 (`/`)
- ✅ 상품 목록 페이지 (`/products`)
- ✅ 상품 상세 페이지 (`/products/[id]`)
- ✅ 카테고리 페이지 (`/categories/[category]/[subcategory]`)

### 영향받는 컴포넌트

- ✅ `components/ProductCard.tsx`
- ✅ `components/ProductSection.tsx`

### 영향받는 유틸리티 함수

- ✅ `lib/utils/image-placeholder.ts`
- ✅ `actions/storage.ts`

---

## 🔒 검증 항목 목록

### 1. API 라우트 쿼리 파라미터 검증

- `page`: 숫자, 1 이상
- `limit`: 숫자, 1 이상 100 이하
- `sort`: 허용된 값만 (`latest`, `name`, `price`)

### 2. API 요청 Body 검증

- `product_id`: 문자열, 비어있지 않음
- `quantity`: 숫자, 정수, 1-99 범위
- JSON 파싱 에러 처리

### 3. Supabase 쿼리 결과 검증

- 상품 데이터 필수 필드:
  - `id`: 문자열, 비어있지 않음
  - `name`: 문자열, 비어있지 않음
  - `price`: 숫자, NaN 아님, 0 이상
  - `category`: 문자열, 비어있지 않음
- 유효하지 않은 데이터 필터링 및 로그 기록

### 4. Client Component 응답 검증

- API 응답 데이터 타입 검증
- 페이지네이션 데이터 검증
- 유효하지 않은 데이터 필터링

### 5. 유틸리티 함수 파라미터 검증

- `productName`: 문자열, 비어있지 않음
- `category`: 문자열 또는 undefined, 비어있지 않음
- `userId`: 문자열, 비어있지 않음
- `fileName`: 문자열, 비어있지 않음, 보안 검증 (경로 탐색 공격 방지)
- `expiresIn`: 숫자, 1-3600 범위
- `filePath`: 문자열, 비어있지 않음, 보안 검증

### 6. 서버 컴포넌트 데이터 검증

- Supabase 쿼리 결과 검증 및 필터링
- 유효하지 않은 데이터 제외

### 7. API 응답 파싱 에러 처리

- JSON 파싱 실패 시 텍스트 응답 시도
- 응답 데이터 유효성 검증
- 상세한 에러 로깅

### 8. 에러 로깅 개선

- Supabase 에러 객체의 모든 속성 로깅 (`code`, `message`, `hint`, `details`)
- 디버깅에 필요한 타임스탬프 추가

---

## 🚀 향후 개선 사항

1. **Zod 스키마 도입 (선택사항)**

   - API 요청/응답 스키마 정의
   - 타입 안전성 및 검증 자동화
   - 코드 중복 감소

2. **중앙 집중식 검증 유틸리티**

   - 공통 검증 함수 모듈화
   - 재사용 가능한 검증 로직

3. **에러 핸들링 개선**

   - 사용자 친화적인 에러 메시지
   - 에러 코드 표준화

4. **로깅 시스템 강화**
   - 구조화된 로깅 (예: Pino, Winston)
   - 에러 추적 시스템 연동 (선택사항)

---

## 📚 참고 자료

- [TypeScript 타입 가드](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
- [Next.js API Routes 에러 처리](https://nextjs.org/docs/api-routes/response-helpers)
- [JSON Schema 검증](https://json-schema.org/)

---

**작성일**: 2025년 11월  
**해결일**: 2025년 11월  
**작성자**: AI Assistant  
**상태**: ✅ 해결 완료
