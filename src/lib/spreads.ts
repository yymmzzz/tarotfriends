import type { Category } from "./types";

/** 운마다 펼치는 카드 자리. 화면에 놓인 SHOWN_CARDS장 중에서 자리 수만큼 고른다. */
export const SPREADS: Record<Category, { label: string; positions: string[] }> = {
  job: { label: "취업운", positions: ["다가올 기회", "걸림돌", "결과"] },
  money: { label: "금전운", positions: ["들어올 돈", "조심할 것", "3개월 뒤"] },
  reunion: { label: "재회운", positions: ["상대의 마음", "걸림돌", "관계의 방향"] },
  love: { label: "연애운", positions: ["지금의 흐름", "변수", "3개월 뒤"] },
};
export const CATEGORIES = Object.keys(SPREADS) as Category[];
export const isCategory = (v: unknown): v is Category => typeof v === "string" && Object.hasOwn(SPREADS, v);

export const DECK_SIZE = 78;
/** 카드 고르는 화면에 뒷면으로 놓는 카드 수 */
export const SHOWN_CARDS = 5;
export const QUESTION_MAX = 300;
export const CHAT_LIMIT = 10;
export const CHAT_MAX = 300;
