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
