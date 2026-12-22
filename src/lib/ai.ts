// AI와 이야기하는 곳은 이 파일뿐이다. 다른 회사의 AI로 바꾸려면 여기만 고치면 된다.
import Anthropic from "@anthropic-ai/sdk";
import { CARDS } from "./cards";
import { chatSystem, parseResult, readingInput, READING_SCHEMA, READING_SYSTEM } from "./prompt";
import { careResult } from "./safety";
import type { Category, Draw, DrawnCard, Message, Result } from "./types";

const model = () => process.env.AI_MODEL || "claude-haiku-5-5";
const isMock = () => !process.env.ANTHROPIC_API_KEY;
const client = () => new Anthropic({ timeout: 90_000, maxRetries: 1 });

export async function askReading(category: Category, question: string, draw: Draw): Promise<Result> {
  if (isMock()) return mockReading(draw);
  const res = await client().messages.create({
    model: model(), max_tokens: 6000, system: READING_SYSTEM,
    messages: [{ role: "user", content: readingInput(category, question, draw) }],
    output_config: { format: { type: "json_schema", schema: READING_SCHEMA } },
  });
  if (res.stop_reason !== "end_turn") throw new Error(`AI가 답을 끝내지 못했습니다: ${res.stop_reason}`);
  const result = parseResult(res.content.map((b) => (b.type === "text" ? b.text : "")).join(""), draw);
  return result.safety ? careResult() : result;
}

/** 채팅 답을 글자가 나오는 대로 하나씩 내보낸다. */
export async function* askChat(category: Category, question: string, draw: Draw, result: Result, messages: Message[]) {
  if (isMock()) {
    const d = draw.cards[messages.length % draw.cards.length];
    const text = `[연습용 답] '${d.position}'에 ${nameOf(d)}이 나왔던 걸 떠올려 봐. ${meaningOf(d)} 쪽이야. AI 키를 넣으면 여기에 진짜 답이 나와.`;
    for (const word of text.split(/(?<= )/)) { await new Promise((r) => setTimeout(r, 25)); yield word; }
    return;
  }
  const stream = client().messages.stream({
    model: model(), max_tokens: 2000, system: chatSystem(category, question, draw, result), messages,
  });
  for await (const e of stream) if (e.type === "content_block_delta" && e.delta.type === "text_delta") yield e.delta.text;
  const { stop_reason } = await stream.finalMessage();
  if (stop_reason !== "end_turn") throw new Error(`AI가 답을 끝내지 못했습니다: ${stop_reason}`);
}

// --- 연습용 풀이: AI 키가 없을 때 화면을 확인하는 용도 ---
const nameOf = (d: DrawnCard) => `${CARDS[d.cardId].name} ${d.reversed ? "역방향" : "정방향"}`;
const meaningOf = (d: DrawnCard) => (d.reversed ? CARDS[d.cardId].reversed : CARDS[d.cardId].upright);

async function mockReading(draw: Draw): Promise<Result> {
  await new Promise((r) => setTimeout(r, 1500));
  const bad = draw.cards.filter((c) => c.reversed).length > draw.cards.length / 2;
  return {
    safety: false, mock: true,
    conclusion: bad ? "바로 밀어붙이기보다 막힌 곳부터 풀어야 해" : "움직이면 길이 열리는 흐름이야",
    cards: draw.cards.map((d) => ({ position: d.position, text: `${nameOf(d)}이 나왔어. 뜻은 '${meaningOf(d)}'이야.` })),
    actions: ["이번 주 안에 할 수 있는 일 하나를 정해서 날짜까지 적어 봐."],
    needs_advice: bad, advice: bad ? `${nameOf(draw.advice)}이 나왔어. '${meaningOf(draw.advice)}'에서 실마리를 찾아봐.` : "",
    next_questions: ["언제부터 움직이면 좋을까?", "가장 조심할 건 뭐야?"],
  };
}
