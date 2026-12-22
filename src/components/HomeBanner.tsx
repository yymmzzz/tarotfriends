"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** 메인 화면을 뺀 모든 화면의 왼쪽 위에 붙는 '메인으로' 링크 */
export function HomeBanner() {
  if (usePathname() === "/") return null;
  return (
    <nav className="-mt-3 mb-5">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 font-title text-plum hover:bg-soft">
        <span aria-hidden>←</span> 메인으로
      </Link>
    </nav>
  );
}
