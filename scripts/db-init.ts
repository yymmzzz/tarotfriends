// DB와 테이블을 만든다. 여러 번 실행해도 안전하다.
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";

const name = process.env.DB_NAME ?? "tarot";
if (!/^\w+$/.test(name)) throw new Error("DB_NAME에는 영문, 숫자, _만 쓸 수 있습니다.");
const db = await mysql.createConnection({
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD, multipleStatements: true,
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
}).catch((e) => {
  console.error(`MySQL에 연결하지 못했습니다 (${e.code}). MySQL이 켜져 있는지, .env의 DB 값이 맞는지 확인하세요.`);
  process.exit(1);
});
await db.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` DEFAULT CHARACTER SET utf8mb4`);
await db.query(`USE \`${name}\``);
await db.query(readFileSync("db/schema.sql", "utf8"));
await db.end();
console.log(`'${name}' DB와 테이블을 준비했습니다.`);
