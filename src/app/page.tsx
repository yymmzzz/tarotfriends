import Link from "next/link";
import { CardFace } from "@/components/CardFace";
import { shuffle } from "@/lib/draw";

// 들어올 때마다 카드를 새로 고르도록, 미리 만들어 두지 않고 요청마다 그린다.
export const dynamic = "force-dynamic";

export default function Home() {
  const [a, b, c] = shuffle(); // 78장 중 겹치지 않는 3장
  return (
    <>
      <div className="my-auto py-8">
        <div className="mb-10 grid grid-cols-3 gap-3" aria-hidden>
          <CardFace cardId={a} sizes="160px" /><CardFace cardId={b} sizes="160px" /><CardFace cardId={c} sizes="160px" />
        </div>
        <h1 className="text-4xl">앞으로 어떻게 될지<br />카드로 봐 줄게</h1>
        <p className="mt-4 text-lg text-sub">회원가입 없이 바로 볼 수 있어.</p>
      </div>
      <Link href="/tarot" className="btn">타로 보기</Link>
      <p className="mt-4 text-center text-sm text-sub">AI가 쓰는 재미용 풀이예요.</p>
    </>
  );
}
