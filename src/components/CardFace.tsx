import Image from "next/image";
import { CARDS } from "@/lib/cards";

// 카드 그림은 public/cards 아래의 사진을 쓴다. 파일 이름은 tarot-card 폴더와 같다.
const MAJOR = ["fool", "magician", "high-priestess", "empress", "emperor", "hierophant", "lovers", "chariot", "strength", "hermit",
  "wheel-of-fortune", "justice", "hanged-man", "death", "temperance", "devil", "tower", "star", "moon", "sun", "judgement", "world"];
const RANK = ["ace", "02", "03", "04", "05", "06", "07", "08", "09", "10", "page", "knight", "queen", "king"];

/** 카드 번호(0~77)에 맞는 사진 주소 */
export function cardImage(cardId: number): string {
  const c = CARDS[cardId];
  if (c.suit === "major") return `/cards/major-arcana/${String(c.number).padStart(2, "0")}-${MAJOR[c.number]}.jpg`;
  return `/cards/minor-arcana/${c.suit}/${c.suit}-${RANK[c.number - 1]}.jpg`;
}

export function CardFace({ cardId, reversed = false, sizes = "120px" }: { cardId: number; reversed?: boolean; sizes?: string }) {
  const c = CARDS[cardId];
  return (
    // 사진마다 가로세로 비율이 조금씩 달라서(0.574~0.602) 칸 비율을 하나로 고정해 높이를 맞춘다.
    <Image src={cardImage(cardId)} alt={`${c.name} ${reversed ? "역방향" : "정방향"}`} width={1144} height={1952} sizes={sizes}
      className={`block aspect-[1144/1952] h-auto w-full rounded-md object-fill shadow-sm ${reversed ? "rotate-180" : ""}`} />
  );
}

/** 카드 고르는 화면의 뒷면 */
export function CardBack({ sizes = "160px" }: { sizes?: string }) {
  return <Image src="/cards/etc/card-back.jpg" alt="" width={341} height={480} sizes={sizes} className="block h-auto w-full" />;
}
