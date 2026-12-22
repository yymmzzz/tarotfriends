export const dynamic = "force-dynamic";
/** 서버가 살아 있는지 답한다. 나중에 ALB가 이 주소를 확인한다. */
export const GET = () => Response.json({ ok: true });
