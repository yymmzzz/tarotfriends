import { askChat } from "@/lib/ai";
import { addAnswer, addQuestion, listMessages, remaining, removeQuestion } from "@/lib/chat";
import { ownerHash } from "@/lib/owner";
import { findReading } from "@/lib/readings";
import { CARE_MESSAGE, isDanger } from "@/lib/safety";
import { CHAT_MAX } from "@/lib/spreads";
import type { ChatView } from "@/lib/types";
import { useAiCall } from "@/lib/usage";

type Ctx = { params: Promise<{ id: string }> };
const fail = (error: string, status: number) => Response.json({ error }, { status });

/** 본인의 끝난 풀이일 때만 채팅을 연다. */
async function open(params: Ctx["params"]) {
  const r = await findReading((await params).id);
  const owner = await ownerHash();
  return r && r.ownerHash === owner && r.status === "done" && r.result && !r.result.safety ? { ...r, result: r.result } : null;
}

export async function GET(_: Request, { params }: Ctx) {
  const r = await open(params);
  if (!r) return fail("이 대화는 풀이를 본 브라우저에서만 열 수 있어요.", 404);
  const messages = await listMessages(r.id);
  const asked = new Set(messages.map((m) => m.content));
  const view: ChatView = {
    category: r.category, messages, remaining: remaining(messages),
    suggestions: r.result.next_questions.filter((q) => !asked.has(q)),
  };
  return Response.json(view);
}

export async function POST(req: Request, { params }: Ctx) {
  const r = await open(params);
  if (!r) return fail("이 대화는 풀이를 본 브라우저에서만 열 수 있어요.", 404);
  const body = await req.json().catch(() => null);
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  if (!content || content.length > CHAT_MAX) return fail(`질문을 1자 이상 ${CHAT_MAX}자 이하로 적어 주세요.`, 400);

  const danger = isDanger(content);
  if (!danger && !(await useAiCall())) return fail("오늘은 이용자가 많아 마감했어요. 내일 다시 와 주세요.", 429);
  const questionId = await addQuestion(r.id, content);
  if (questionId === null) {
    // 횟수를 다 썼어도 위험 신호에는 도움받을 곳을 꼭 보여 준다.
    return danger ? new Response(CARE_MESSAGE) : fail("이 풀이에서 물어볼 수 있는 횟수를 다 썼어요.", 429);
  }

  // 요금을 아끼려고 최근 대화만 보낸다. AI에 보내는 첫 말은 사용자의 말이어야 한다.
  const recent = (await listMessages(r.id, questionId)).slice(-9);
  while (recent[0]?.role !== "user") recent.shift();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let answer = "", open = true;
      const send = (t: string) => { try { if (open) controller.enqueue(encoder.encode(t)); } catch { open = false; } }; // 사용자가 창을 닫아도 답은 끝까지 저장
      try {
        if (danger) send((answer = CARE_MESSAGE));
        else for await (const t of askChat(r.category, r.question, r.draw, r.result, recent)) { answer += t; send(t); }
        if (!answer.trim()) throw new Error("빈 답");
        await addAnswer(r.id, answer);
        if (open) try { controller.close(); } catch {}
      } catch (e) {
        console.error("채팅 실패", r.id, e instanceof Error ? e.message : e);
        await removeQuestion(questionId).catch(() => {});
        try { controller.error(new Error("chat failed")); } catch {}
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
