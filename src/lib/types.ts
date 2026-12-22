export type Category = "job" | "money" | "reunion" | "love";
export type Suit = "major" | "wands" | "cups" | "swords" | "pentacles";
export type Card = { id: number; name: string; suit: Suit; number: number; upright: string; reversed: string };
export type DrawnCard = { position: string; cardId: number; reversed: boolean };
export type Draw = { cards: DrawnCard[]; advice: DrawnCard };

export type Result = {
  safety: boolean;
  conclusion: string;
  cards: { position: string; text: string }[];
  actions: string[];
  needs_advice: boolean;
  advice: string;
  next_questions: string[];
  mock?: boolean; // 연습용 풀이면 true
};

export type Status = "pending" | "done" | "failed";
/** 화면에 보내는 풀이. 고민(question)은 본인에게만 보낸다. */
export type ReadingView = {
  id: string; category: Category; status: Status; isOwner: boolean;
  question: string | null; cards: DrawnCard[]; advice: DrawnCard | null; result: Result | null;
};
export type Message = { role: "user" | "assistant"; content: string };
export type ChatView = { category: Category; messages: Message[]; remaining: number; suggestions: string[] };
