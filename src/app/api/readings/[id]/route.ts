import { ownerHash } from "@/lib/owner";
import { deleteReading, findReading, toView } from "@/lib/readings";

type Ctx = { params: Promise<{ id: string }> };
const notFound = () => Response.json({ error: "풀이를 찾을 수 없어요. 7일이 지나면 지워져요." }, { status: 404 });

export async function GET(_: Request, { params }: Ctx) {
  const r = await findReading((await params).id);
  return r ? Response.json(toView(r, await ownerHash())) : notFound();
}

export async function DELETE(_: Request, { params }: Ctx) {
  const owner = await ownerHash();
  return owner && (await deleteReading((await params).id, owner)) ? new Response(null, { status: 204 }) : notFound();
}
