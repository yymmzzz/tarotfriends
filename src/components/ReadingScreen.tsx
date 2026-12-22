"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CARDS } from "@/lib/cards";
import { api, message } from "@/lib/client";
import { SPREADS } from "@/lib/spreads";
import type { DrawnCard, ReadingView } from "@/lib/types";
import { CardFace } from "./CardFace";

export function ReadingScreen({ id }: { id: string }) {
  const router = useRouter();
  const [view, setView] = useState<ReadingView | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const load = useCallback(() => api<ReadingView>(`/api/readings/${id}`).then((v) => { setView(v); setError(""); }).catch((e) => setError(message(e))), [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { // 풀이가 끝날 때까지 2초마다 확인한다.
    if (view?.status !== "pending") return;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [view?.status, load]);

  const retry = async () => {
    setBusy(true);
    try { await api(`/api/readings/${id}/retry`, { method: "POST" }); await load(); setNote(""); } catch (e) { setNote(message(e)); }
    setBusy(false);
  };
  const remove = async () => {
    setBusy(true);
    try { await api(`/api/readings/${id}`, { method: "DELETE" }); router.replace("/"); } catch (e) { setNote(message(e)); setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(location.href); setNote("링크를 복사했어. 고민과 채팅은 보이지 않지만, 풀이 글에 고민이 드러날 수 있어."); }
    catch { setNote("복사하지 못했어. 주소창의 주소를 복사해 줘."); }
  };

  if (!view) return <div className="m-auto text-center">{error ? <><p>{error}</p><Link href="/" className="btn mt-6">처음으로</Link></> : <p>불러오는 중</p>}</div>;

  if (view.status === "pending") return (
    <div className="m-auto text-center" aria-live="polite">
      <div className="mx-auto mb-8 h-28 w-28 animate-[spin_4s_linear_infinite] rounded-full" style={{ background: "linear-gradient(90deg,#f5c52b 50%,#6a1b3f 50%)" }} />
      <h1 className="text-3xl">카드를 읽고 있어</h1>
      <p className="mt-3 text-sub">이 화면을 닫아도 다시 들어오면 볼 수 있어.</p>
      {error && <p className="mt-3 text-red-700">{error}</p>}
    </div>
  );

  const r = view.result;
  if (view.status === "failed" || !r) return (
    <div className="m-auto w-full text-center">
      <h1 className="text-3xl">풀이를 끝내지 못했어</h1>
      <p className="mt-3 mb-6 text-sub">뽑은 카드는 그대로 있어. 다시 시도하면 같은 카드로 읽어 줄게.</p>
      {view.isOwner && <button className="btn" disabled={busy} onClick={retry}>다시 시도</button>}
      <p className="mt-3 text-red-700" role="status">{note}</p>
    </div>
  );

  if (r.safety) return (
    <div className="m-auto">
      <h1 className="text-3xl">지금은 네 안전이 먼저야</h1>
      <p className="my-5 text-lg leading-relaxed">{r.conclusion}</p>
      <div className="grid gap-2">
        <a className="btn" href="tel:109">자살예방 상담전화 109</a>
        <a className="btn-line" href="tel:119">긴급 구조 119</a>
        <a className="btn-line" href="tel:112">경찰 112</a>
      </div>
    </div>
  );

  const Item = ({ card, text }: { card: DrawnCard; text: string }) => (
    <li className="grid grid-cols-[84px_1fr] gap-4 border-t border-line py-5">
      <CardFace cardId={card.cardId} reversed={card.reversed} sizes="84px" />
      <div><h3 className="font-bold text-plum">{card.position} <span className="font-normal text-sub">· {CARDS[card.cardId].name} {card.reversed ? "역방향" : "정방향"}</span></h3><p className="mt-1 leading-relaxed">{text}</p></div>
    </li>
  );
  return (
    <>
      {r.mock && <p className="mb-5 rounded-lg bg-sun px-4 py-3 text-ink">연습용 풀이입니다. <code>.env</code>에 AI 키를 넣으면 진짜 풀이가 나옵니다.</p>}
      <p className="text-sub">{SPREADS[view.category].label} · {view.cards.length}장</p>
      <h1 className="mt-1 text-3xl">{r.conclusion}</h1>
      {view.question && <p className="mt-4 rounded-lg bg-soft px-4 py-3 whitespace-pre-wrap">{view.question}</p>}
      <ul className="mt-6">
        {view.cards.map((c, i) => <Item key={c.position} card={c} text={r.cards[i].text} />)}
        {view.advice && <Item card={view.advice} text={r.advice} />}
      </ul>
      <section className="mb-8 rounded-xl bg-soft p-5">
        <h2 className="mb-2 text-xl">이렇게 해 봐</h2>
        <ul className="list-disc space-y-1 pl-5">{r.actions.map((a) => <li key={a}>{a}</li>)}</ul>
      </section>
      <div className="mt-auto grid gap-2">
        {view.isOwner ? <Link href={`/r/${id}/chat`} className="btn">이어서 보기</Link> : <Link href="/tarot" className="btn">나도 타로 보기</Link>}
        <div className={view.isOwner ? "grid grid-cols-2 gap-2" : ""}>
          <button className="btn-line" onClick={copy}>링크 복사</button>
          {view.isOwner && <button className="btn-line" onClick={() => setAsking(true)}>삭제</button>}
        </div>
        {asking && (
          <div className="rounded-lg border border-plum p-4">
            <p className="mb-3">풀이와 대화를 모두 지울까? 되돌릴 수 없어.</p>
            <div className="grid grid-cols-2 gap-2"><button className="btn-line" onClick={() => setAsking(false)}>그대로 두기</button><button className="btn" disabled={busy} onClick={remove}>지우기</button></div>
          </div>
        )}
        <p className="text-center text-sm text-sub" role="status">{note || "AI가 쓴 재미용 풀이예요. 7일 뒤 자동으로 지워져요."}</p>
      </div>
    </>
  );
}
