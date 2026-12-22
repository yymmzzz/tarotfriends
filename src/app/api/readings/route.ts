import { after } from "next/server";
import { validPicks } from "@/lib/draw";
import { ensureOwnerHash } from "@/lib/owner";
import { createReading, generateReading } from "@/lib/readings";
import { isCategory, QUESTION_MAX } from "@/lib/spreads";
import { useAiCall, useReading } from "@/lib/usage";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!isCategory(body?.category)) return fail("운을 하나 골라 주세요.", 400);
  if (!question || question.length > QUESTION_MAX) return fail(`고민을 1자 이상 ${QUESTION_MAX}자 이하로 적어 주세요.`, 400);
  if (!validPicks(body.category, body.picks)) return fail("카드를 다시 골라 주세요.", 400);

  const owner = await ensureOwnerHash();
  if (!(await useReading(owner))) return fail("오늘 볼 수 있는 횟수를 다 썼어요. 내일 다시 와 주세요.", 429);
  if (!(await useAiCall())) return fail("오늘은 이용자가 많아 마감했어요. 내일 다시 와 주세요.", 429);

  const id = await createReading(body.category, question, body.picks, owner);
  after(() => generateReading(id)); // 답을 먼저 보내고, 풀이는 뒤에서 쓴다.
  return Response.json({ id }, { status: 202 });
}
