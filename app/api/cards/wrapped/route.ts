import { NextRequest } from "next/server";
import { publicVersion } from "@/lib/public-cards";
import { getStandings } from "@/lib/espn";
import { loadLogoData } from "@/lib/og-team-logo";
import { SECTIONS, TEAMS } from "@/lib/wrapped";
import { renderWrappedSection, renderWrappedTeam } from "@/lib/wrapped-image";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Public graphics for the group chat: /api/cards/wrapped?card=league|awards|extras|<team slug>
async function handle(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const card = q.get("card") || "league";
  const section = SECTIONS.find((s) => s.key === card);
  if (section) return renderWrappedSection(section.title, section.items);
  const team = TEAMS.find((t) => t.slug === card);
  if (!team) return new Response("Unknown card", { status: 404 });
  let logo: string | undefined;
  try {
    const [{ teams }, logos] = await Promise.all([getStandings(), loadLogoData()]);
    const match = teams.find((t) => t.name.trim().toLowerCase() === team.name.toLowerCase());
    logo = match ? logos[match.id] : undefined;
  } catch {
    /* the card falls back to initials */
  }
  return renderWrappedTeam(team, logo);
}

export function GET(req: NextRequest) {
  return publicVersion(req, handle);
}
