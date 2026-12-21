import { getLeagueMeta } from "@/lib/espn";
import { getRecordWatch } from "@/lib/records-data";
import { renderRecordWatch } from "@/lib/record-watch-image";
import { seasonFooter } from "@/lib/portrait-graphics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Public (no login) graphic: /api/cards/record-watch?n=4&from=2021
export async function GET(req: Request) {
  try {
    const n = Math.max(2, Math.min(4, Number(new URL(req.url).searchParams.get("n")) || 4));
    const from = Number(new URL(req.url).searchParams.get("from")) || null;
    const meta = await getLeagueMeta();
    const data = await getRecordWatch(meta.season, from);
    if (!data) return new Response("No completed weeks yet.", { status: 404 });
    return await renderRecordWatch({ data, footer: seasonFooter(meta.name, meta.season), n });
  } catch (err) {
    console.error("Record watch graphic failed", err);
    return new Response("Graphics generation failed: " + (err instanceof Error ? err.message : String(err)), { status: 500 });
  }
}
