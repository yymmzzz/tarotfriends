import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { askReading } from "./ai";
import { fromJson, pool } from "./db";
import { drawCards } from "./draw";
import { careResult, isDanger } from "./safety";
import type { Category, Draw, ReadingView, Result, Status } from "./types";

type Row = { id: string; category: Category; question: string; draw: Draw; status: Status; result: Result | null; ownerHash: string };
export const isId = (id: string) => /^[0-9a-f-]{36}$/.test(id);

export async function createReading(category: Category, question: string, picks: number[], owner: string): Promise<string> {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO readings (id, category, question, cards, owner_key_hash, expires_at)
     VALUES (?, ?, ?, ?, ?, NOW() + INTERVAL 7 DAY)`,
    [id, category, question, JSON.stringify(drawCards(category, picks)), owner]);
  return id;
}

export async function findReading(id: string): Promise<Row | null> {
  if (!isId(id)) return null;
  // 서버가 중간에 꺼져 3분 넘게 멈춘 풀이는 실패로 보고 다시 시도하게 한다.
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, category, question, cards, result, owner_key_hash,
            IF(status = 'pending' AND started_at < NOW() - INTERVAL 3 MINUTE, 'failed', status) AS status
     FROM readings WHERE id = ? AND expires_at > NOW()`, [id]);
  const r = rows[0];
  return r ? {
    id: r.id, category: r.category, question: r.question, draw: fromJson<Draw>(r.cards), status: r.status,
    result: r.result ? fromJson<Result>(r.result) : null, ownerHash: r.owner_key_hash,
  } : null;
}

/** 풀이를 써서 저장한다. 6단계에서는 이 함수를 SQS 워커가 부르게 된다. */
export async function generateReading(id: string): Promise<void> {
  const r = await findReading(id);
  if (!r || r.status !== "pending") return;
  try {
    const result = isDanger(r.question) ? careResult() : await askReading(r.category, r.question, r.draw);
    await pool.query("UPDATE readings SET status = 'done', result = ? WHERE id = ? AND status = 'pending'", [JSON.stringify(result), id]);
  } catch (e) {
    console.error("풀이 실패", id, e instanceof Error ? e.message : e); // 고민 내용은 로그에 남기지 않는다.
    await pool.query("UPDATE readings SET status = 'failed' WHERE id = ? AND status = 'pending'", [id]);
  }
}

/** 실패한 풀이만 다시 대기 상태로 돌린다. 같은 카드로 다시 읽는다. */
export async function restartReading(id: string, owner: string): Promise<boolean> {
  const [r] = await pool.query<ResultSetHeader>(
    `UPDATE readings SET status = 'pending', started_at = NOW() WHERE id = ? AND owner_key_hash = ?
     AND (status = 'failed' OR (status = 'pending' AND started_at < NOW() - INTERVAL 3 MINUTE))`, [id, owner]);
  return r.affectedRows === 1;
}

export async function deleteReading(id: string, owner: string): Promise<boolean> {
  const [r] = await pool.query<ResultSetHeader>("DELETE FROM readings WHERE id = ? AND owner_key_hash = ?", [id, owner]);
  return r.affectedRows === 1;
}

export function toView(r: Row, owner: string | null): ReadingView {
  const isOwner = r.ownerHash === owner;
  return {
    id: r.id, category: r.category, status: r.status, isOwner, question: isOwner ? r.question : null,
    cards: r.draw.cards, advice: r.result?.needs_advice ? r.draw.advice : null, result: r.result,
  };
}
