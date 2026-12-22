"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CardBack } from "@/components/CardFace";
import { api, message, postJson } from "@/lib/client";
import { CATEGORIES, QUESTION_MAX, SHOWN_CARDS, SPREADS } from "@/lib/spreads";
import type { Category } from "@/lib/types";

export default function TarotPage() {
  const router = useRouter();
  const [category, setCategory] = useState<Category | null>(null);
  const [question, setQuestion] = useState("");
  const [step, setStep] = useState<"write" | "pick">("write");
  const [picks, setPicks] = useState<number[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  if (step === "write" || !category) {
    return (
      <form className="flex flex-1 flex-col gap-6" onSubmit={(e) => { e.preventDefault(); setPicks([]); setError(""); setStep("pick"); scrollTo(0, 0); }}>
        <h1 className="text-3xl">무슨 고민이 있으세요?</h1>
        <fieldset>
          <legend className="mb-2 font-medium">어떤 운을 볼까요?</legend>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((c) => (
              <label key={c} className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg border border-line has-checked:border-plum has-checked:bg-plum has-checked:font-bold has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-sun">
                <input type="radio" name="category" className="sr-only" checked={category === c} onChange={() => setCategory(c)} />
                {SPREADS[c].label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="question" className="mb-2 block font-medium">고민</label>
          <textarea id="question" rows={6} maxLength={QUESTION_MAX} value={question} onChange={(e) => setQuestion(e.target.value)}
            placeholder="자유롭게 적어주세요" className="w-full rounded-lg border border-line p-3 text-base" />
          <p className="mt-1 flex justify-between gap-4 text-sm text-sub">
            <span>이름, 연락처, 회사명은 적지 마세요. 고민은 풀이를 위해 AI에 전달되고 7일 뒤 지워져요.</span>
            <span className="shrink-0">{question.length}/{QUESTION_MAX}</span>
          </p>
        </div>
        <button className="btn mt-auto" disabled={!category || !question.trim()}>카드 고르러 가기</button>
      </form>
    );
  }

  const need = SPREADS[category].positions.length;
  const left = need - picks.length;
  const toggle = (n: number) => setPicks((p) => (p.includes(n) ? p.filter((x) => x !== n) : p.length < need ? [...p, n] : p));
  const submit = async () => {
    setSending(true); setError("");
    try {
      const { id } = await api<{ id: string }>("/api/readings", postJson({ category, question, picks }));
      router.push(`/r/${id}`);
    } catch (e) { setError(message(e)); setSending(false); }
  };

  return (
    <>
      <h1 className="text-3xl">카드 {need}장을 골라 줘</h1>
      <p className="mt-2 text-sub">{SPREADS[category].label}은 {need}장으로 봐. 마음이 가는 카드를 {SHOWN_CARDS}장 중에서 골라 줘.</p>
      <div className="my-8 flex flex-wrap justify-center gap-x-3 gap-y-5">
        {Array.from({ length: SHOWN_CARDS }, (_, n) => {
          const order = picks.indexOf(n);
          return (
            <button key={n} type="button" onClick={() => toggle(n)} aria-pressed={order >= 0} aria-label={`${n + 1}번째 카드${order >= 0 ? `, ${order + 1}번째로 고름` : ""}`}
              className={`relative w-[30%] overflow-hidden rounded-xl shadow-md transition-transform ${order >= 0 ? "-translate-y-2 ring-4 ring-sun" : "hover:-translate-y-1"}`}>
              <CardBack />
              {order >= 0 && <span className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-1/2 items-center justify-center rounded-full bg-sun text-xl font-bold text-ink">{order + 1}</span>}
            </button>
          );
        })}
      </div>
      <div className="sticky bottom-0 -mx-5 mt-auto border-t border-line bg-white px-5 py-4">
        <p className="mb-2 text-center" aria-live="polite">{error ? <span className="font-medium text-red-700">{error}</span> : left ? `${left}장 더 골라 줘.` : "다 골랐어."}</p>
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <button type="button" className="btn-line" disabled={sending} onClick={() => setStep("write")}>고민 고치기</button>
          <button type="button" className="btn" disabled={left > 0 || sending} onClick={submit}>{sending ? "섞는 중" : "풀이 보기"}</button>
        </div>
      </div>
    </>
  );
}
