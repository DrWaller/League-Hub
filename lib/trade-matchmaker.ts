// Trade matchmaker: 1-for-1 swaps that make BOTH rosters better and are close to fair on value.
// A roster's worth is its lineup value, worked out the way Team Makeup rates teams: the best players at each position
// group fill the league's real lineup slots (plus Util), each counted as points per game over the starter line for
// his group, with a small credit for useful bench depth. A swap is suggested when both sides' lineup value goes up.
// "Fair" means the two players are worth about the same over the starter line.

import { getTeamMakeup, startingSlots, valueOver, BENCH_WEIGHT, type MakeupPlayer, type MakeupTeam } from "./team-makeup";
import { getLeagueMeta } from "./espn";
import type { LeagueTiers } from "./league-tiers";
import type { Group } from "./radar";

type Slots = Awaited<ReturnType<typeof startingSlots>>;

export function lineupValue(players: MakeupPlayer[], tiers: LeagueTiers, slots: Slots): number {
  let total = 0;
  const chosen = new Set<number>();
  const ranked = (g: Group) =>
    players
      .filter((p) => p.group === g)
      .map((p) => ({ p, v: valueOver(p, tiers.cutoffs[g].depth) }))
      .filter((x): x is { p: MakeupPlayer; v: number } => x.v !== null)
      .sort((a, b) => b.v - a.v);
  const take = (list: { p: MakeupPlayer; v: number }[], n: number) => {
    for (const x of list.slice(0, Math.max(0, n))) {
      total += x.v;
      chosen.add(x.p.id);
    }
  };
  take(ranked("F"), slots.F);
  take(ranked("D"), slots.D);
  take(ranked("G"), slots.G);
  take([...ranked("F"), ...ranked("D")].filter((x) => !chosen.has(x.p.id)).sort((a, b) => b.v - a.v), slots.util);
  players
    .filter((p) => !chosen.has(p.id))
    .map((p) => valueOver(p, tiers.cutoffs[p.group].bench ?? tiers.cutoffs[p.group].depth))
    .filter((v): v is number => v !== null && v > 0)
    .sort((a, b) => b - a)
    .slice(0, Math.max(0, slots.bench))
    .forEach((v) => (total += BENCH_WEIGHT * v));
  return total;
}

export interface TradeSide {
  teamId: number;
  team: string;
  gives: MakeupPlayer;
  gain: number; // lineup value gained, points per game
}
export interface TradeIdea {
  a: TradeSide;
  b: TradeSide;
  score: number; // the smaller of the two gains
  gap: number; // difference in the two players' value over the starter line
}

export interface Matchmaker {
  teams: { id: number; name: string; groups: Record<Group, number> | null }[];
  ideas: TradeIdea[]; // best first, at most a few per pair of teams
}

const MIN_GAIN = 0.05;

export async function getMatchmaker(): Promise<Matchmaker | null> {
  const makeup = await getTeamMakeup();
  if (!makeup) return null;
  const { tiers } = makeup;
  const slots = await startingSlots(makeup.teams, (await getLeagueMeta()).season);
  const eligible = (p: MakeupPlayer) => p.slot !== "IR" && p.est !== null;
  const mv = (p: MakeupPlayer) => valueOver(p, tiers.cutoffs[p.group].depth) ?? -9;
  const base = new Map<number, number>(makeup.teams.map((t) => [t.id, lineupValue(t.players, tiers, slots)] as [number, number]));
  const ideas: TradeIdea[] = [];
  const swap = (t: MakeupTeam, out: MakeupPlayer, inn: MakeupPlayer) => lineupValue([...t.players.filter((p) => p.id !== out.id), inn], tiers, slots);
  for (let i = 0; i < makeup.teams.length; i++) {
    for (let j = i + 1; j < makeup.teams.length; j++) {
      const A = makeup.teams[i], B = makeup.teams[j];
      const found: TradeIdea[] = [];
      for (const x of A.players.filter(eligible)) {
        for (const y of B.players.filter(eligible)) {
          if (mv(x) < -0.05 || mv(y) < -0.05) continue; // both players should be starter-level
          if (x.group === y.group && x.pos === y.pos && Math.abs(mv(x) - mv(y)) < 0.02) continue; // pointless like-for-like
          const gap = Math.abs(mv(x) - mv(y));
          if (gap > Math.max(0.3, 0.2 * Math.max(Math.abs(mv(x)), Math.abs(mv(y))))) continue; // not close to fair
          const ga = swap(A, x, y) - base.get(A.id)!;
          if (ga < MIN_GAIN) continue;
          const gb = swap(B, y, x) - base.get(B.id)!;
          if (gb < MIN_GAIN) continue;
          found.push({ a: { teamId: A.id, team: A.name, gives: x, gain: ga }, b: { teamId: B.id, team: B.name, gives: y, gain: gb }, score: Math.min(ga, gb), gap });
        }
      }
      found.sort((p, q) => q.score - p.score);
      ideas.push(...found.slice(0, 2));
    }
  }
  ideas.sort((p, q) => q.score - p.score);
  return { teams: makeup.teams.map((t) => ({ id: t.id, name: t.name, groups: t.rating?.groups ?? null })), ideas };
}
