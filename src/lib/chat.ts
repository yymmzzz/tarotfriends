import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { pool } from "./db";
import { CHAT_LIMIT } from "./spreads";
import type { Message } from "./types";

/** upTo를 주면 그 메시지까지만 가져온다. 여러 창에서 동시에 물어도 대화가 섞이지 않는다. */
export async function listMessages(readingId: string, upTo = Number.MAX_SAFE_INTEGER): Promise<Message[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT role, content FROM messages WHERE reading_id = ? AND id <= ? ORDER BY id", [readingId, upTo]);
  return rows.map((r) => ({ role: r.role, content: r.content }));
}
export const remaining = (messages: Message[]) => Math.max(0, CHAT_LIMIT - messages.filter((m) => m.role === "user").length);

/** 질문을 저장한다. 동시에 여러 번 보내도 횟수를 넘지 않게 풀이 행을 잠그고 센다. */
export async function addQuestion(readingId: string, content: string): Promise<number | null> {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    await db.query("SELECT id FROM readings WHERE id = ? FOR UPDATE", [readingId]);
    const [rows] = await db.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS n FROM messages WHERE reading_id = ? AND role = 'user'", [readingId]);
    if (rows[0].n >= CHAT_LIMIT) { await db.rollback(); return null; }
    const [r] = await db.query<ResultSetHeader>(
      "INSERT INTO messages (reading_id, role, content) VALUES (?, 'user', ?)", [readingId, content]);
    await db.commit();
    return r.insertId;
  } catch (e) { await db.rollback(); throw e; } finally { db.release(); }
}
export const addAnswer = (readingId: string, content: string) =>
  pool.query("INSERT INTO messages (reading_id, role, content) VALUES (?, 'assistant', ?)", [readingId, content]);
/** 답을 받지 못한 질문은 지워서 횟수가 줄지 않게 한다. */
export const removeQuestion = (id: number) => pool.query("DELETE FROM messages WHERE id = ?", [id]);
