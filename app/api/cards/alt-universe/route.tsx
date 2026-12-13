import { getAltUniverse } from "@/lib/alt-universe";
import { getLeagueMeta } from "@/lib/espn";
import { loadLogoData } from "@/lib/og-team-logo";
import { renderAltUniverse } from "@/lib/alt-universe-image";
import { seasonFooter } from "@/lib/portrait-graphics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Public (no login) graphic: /api/cards/alt-universe
export async function GET() {
  try {
    const [data, meta, logos] = await Promise.all([getAltUniverse(), getLeagueMeta(), loadLogoData()]);
    if (!data) return new Response("No completed weeks yet.", { status: 404 });
    return await renderAltUniverse({ data, logos, footer: seasonFooter(meta.name, meta.season) });
  } catch (err) {
    console.error("Alternate universe graphic failed", err);
    return new Response("Graphics generation failed: " + (err instanceof Error ? err.message : String(err)), { status: 500 });
  }
}
