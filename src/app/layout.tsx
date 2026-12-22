import type { Metadata } from "next";
import { HomeBanner } from "@/components/HomeBanner";
import "./globals.css";

export const metadata: Metadata = { title: "타로 보기", description: "고민을 적고 카드를 뽑아 앞으로의 흐름을 보는 타로" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@700&family=Noto+Sans+KR:wght@400;500;700&display=swap" />
      </head>
      <body><main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 py-8"><HomeBanner />{children}</main></body>
    </html>
  );
}
