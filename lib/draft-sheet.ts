// 2027 draft cheat sheet: every player on one board, best first by Value (rating minus the starter line), cut into
// draft rounds for this league's size, beside where the league actually drafted him in past seasons. A player drafted
// much later than his Value rank last time is a likely bargain; much earlier, a likely reach. Server only.

import { sql } from "./db";
import { ensureDraftSchema } from "./draft";
import { getTierDirectory, type DirPlayer } from "./team-makeup";
import { getStandings } from "./espn";
import { norm } from "./lines";
import type { Cut } from "./position-moves";

export interface SheetPlayer extends DirPlayer {
  rank: number; // overall by Value
  round: number; // round he would go in by Value
  value: number;
  history: { season: number; pick: number }[]; // this league's past (non-keeper) draft slots, newest first
  adp: number | null; // average of those slots
  edge: number | null; // adp - rank: positive = historically taken later than his Value (a bargain)
}

export interface DraftSheet {
  teams: number;
  players: SheetPlayer[];
  seasonsUsed: number[];
}

export async function getDraftSheet(): Promise<DraftSheet | null> {
  const [dir, standings] = await Promise.all([getTierDirectory(), getStandings()]);
  if (!dir) return null;
  const teams = Math.max(2, standings.teams.length);
  await ensureDraftSchema();
  const rows = (await sql`SELECT season, source, overall_pick, player_name, is_keeper FROM draft_picks ORDER BY season DESC, overall_pick;`).rows;
  const srcRank: Record<string, number> = { espn: 0, history: 1, fantrax: 2 };
  const bestSrc = new Map<number, string>();
  for (const r of rows) {
    const s = Number(r.season), src = String(r.source);
    if (!bestSrc.has(s) || (srcRank[src] ?? 9) < (srcRank[bestSrc.get(s)!] ?? 9)) bestSrc.set(s, src);
  }
  const hist = new Map<string, { season: number; pick: number }[]>();
  for (const r of rows) {
    if (String(r.source) !== bestSrc.get(Number(r.season)) || r.is_keeper) continue;
    const k = norm(String(r.player_name));
    const g = hist.get(k) ?? [];
    g.push({ season: Number(r.season), pick: Number(r.overall_pick) });
    hist.set(k, g);
  }
  const cuts = dir.tiers.cutoffs as unknown as Record<"F" | "D" | "G", Cut>;
  const valued = dir.players
    .filter((p) => p.est !== null && p.injury !== "OUT_FOR_SEASON")
    .map((p) => ({ p, value: (p.est as number) - cuts[p.group].depth }))
    .sort((a, b) => b.value - a.value);
  const players: SheetPlayer[] = valued.map(({ p, value }, i) => {
    const h = (hist.get(norm(p.name)) ?? []).sort((a, b) => b.season - a.season).slice(0, 3);
    const adp = h.length ? h.reduce((x, y) => x + y.pick, 0) / h.length : null;
    return { ...p, rank: i + 1, round: Math.floor(i / teams) + 1, value, history: h, adp, edge: adp === null ? null : adp - (i + 1) };
  });
  return { teams, players, seasonsUsed: [...bestSrc.keys()].sort((a, b) => b - a) };
}
