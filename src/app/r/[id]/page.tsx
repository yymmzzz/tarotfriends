import type { Metadata } from "next";
import { ReadingScreen } from "@/components/ReadingScreen";

export const metadata: Metadata = { title: "타로 결과", robots: { index: false } }; // 검색에 걸리지 않게 한다.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ReadingScreen id={(await params).id} />;
}
