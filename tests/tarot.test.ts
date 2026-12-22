import assert from "node:assert/strict";
import { test } from "node:test";
import { CARDS } from "../src/lib/cards";
import { drawCards, shuffle, validPicks } from "../src/lib/draw";
import { parseResult } from "../src/lib/prompt";
import { isDanger } from "../src/lib/safety";
import { CATEGORIES, SHOWN_CARDS, SPREADS } from "../src/lib/spreads";

test("카드는 78장이고 번호와 이름이 겹치지 않는다", () => {
  assert.equal(CARDS.length, 78);
  assert.equal(new Set(CARDS.map((c) => c.name)).size, 78);
  CARDS.forEach((c, i) => assert.equal(c.id, i));
});

test("모든 스프레드는 화면의 카드 수보다 적고 자리 이름이 겹치지 않는다", () => {
  for (const c of CATEGORIES) {
    const p = SPREADS[c].positions;
    assert.ok(p.length >= 1 && p.length < SHOWN_CARDS); // 조언 카드가 남아야 한다
    assert.equal(new Set(p).size, p.length);
  }
});

test("1,000번 뽑아도 한 번에 같은 카드가 나오지 않는다 (조언 카드 포함)", () => {
  for (let n = 0; n < 1000; n++) for (const c of CATEGORIES) {
    const picks = shuffle(SHOWN_CARDS).slice(0, SPREADS[c].positions.length);
    const d = drawCards(c, picks);
    const ids = [...d.cards, d.advice].map((x) => x.cardId);
    assert.equal(new Set(ids).size, ids.length);
  }
});

test("같은 자리를 골라도 카드가 한쪽으로 쏠리지 않는다", () => {
  const count = Array(78).fill(0);
  for (let n = 0; n < 78_000; n++) count[shuffle()[0]]++;
  assert.ok(count.every((c) => c > 800 && c < 1200), "한 장당 1,000번 안팎이어야 한다");
});

test("잘못 고른 카드는 거절한다", () => {
  assert.ok(validPicks("job", [4, 0, 2]));
  for (const bad of [[0, 1], [0, 0, 1], [0, 1, 5], [0, 1, 77], [0, 1, 1.5], [0, 1, 2, 3], "012", null]) assert.ok(!validPicks("job", bad));
});

test("위험 신호를 알아본다", () => {
  assert.ok(isDanger("요즘 너무 죽고 싶어"));
  assert.ok(!isDanger("올해 안에 이직할 수 있을까?"));
});

test("형식이 틀린 AI 답은 받지 않는다", () => {
  const draw = drawCards("job", [0, 1, 2]);
  const ok = { safety: false, conclusion: "돼", cards: draw.cards.map((c) => ({ position: c.position, text: "좋아" })), actions: ["해 봐"], needs_advice: false, advice: "", next_questions: ["언제?"] };
  assert.equal(parseResult(JSON.stringify(ok), draw).conclusion, "돼");
  assert.throws(() => parseResult(JSON.stringify({ ...ok, cards: [] }), draw));
  assert.throws(() => parseResult("그냥 글", draw));
});
