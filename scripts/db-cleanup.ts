// 보관 기간이 지난 풀이와 대화를 지운다. 나중에 서버에서 하루 한 번 실행한다.
import { pool } from "../src/lib/db";

const [r] = await pool.query("DELETE FROM readings WHERE expires_at <= NOW()");
await pool.query("DELETE FROM daily_usage WHERE day < CURDATE() - INTERVAL 7 DAY");
console.log(`만료된 풀이 ${(r as { affectedRows: number }).affectedRows}건을 지웠습니다.`);
await pool.end();
