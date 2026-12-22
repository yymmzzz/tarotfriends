import type { RowDataPacket } from "mysql2";
import { pool } from "./db";

async function bump(key: string, limit: number): Promise<boolean> {
  await pool.query(
    "INSERT INTO daily_usage (day, usage_key, count) VALUES (CURDATE(), ?, 1) ON DUPLICATE KEY UPDATE count = count + 1", [key]);
  const [rows] = await pool.query<RowDataPacket[]>("SELECT count FROM daily_usage WHERE day = CURDATE() AND usage_key = ?", [key]);
  return rows[0].count <= limit;
}

/** 한 사람이 하루에 볼 수 있는 풀이 수 */
export const useReading = (owner: string) => bump(owner, Number(process.env.DAILY_READINGS_PER_USER || 5));
/** 서비스 전체가 하루에 AI를 부를 수 있는 횟수. 쿠키를 지우고 반복해도 요금은 여기서 막힌다. */
export const useAiCall = () => bump("total", Number(process.env.DAILY_AI_CALLS_TOTAL || 200));
