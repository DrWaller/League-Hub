import { TIERS, type Tier } from "@/lib/tier-style";
import type { DirPlayer } from "@/lib/team-makeup";

// Each skater's rank at his exact position on last season's average vs this season's average alone, among every
// skater at that position (rostered and available). This season needs 10+ games; last season's average already needs
// 20+. Either side can be missing (rookie, short season), so both are nullable. Goalies aren't included.
export interface PosMove {
  now: number | null;
  last: number | null;
  nowCount: number;
  lastCount: number;
}

const MIN_SEASON_GP = 10;

// 1 + how many are strictly higher, so ties share a rank.
function rankIn(sortedDesc: number[], v: number) {
  const i = sortedDesc.findIndex((x) => x <= v);
  return i < 0 ? sortedDesc.length : i + 1;
}

export function positionMoves(players: DirPlayer[]): Map<number, PosMove> {
  const skaters = players.filter((p) => !p.goalie);
  const nowBy = new Map<string, number[]>();
  const lastBy = new Map<string, number[]>();
  for (const p of skaters) {
    if (p.avg !== null && p.gp >= MIN_SEASON_GP) nowBy.set(p.pos, [...(nowBy.get(p.pos) ?? []), p.avg]);
    if (p.priorAvg !== null) lastBy.set(p.pos, [...(lastBy.get(p.pos) ?? []), p.priorAvg]);
  }
  for (const l of [...nowBy.values(), ...lastBy.values()]) l.sort((a, b) => b - a);
  const out = new Map<number, PosMove>();
  for (const p of skaters) {
    const nl = nowBy.get(p.pos) ?? [];
    const ll = lastBy.get(p.pos) ?? [];
    out.set(p.id, {
      now: p.avg !== null && p.gp >= MIN_SEASON_GP ? rankIn(nl, p.avg) : null,
      last: p.priorAvg !== null ? rankIn(ll, p.priorAvg) : null,
      nowCount: nl.length,
      lastCount: ll.length,
    });
  }
  return out;
}

// Tier for an average against the league cutoffs (same mapping as the Tier Lists page), and a 0-5 level for it
// (Replacement 0, Bench 1, Depth 2, Core 3, Elite 4, Superstar 5).
export type Cut = { franchise: number; superstar: number; elite: number; depth: number; bench?: number };
export const tierByCut = (v: number, c: Cut): Tier =>
  v >= c.franchise ? "Superstar" : v >= c.superstar ? "Elite" : v >= c.elite ? "Core" : v >= c.depth ? "Depth" : c.bench != null && v >= c.bench ? "Bench" : "Replacement";
export const tierLevel = (t: Tier) => TIERS.length - 1 - TIERS.indexOf(t);

// ---------------------------------------------------------------- risers & fallers
// Impact weighs a move by where it happens. Ranks are compared on a log scale (halving your rank counts the same
// anywhere, and #2 to #1 counts less than #30 to #15), any rank below RANK_CAP counts as RANK_CAP, and every tier
// gained or lost adds or subtracts TIER_W, so crossing the starter or rosterable line counts for more than rank alone.
export const RANK_CAP = 60;
export const TIER_W = 0.5;
export const impactOf = (last: number, now: number, tierMove: number) => Math.log((Math.min(last, RANK_CAP) + 1) / (Math.min(now, RANK_CAP) + 1)) + TIER_W * tierMove;

export interface Move {
  p: DirPlayer;
  last: number;
  now: number;
  change: number; // positive = climbed the position ranks
  impact: number; // positive = climbed (see impactOf)
  lastTier: Tier;
  nowTier: Tier;
  lastCount: number;
  nowCount: number;
}

// Every skater with a full last season (20+ gp) and 10+ games this season, ranked at his exact position on last
// season's average vs this season's average alone (rostered and available together). Goalies are left out.
export function computeMoves(players: DirPlayer[], cuts: Record<"F" | "D" | "G", Cut>): Move[] {
  const skaters = players.filter((p) => !p.goalie);
  const pm = positionMoves(skaters);
  const out: Move[] = [];
  for (const p of skaters) {
    const m = pm.get(p.id);
    if (!m || m.last === null || m.now === null || p.priorAvg === null || p.avg === null) continue;
    const lastTier = tierByCut(p.priorAvg, cuts[p.group]);
    const nowTier = tierByCut(p.avg, cuts[p.group]);
    out.push({ p, last: m.last, now: m.now, change: m.last - m.now, impact: impactOf(m.last, m.now, tierLevel(nowTier) - tierLevel(lastTier)), lastTier, nowTier, lastCount: m.lastCount, nowCount: m.nowCount });
  }
  return out;
}

// The same filters and ordering the Risers & Fallers tab uses. depth 0 = everyone; impact mode drops moves that
// score zero.
export function pickMoves(moves: Move[], o: { dir: "up" | "down"; pos?: string; avail?: "all" | "rostered" | "available"; depth?: number; sort?: "impact" | "spots" }): Move[] {
  const { dir, pos = "ALL", avail = "all", depth = 60, sort = "impact" } = o;
  const rows = moves.filter(
    (m) =>
      (pos === "ALL" || m.p.pos === pos) &&
      (avail === "all" || (avail === "rostered" ? m.p.owner !== null : m.p.owner === null)) &&
      (depth === 0 || Math.min(m.last, m.now) <= depth) &&
      (sort === "impact" ? (dir === "up" ? m.impact > 0 : m.impact < 0) : dir === "up" ? m.change > 0 : m.change < 0),
  );
  const key = (m: Move) => (sort === "impact" ? m.impact : m.change);
  return rows.sort((a, b) => (dir === "up" ? key(b) - key(a) : key(a) - key(b)) || a.now - b.now);
}
