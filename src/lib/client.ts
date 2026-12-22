/** 화면에서 API를 부를 때 쓴다. 서버가 준 오류 문구를 그대로 보여 준다. */
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init).catch(() => { throw new Error("연결이 끊겼어요. 잠시 뒤 다시 시도해 주세요."); });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.");
  return res.status === 204 ? (undefined as T) : res.json();
}
export const postJson = (body: unknown): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});
export const message = (e: unknown) => (e instanceof Error ? e.message : "문제가 생겼어요.");
