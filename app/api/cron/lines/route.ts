import { NextResponse } from "next/server";
import { getLines } from "@/lib/lines";
import { syncLines } from "@/lib/lines-store";
import { runRaceSync } from "@/lib/race-sync";
import { getLeagueMeta } from "@/lib/espn";
import { ownershipStatus, saveSeasonOwnership } from "@/lib/ownership";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called once a day by Vercel Cron (see vercel.json): saves the day's line combinations and records any
// changes since last time. The pickup page does the same whenever it's opened, so this is the backstop.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "CRON_SECRET is not set in Vercel." }, { status: 500 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const lines = await getLines();
  if (!lines) return NextResponse.json({ ok: false, error: "Couldn't read any team's lines." }, { status: 502 });
  const changes = await syncLines(lines);
  // The same daily run refreshes every award race (Vercel Hobby only allows two cron jobs): limited steps, best effort.
  const races = await runRaceSync().catch((e) => ({ error: e instanceof Error ? e.message : String(e) }));
  // Weekly: re-read this season's rosters so the manager pages (players owned, franchise player, all-time team) keep up.
  const ownership = await (async () => {
    try {
      const season = (await getLeagueMeta()).season;
      const last = (await ownershipStatus()).find((x) => x.season === season);
      if (last && Date.now() - new Date(last.savedAt).getTime() < 6 * 24 * 3600 * 1000) return "fresh";
      return await saveSeasonOwnership(season);
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  })();
  return NextResponse.json({ ok: true, teams: lines.teamsOk.length, failed: lines.teamsFailed, changes, races, ownership });
}
