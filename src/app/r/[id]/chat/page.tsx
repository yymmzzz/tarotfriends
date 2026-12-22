import type { Metadata } from "next";
import { ChatScreen } from "@/components/ChatScreen";

export const metadata: Metadata = { title: "이어서 보기", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ChatScreen id={(await params).id} />;
}
