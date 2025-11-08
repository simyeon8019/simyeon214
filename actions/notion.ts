"use server";

import {
  getNotionClient,
  getWaitingListDatabaseId,
  getWaitingListPropertyKeys,
} from "@/lib/notion";

// 노션 DB 스키마(속성명/타입) 사전 검증
async function ensureWaitingListSchema(
  notion: any,
  databaseId: string,
  expected: Record<string, string>
) {
  const db = await notion.databases.retrieve({ database_id: databaseId });
  const dbProps: Record<string, { type?: string }> =
    (db as any).properties || {};
  const invalid = Object.entries(expected).filter(([name, type]) => {
    const p = dbProps[name];
    return !p || p.type !== type;
  });
  if (invalid.length > 0) {
    const hint = invalid.map(([n, t]) => `${n}(${t})`).join(", ");
    throw new Error(
      `노션 DB 속성 확인 필요: ${hint}. .env의 NOTION_PROP_* 또는 노션 표시명을 점검하세요.`
    );
  }
}

export async function saveWaitingListToNotion(input: {
  name: string;
  email: string;
  message?: string; // 문의 내용
  phone?: string; // 전화번호
  budget?: string; // 견적
  company?: string; // 회사 이름
  position?: string; // 직급
}) {
  const notion = getNotionClient();
  const databaseId = getWaitingListDatabaseId();
  const {
    propNameTitle,
    propEmail,
    propMessage,
    propPhone,
    propBudget,
    propCompany,
    propPosition,
  } = getWaitingListPropertyKeys();

  const name = input.name?.trim();
  const email = input.email?.trim();
  if (!name || !email) {
    throw new Error("Name and email are required");
  }

  // 견적 숫자 파싱 (₩, 콤마 허용)
  let budgetNumber: number | undefined;
  if (input.budget != null && input.budget !== "") {
    const onlyDigits = String(input.budget).replace(/[^0-9.-]/g, "");
    const parsed = Number(onlyDigits);
    if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
      budgetNumber = parsed;
    }
  }

  // 스키마 사전 검증: 필수(name, email)만 검사하여 불필요한 차단 제거
  await ensureWaitingListSchema(notion, databaseId, {
    [propNameTitle]: "title",
    [propEmail]: "email",
  });

  // 실제 DB 속성 타입 조회 (선택 필드는 타입에 맞춰 유연하게 저장)
  const db = await notion.databases.retrieve({ database_id: databaseId });
  const dbProps: Record<string, { type?: string }> =
    (db as any).properties || {};

  await notion.pages.create({
    parent: { database_id: databaseId },
    properties: {
      [propNameTitle]: { title: [{ text: { content: name } }] },
      [propEmail]: { email: email },
      // 아래 속성들은 노션 DB에 동일한 한글 속성명으로 생성되어 있어야 합니다.
      ...(input.message && dbProps[propMessage]?.type === "rich_text"
        ? {
            [propMessage]: {
              rich_text: [{ text: { content: input.message } }],
            },
          }
        : {}),
      ...(input.phone
        ? dbProps[propPhone]?.type === "phone_number"
          ? { [propPhone]: { phone_number: input.phone } }
          : dbProps[propPhone]?.type === "rich_text"
          ? { [propPhone]: { rich_text: [{ text: { content: input.phone } }] } }
          : {}
        : {}),
      // 견적: number 타입 우선, 없으면 rich_text로 저장 시도
      ...(budgetNumber != null
        ? dbProps[propBudget]?.type === "number"
          ? { [propBudget]: { number: budgetNumber } }
          : dbProps[propBudget]?.type === "rich_text"
          ? {
              [propBudget]: {
                rich_text: [{ text: { content: String(budgetNumber) } }],
              },
            }
          : {}
        : {}),
      ...(input.company && dbProps[propCompany]?.type === "rich_text"
        ? {
            [propCompany]: {
              rich_text: [{ text: { content: input.company } }],
            },
          }
        : {}),
      ...(input.position && dbProps[propPosition]?.type === "rich_text"
        ? {
            [propPosition]: {
              rich_text: [{ text: { content: input.position } }],
            },
          }
        : {}),
    },
  });

  return { ok: true };
}
