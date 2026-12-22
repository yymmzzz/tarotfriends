"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, message, postJson } from "@/lib/client";
import { CHAT_MAX, SPREADS } from "@/lib/spreads";
import type { ChatView, Message } from "@/lib/types";

export function ChatScreen({ id }: { id: string }) {
  const [view, setView] = useState<ChatView | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const url = `/api/readings/${id}/messages`;

  useEffect(() => { api<ChatView>(url).then(setView).catch((e) => setError(message(e))); }, [url]);
  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [view?.messages]);

  const send = async (content: string) => {
    if (!view || sending || !content.trim()) return;
    const before = view;
    const show = (answer: string) => setView({
      ...before, remaining: before.remaining - 1, suggestions: before.suggestions.filter((s) => s !== content),
      messages: [...before.messages, { role: "user", content }, { role: "assistant", content: answer }] as Message[],
    });
    setSending(true); setError(""); setText(""); show("");
    try {
      const res = await fetch(url, postJson({ content }));
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? "답을 받지 못했어요.");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let answer = "";
      for (;;) { const { done, value } = await reader.read(); if (done) break; answer += value; show(answer); }
    } catch (e) {
      setView(before); setText(content);
      setError(e instanceof TypeError || message(e) === "chat failed" ? "답이 중간에 끊겼어요. 다시 보내 주세요." : message(e));
    }
    setSending(false);
  };

  if (!view) return <div className="m-auto text-center">{error ? <><p>{error}</p><Link href="/" className="btn mt-6">처음으로</Link></> : <p>불러오는 중</p>}</div>;
  return (
    <>
      <header className="mb-5 flex items-start justify-between gap-4">
        <div><h1 className="text-2xl">이어서 보기 · {SPREADS[view.category].label}</h1><p className="text-sm text-sub">상대는 사람이 아니라 AI예요.</p></div>
        <Link href={`/r/${id}`} className="flex min-h-11 shrink-0 items-center underline">풀이 보기</Link>
      </header>
      <ul className="flex flex-1 flex-col gap-3" aria-live="polite" aria-busy={sending}>
        {view.messages.length === 0 && <li className="max-w-[88%] rounded-xl bg-soft px-4 py-3">뽑은 카드는 그대로 두고 이어서 볼게. 뭐가 더 궁금해?</li>}
        {view.messages.map((m, i) => (
          <li key={i} className={`max-w-[88%] rounded-xl px-4 py-3 leading-relaxed whitespace-pre-wrap ${m.role === "user" ? "self-end bg-plum text-white" : "bg-soft"}`}>{m.content || "카드를 다시 보는 중"}</li>
        ))}
      </ul>
      <div ref={bottom} className="sticky bottom-0 -mx-5 mt-4 border-t border-line bg-white px-5 py-4">
        {!sending && view.remaining > 0 && view.suggestions.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">{view.suggestions.map((s) => <button key={s} className="min-h-11 rounded-lg border border-plum px-3 py-2 text-left text-plum" onClick={() => send(s)}>{s}</button>)}</div>
        )}
        {error && <p className="mb-2 text-red-700" role="alert">{error}</p>}
        {view.remaining > 0 || sending ? (
          <form className="grid grid-cols-[1fr_auto] gap-2" onSubmit={(e) => { e.preventDefault(); send(text.trim()); }}>
            <input aria-label="질문" value={text} onChange={(e) => setText(e.target.value)} maxLength={CHAT_MAX} placeholder="더 물어보기" className="min-w-0 rounded-lg border border-line px-3 text-base" />
            <button className="btn" disabled={sending || !text.trim()}>보내기</button>
          </form>
        ) : <Link href="/tarot" className="btn">카드 새로 뽑기</Link>}
        <p className="mt-2 text-sm text-sub">{view.remaining > 0 ? <>{view.remaining}번 더 물어볼 수 있어. 다른 고민이면 <Link href="/tarot" className="underline">카드 새로 뽑기</Link>를 눌러 줘.</> : "이 풀이에서 물어볼 수 있는 횟수를 다 썼어."}</p>
      </div>
    </>
  );
}
