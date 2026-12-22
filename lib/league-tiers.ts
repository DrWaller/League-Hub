// Server-side only. The league's player tiers: Replacement, Bench, Depth, Core, Elite and Superstar, by average
// fantasy points per game, with separate cutoffs for forwards, defence and goalies.
//
// The cutoffs come from the league's own starter line, so they follow the scoring. Each tier is a share of the
// league's starters at that position (teams x starting slots): Depth = the last starter, Core = the top 45% of
// starters, Superstar = the top 12%, Franchise = the top 5%. (Checked against 2024 and 2026 in this league: it
// lands within a few hundredths of the hand-made cutoffs for forwards and defence, and fixes the goalie ones.)
//
// They are deliberately NOT live: the cutoffs are rounded to 0.05 and frozen at set checkpoints.
//   under 20 games: last season's final results
//   20, 40 and 60 games: this season so far, frozen at the first look after each checkpoint
// so a tier only moves because a player does, not because the line did.

import { sql } from "@/lib/db";
import { getLeagueMeta, getPlayerPool, getRosters } from "@/lib/espn";
import { fetchLineupSlots, SLOT } from "@/lib/vor";
import type { Group, PoolPlayer } from "@/lib/radar";
import { getGoalieUsage } from "@/lib/goalie-starts";
import { rateGoalie, teamGamesByAbbrev } from "@/lib/goalie-rating";
import { NHL_ABBREV } from "@/lib/best-available";

import { TIERS, type Tier } from "@/lib/tier-style";
export { TIERS, TIER_STYLE } from "@/lib/tier-style";
export type { Tier };
// bench = the line for Bench (rostered-level, below the starter line). Optional: cutoffs frozen before Bench existed get it filled in once.
export type Cutoffs = { depth: number; elite: number; superstar: number; franchise: number; bench?: number };

export interface LeagueTiers {
  v?: number; // cutoff version: 2 = goalies on points per team game
  season: number;
  basis: "last season" | "this season";
  benchV?: number; // 2 = the Bench line comes from the free-agent pool (see freeAgentBench)
  checkpoint: number; // 0 = last season's final, 1-3 = this season at 20 / 40 / 60 games
  gamesPlayed: number;
  cutoffs: Record<Group, Cutoffs>;
  starters: Record<Group, number>; // starters in the league at each position group
}

// Share of the league's starters each tier covers (cumulative: Core includes Elite and Superstar). Cutoff keys keep their old names: franchise = Superstar, superstar = Elite, elite = Core.
// Bench reaches down to 1.5x the starters, about where managers stop rostering a player.
const SHARE = { franchise: 0.05, superstar: 0.12, elite: 0.45, depth: 1, bench: 1.5 };
const floor05 = (n: number) => Math.floor(n / 0.05 + 1e-9) * 0.05;
const round2 = (n: number) => Math.round(n * 100) / 100;
const GROUPS: Group[] = ["F", "D", "G"];
const CUTOFF_VERSION = 3; // 3 = goalie lines drawn from the same rating the goalies are rated on (see lib/goalie-rating.ts)

export function tierOf(avg: number | null, c: Cutoffs): Tier | null {
  if (avg === null || !Number.isFinite(avg)) return null;
  return avg >= c.franchise ? "Superstar" : avg >= c.superstar ? "Elite" : avg >= c.elite ? "Core" : avg >= c.depth ? "Depth" : c.bench != null && avg >= c.bench ? "Bench" : "Replacement";
}
export const tierRank = (t: Tier | null) => (t === null ? -1 : TIERS.length - 1 - TIERS.indexOf(t)); // Replacement 0, Bench 1 ... Superstar 5

export async function loadPools(season: number, current: boolean): Promise<Record<Group, PoolPlayer[]>> {
  const [F, D, G] = await Promise.all(GROUPS.map((g) => getPlayerPool(g, current ? undefined : season)));
  return { F, D, G };
}

// Goalies are measured on points per TEAM game (points per start x share of starts), so volume counts.
function cutoffsFrom(pools: Record<Group, PoolPlayer[]>, starters: Record<Group, number>, minGp: number, goalieValue: (p: PoolPlayer) => number | null): Record<Group, Cutoffs> {
  const out = {} as Record<Group, Cutoffs>;
  for (const g of GROUPS) {
    const avgs = pools[g]
      .filter((p) => p.gp >= minGp)
      .map((p) => (g === "G" ? goalieValue(p) : p.appliedTotal / p.gp))
      .filter((v): v is number => v !== null && Number.isFinite(v))
      .sort((a, b) => b - a);
    const n = Math.max(1, starters[g]);
    const at = (rank: number) => avgs[Math.min(avgs.length, Math.max(1, rank)) - 1] ?? 0;
    const depth = floor05(at(Math.round(n * SHARE.depth)));
    let elite = floor05(at(Math.round(n * SHARE.elite)));
    let superstar = floor05(at(Math.max(2, Math.round(n * SHARE.superstar))));
    let franchise = floor05(at(Math.max(1, Math.round(n * SHARE.franchise))));
    // Keep the ladder strictly rising, in 0.05 steps.
    if (elite <= depth) elite = depth + 0.05;
    if (superstar <= elite) superstar = elite + 0.05;
    if (franchise <= superstar) franchise = superstar + 0.05;
    let bench = floor05(at(Math.round(n * SHARE.bench)));
    if (bench >= depth) bench = Math.max(0, depth - 0.05);
    out[g] = { depth: round2(depth), elite: round2(elite), superstar: round2(superstar), franchise: round2(franchise), bench: round2(bench) };
  }
  return out;
}

// Bench / Replacement line. Replacement means "about what you can pick up for free", so the line is the typical decent
// free agent: the MEDIAN of the top FA_SAMPLE free agents at the position (rated the same way as the other cutoffs). The
// median, not the best one, because the best free agent or two are often players who should be rostered; a rostered player
// can still be rated below the line. It always sits under the Depth line. Returns null when there are too few free agents
// to read a level from (the 1.5x-starters line from cutoffsFrom is then kept).
const FA_SAMPLE = 10;
function freeAgentBench(pools: Record<Group, PoolPlayer[]>, rostered: Set<number>, minGp: number, goalieValue: (p: PoolPlayer) => number | null, cutoffs: Record<Group, Cutoffs>): Partial<Record<Group, number>> {
  const out: Partial<Record<Group, number>> = {};
  for (const g of GROUPS) {
    const fa = pools[g]
      .filter((p) => p.gp >= minGp && !rostered.has(p.id))
      .map((p) => (g === "G" ? goalieValue(p) : p.appliedTotal / p.gp))
      .filter((v): v is number => v !== null && Number.isFinite(v))
      .sort((a, b) => b - a)
      .slice(0, FA_SAMPLE);
    if (fa.length < 5) continue;
    const mid = fa.length % 2 ? fa[(fa.length - 1) / 2] : (fa[fa.length / 2 - 1] + fa[fa.length / 2]) / 2;
    out[g] = round2(Math.max(0, Math.min(floor05(mid), cutoffs[g].depth - 0.05)));
  }
  return out;
}
// Goalie lines for a season in progress. A goalie is rated on points per team game with last season blended in and his start
// share steadied (rateGoalie), so the lines must come from those same ratings: lines drawn from raw season totals sit above
// every blended rating and push even the league's 4th best goalie down into Depth. The lines are then ranks again: the Core
// line is the rating of the ~9th starting goalie. Team games come from the NHL start log, or from ESPN when it can't load.
async function goalieCutoffsThisSeason(season: number, cur: Record<Group, PoolPlayer[]>, gamesPlayed: number, starters: Record<Group, number>, minGp: number): Promise<Cutoffs> {
  const [usage, prevUsage, prevG, ids] = await Promise.all([
    getGoalieUsage(season).catch(() => null),
    getGoalieUsage(season - 1).catch(() => null),
    getPlayerPool("G", season - 1).catch(() => [] as PoolPlayer[]),
    rosteredIds(season),
  ]);
  const prev = new Map(prevG.map((p) => [p.id, p]));
  const tg = teamGamesByAbbrev(cur);
  const value = (p: PoolPlayer): number | null => {
    const abbr = NHL_ABBREV[p.proTeamId] ?? "";
    const pr = prev.get(p.id);
    const r = rateGoalie({
      w: p.gp > 0 ? { gp: p.gp, avg: p.appliedTotal / p.gp } : null,
      priorAvg: pr && pr.gp >= 20 ? pr.appliedTotal / pr.gp : null,
      priorGp: pr ? pr.gp : null,
      projBase: null,
      u: usage?.lookup(p.name, abbr) ?? null,
      pu: prevUsage?.lookup(p.name, abbr) ?? null,
      teamGames: tg.get(abbr) ?? null,
      injured: false,
      leagueMaxGp: gamesPlayed,
    });
    return r ? r.perTeamGame : null;
  };
  const only = { F: [], D: [], G: cur.G } as Record<Group, PoolPlayer[]>;
  const g = cutoffsFrom(only, starters, minGp, value).G;
  const fa = ids ? freeAgentBench(only, ids, minGp, value, { F: g, D: g, G: g }) : {};
  return fa.G != null ? { ...g, bench: fa.G } : g;
}

async function rosteredIds(season: number): Promise<Set<number> | null> {
  const r = await getRosters(season).catch(() => null);
  if (!r || !r.live || r.rosters.length === 0) return null;
  return new Set(r.rosters.flatMap((t) => t.players.map((p) => p.id)));
}

async function ensureTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS tier_cutoffs (
      season INTEGER NOT NULL,
      checkpoint INTEGER NOT NULL,
      payload TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT now(),
      PRIMARY KEY (season, checkpoint)
    );
  `;
}

export async function getLeagueTiers(): Promise<LeagueTiers | null> {
  const meta = await getLeagueMeta();
  const season = meta.season;
  const slots = await fetchLineupSlots(season);
  if (!slots || !meta.size) return null;
  const perTeam: Record<Group, number> = {
    F: (slots[SLOT.C] ?? 0) + (slots[SLOT.LW] ?? 0) + (slots[SLOT.RW] ?? 0) + (slots[SLOT.F] ?? 0),
    D: slots[SLOT.D] ?? 0,
    G: slots[SLOT.G] ?? 0,
  };
  const starters: Record<Group, number> = { F: perTeam.F * meta.size, D: perTeam.D * meta.size, G: perTeam.G * meta.size };

  // How far into the season: the most games any player has played.
  const cur = await loadPools(season, true);
  const gamesPlayed = Math.max(0, ...GROUPS.flatMap((g) => cur[g].map((p) => p.gp)));
  const checkpoint = gamesPlayed >= 60 ? 3 : gamesPlayed >= 40 ? 2 : gamesPlayed >= 20 ? 1 : 0;

  // Frozen for the checkpoint once saved.
  try {
    await ensureTable();
    const r = await sql`SELECT payload FROM tier_cutoffs WHERE season = ${season} AND checkpoint = ${checkpoint};`;
    if (r.rows.length) {
      const saved = JSON.parse(r.rows[0].payload as string) as LeagueTiers;
      if (saved.v === 2) {
        // Saved before the goalie lines were drawn from the goalie ratings: keep the frozen skater lines, redo only the goalies.
        if (saved.basis === "this season") {
          const minGp = Math.min(20, Math.max(5, Math.floor(gamesPlayed * 0.5)));
          try {
            saved.cutoffs.G = await goalieCutoffsThisSeason(season, cur, gamesPlayed, starters, minGp);
          } catch (err) {
            console.error("goalie cutoffs migration failed", err);
          }
        }
        saved.v = CUTOFF_VERSION;
        try {
          await sql`UPDATE tier_cutoffs SET payload = ${JSON.stringify(saved)} WHERE season = ${season} AND checkpoint = ${checkpoint};`;
        } catch (err) {
          console.error("tier_cutoffs goalie save failed", err);
        }
        return { ...saved, gamesPlayed };
      }
      if (saved.v === CUTOFF_VERSION) {
        // Saved before the free-agent Bench line: keep every frozen cutoff and replace only the Bench line, then save it.
        if (saved.benchV !== 2) {
          if (saved.basis === "this season") {
            const [ids, usage] = await Promise.all([rosteredIds(season), getGoalieUsage(season).catch(() => null)]);
            const minGp = Math.min(20, Math.max(5, Math.floor(gamesPlayed * 0.5)));
            const fa = ids ? freeAgentBench(cur, ids, minGp, (p) => p.appliedTotal / (usage?.teamGames(p.name) ?? 82), saved.cutoffs) : {};
            for (const g of GROUPS) if (fa[g] != null) saved.cutoffs[g] = { ...saved.cutoffs[g], bench: fa[g] };
          }
          saved.benchV = 2;
          try {
            await sql`UPDATE tier_cutoffs SET payload = ${JSON.stringify(saved)} WHERE season = ${season} AND checkpoint = ${checkpoint};`;
          } catch (err) {
            console.error("tier_cutoffs bench save failed", err);
          }
        }
        return { ...saved, gamesPlayed };
      }
    }
  } catch (err) {
    console.error("tier_cutoffs read failed (is Postgres connected?)", err);
  }

  let cutoffs: Record<Group, Cutoffs>;
  if (checkpoint === 0) {
    const usage = await getGoalieUsage(season - 1).catch(() => null);
    cutoffs = cutoffsFrom(await loadPools(season - 1, false), starters, 20, (p) => p.appliedTotal / (usage?.teamGames(p.name) ?? 82));
  } else {
    const usage = await getGoalieUsage(season).catch(() => null);
    const minGp = Math.min(20, Math.max(5, Math.floor(gamesPlayed * 0.5)));
    cutoffs = cutoffsFrom(cur, starters, minGp, (p) => p.appliedTotal / (usage?.teamGames(p.name) ?? 82));
    const ids = await rosteredIds(season);
    const fa = ids ? freeAgentBench(cur, ids, minGp, (p) => p.appliedTotal / (usage?.teamGames(p.name) ?? 82), cutoffs) : {};
    for (const g of GROUPS) if (fa[g] != null) cutoffs[g] = { ...cutoffs[g], bench: fa[g] };
    cutoffs.G = await goalieCutoffsThisSeason(season, cur, gamesPlayed, starters, minGp);
  }
  const result: LeagueTiers = { v: CUTOFF_VERSION, benchV: 2, season, basis: checkpoint === 0 ? "last season" : "this season", checkpoint, gamesPlayed, cutoffs, starters };
  try {
    const payload = JSON.stringify(result);
    await sql`INSERT INTO tier_cutoffs (season, checkpoint, payload) VALUES (${season}, ${checkpoint}, ${payload}) ON CONFLICT (season, checkpoint) DO UPDATE SET payload = ${payload}, created_at = now();`;
  } catch (err) {
    console.error("tier_cutoffs write failed", err);
  }
  return result;
}
