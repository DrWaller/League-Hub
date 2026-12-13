import { getLeagueMeta } from "@/lib/espn";
import { getOddsHistory } from "@/lib/playoff-odds";
import { renderPlayoffOdds } from "@/lib/playoff-odds-image";
import { seasonFooter } from "@/lib/portrait-graphics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Public (no login) graphic: /api/cards/playoff-odds
export async function GET() {
  try {
    const [data, meta] = await Promise.all([getOddsHistory(), getLeagueMeta()]);
    if (!data) return new Response("No completed weeks yet.", { status: 404 });
    return await renderPlayoffOdds({ data, footer: seasonFooter(meta.name, meta.season) });
  } catch (err) {
    console.error("Playoff odds graphic failed", err);
    return new Response("Graphics generation failed: " + (err instanceof Error ? err.message : String(err)), { status: 500 });
  }
}
