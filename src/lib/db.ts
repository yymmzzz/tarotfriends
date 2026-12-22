import mysql from "mysql2/promise";

// 개발 중에는 코드가 다시 불려도 연결을 새로 만들지 않도록 보관한다.
const g = globalThis as unknown as { tarotPool?: mysql.Pool };

export const pool = (g.tarotPool ??= mysql.createPool({
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
  connectionLimit: 10, charset: "utf8mb4",
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
}));

/** JSON 칸은 DB 종류에 따라 문자열로 올 수도 있어 한 번 맞춰 준다. */
export const fromJson = <T,>(v: unknown): T => (typeof v === "string" ? JSON.parse(v) : v) as T;
