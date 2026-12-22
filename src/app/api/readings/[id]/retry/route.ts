import { after } from "next/server";
import { ownerHash } from "@/lib/owner";
import { generateReading, restartReading } from "@/lib/readings";
import { useAiCall } from "@/lib/usage";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const owner = await ownerHash();
  if (!owner) return Response.json({ error: "본인만 다시 시도할 수 있어요." }, { status: 403 });
  if (!(await useAiCall())) return Response.json({ error: "오늘은 이용자가 많아 마감했어요." }, { status: 429 });
  if (!(await restartReading(id, owner))) return Response.json({ error: "다시 시도할 수 없는 풀이예요." }, { status: 409 });
  after(() => generateReading(id));
  return Response.json({ id }, { status: 202 });
}
