import type { Result } from "./types";

// AI에 묻기 전에 먼저 거르는 안전장치. 놓치는 표현은 프롬프트의 safety 규칙이 한 번 더 본다.
const DANGER = /죽고\s*싶|죽어\s*버리|자살|자해|목숨을?\s*끊|살기\s*싫|살고\s*싶지\s*않|사라지고\s*싶|죽여\s*버리/;
export const isDanger = (text: string) => DANGER.test(text);

export const CARE_MESSAGE =
  "많이 힘들었겠다. 지금은 카드보다 네 안전이 먼저야. 혼자 있지 말고 믿을 만한 사람에게 지금 상황을 알려 줘. " +
  "자살예방 상담전화 109는 24시간 받을 수 있어. 지금 당장 위험하면 119나 112에 전화해 줘.";

export const careResult = (): Result => ({
  safety: true, conclusion: CARE_MESSAGE, cards: [], actions: [], needs_advice: false, advice: "", next_questions: [],
});
