import { randomInt } from "node:crypto";
import { DECK_SIZE, SHOWN_CARDS, SPREADS } from "./spreads";
import type { Category, Draw, DrawnCard } from "./types";

/** 78장을 고르게 섞는다 (피셔-예이츠 방식). */
export function shuffle(size = DECK_SIZE): number[] {
  const deck = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** 사용자가 화면의 카드 중 고른 자리가 장수에 맞고, 겹치지 않는지 확인한다. */
export function validPicks(category: Category, picks: unknown): picks is number[] {
  return Array.isArray(picks) && picks.length === SPREADS[category].positions.length &&
    new Set(picks).size === picks.length &&
    picks.every((p) => Number.isInteger(p) && p >= 0 && p < SHOWN_CARDS);
}

/** 먼저 섞고, 고른 자리에 놓인 카드를 꺼낸다. 조언 카드는 남은 카드의 맨 앞 장이다. */
export function drawCards(category: Category, picks: number[]): Draw {
  const deck = shuffle();
  const at = (place: number, position: string): DrawnCard => ({ position, cardId: deck[place], reversed: randomInt(2) === 1 });
  const rest = deck.findIndex((_, i) => !picks.includes(i));
  return { cards: SPREADS[category].positions.map((p, i) => at(picks[i], p)), advice: at(rest, "조언 카드") };
}
