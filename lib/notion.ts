import { Client } from "@notionhq/client";

export function getNotionClient() {
  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) {
    throw new Error("NOTION_API_KEY is not set");
  }
  return new Client({ auth: apiKey });
}

export function getWaitingListDatabaseId() {
  const dbId = process.env.NOTION_DATABASE_ID;
  if (!dbId) {
    throw new Error("NOTION_DATABASE_ID is not set");
  }
  return dbId;
}

// 노션 데이터베이스 속성명 매핑
// 환경변수로 재정의 가능하며, 미설정 시 기존 기본 한글 속성명을 사용합니다.
export function getWaitingListPropertyKeys() {
  const propNameTitle = process.env.NOTION_PROP_NAME || "name"; // name
  const propEmail = process.env.NOTION_PROP_EMAIL || "email"; // email
  const propMessage = process.env.NOTION_PROP_MESSAGE || "content"; // rich text
  const propPhone = process.env.NOTION_PROP_PHONE || "phone"; // phone number
  const propBudget = process.env.NOTION_PROP_BUDGET || "price"; // number
  const propCompany = process.env.NOTION_PROP_COMPANY || "company"; // rich text
  const propPosition = process.env.NOTION_PROP_POSITION || "part"; // rich text

  return {
    propNameTitle,
    propEmail,
    propMessage,
    propPhone,
    propBudget,
    propCompany,
    propPosition,
  };
}
