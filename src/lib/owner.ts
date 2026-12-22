import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

const NAME = "owner_key";
const hash = (key: string) => createHash("sha256").update(key).digest("hex");

/** 로그인 대신 쓰는 본인 확인 키. 원본은 브라우저 쿠키에만 있고 DB에는 해시만 둔다. */
export async function ownerHash(): Promise<string | null> {
  const key = (await cookies()).get(NAME)?.value;
  return key ? hash(key) : null;
}

export async function ensureOwnerHash(): Promise<string> {
  const jar = await cookies();
  const key = jar.get(NAME)?.value ?? randomBytes(32).toString("hex");
  jar.set(NAME, key, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return hash(key);
}
