import { getLeagueMeta } from "@/lib/espn";
import { getGotAway } from "@/lib/got-away";
import { checkHeadshots } from "@/lib/headshots";
import { loadLogoData } from "@/lib/og-team-logo";
import { renderGotAway } from "@/lib/got-away-image";
import { seasonFooter } from "@/lib/portrait-graphics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Public (no login) graphic: /api/cards/got-away
export async function GET() {
  try {
    const meta = await getLeagueMeta();
    const data = await getGotAway(meta.season);
    if (!data || data.list.length === 0) return new Response("No dropped players have been picked up and started yet.", { status: 404 });
    const rows = data.list.slice(0, 5);
    const [headshots, logos] = await Promise.all([checkHeadshots(rows.map((r) => r.playerId)), loadLogoData()]);
    return await renderGotAway({ rows, headshots, logos, footer: seasonFooter(meta.name, meta.season) });
  } catch (err) {
    console.error("Got away graphic failed", err);
    return new Response("Graphics generation failed: " + (err instanceof Error ? err.message : String(err)), { status: 500 });
  }
}
