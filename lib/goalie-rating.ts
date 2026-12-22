// A goalie is rated on points per TEAM game: points per start (quality) x share of his team's starts (security).
// One function, used both to rate each goalie and to draw the goalie tier lines, so a goalie's tier follows his rank:
// the Core line is the rating of the league's ~9th starting goalie, so the 4th best can't land in Depth.
// Pure: no I/O. The caller supplies the NHL start data when it has it; when it doesn't, team games come from ESPN.

import { NHL_ABBREV } from "@/lib/best-available";
import type { PoolPlayer } from "@/lib/radar";

export const K_GOALIE = 25; // goalie games are noisy, so last season counts for more
export const K_SHARE = 25; // team games of last season's start share blended into this season's
export const SHARE_CAP = 0.82; // even a workhorse sits some back-to-backs
const PRIOR_SEASON_GAMES = 82;

export type GoalieWin = { gp: number; avg: number } | null;
export interface GoalieUse {
  starts: number;
  teamGames: number;
  starts10: number;
  games10: number;
}

// Games each NHL team has played this season, read off ESPN: the most games any of its skaters has played. Keyed by the
// abbreviation the rest of the hub uses (DAL, TB, ...). Used when the NHL start log can't be loaded.
export function teamGamesByAbbrev(pools: { F: PoolPlayer[]; D: PoolPlayer[] }): Map<string, number> {
  const out = new Map<string, number>();
  for (const p of [...pools.F, ...pools.D]) {
    const abbr = NHL_ABBREV[p.proTeamId];
    if (abbr && p.gp > (out.get(abbr) ?? 0)) out.set(abbr, p.gp);
  }
  return out;
}

export interface RateInput {
  w: GoalieWin; // this season: games and points per game
  priorAvg: number | null; // last season (20+ games)
  priorGp: number | null; // last season's games, for a start share when the NHL log has none
  projBase: number | null;
  u: GoalieUse | null; // NHL start log, this season
  pu: GoalieUse | null; // ... and last
  teamGames: number | null; // his team's games from ESPN, used when there is no NHL log
  injured: boolean;
  leagueMaxGp: number; // last resort for team games
}
export interface Rated {
  perStart: number;
  share: number;
  perTeamGame: number;
  teamGames: number;
}

export function rateGoalie(a: RateInput): Rated | null {
  const { w, priorAvg, u, pu } = a;
  let perStart: number | null = null;
  if (w && w.gp > 0 && priorAvg !== null) perStart = (w.gp * w.avg + K_GOALIE * priorAvg) / (w.gp + K_GOALIE);
  else if (w && w.gp >= 3) perStart = w.avg;
  else if (priorAvg !== null) perStart = priorAvg;
  else if (a.projBase !== null) perStart = a.projBase;
  if (perStart === null) return null;
  const priorShare = pu && pu.teamGames > 0 ? pu.starts / pu.teamGames : a.priorGp !== null ? Math.min(1, a.priorGp / PRIOR_SEASON_GAMES) : 0.5;
  const tg = u && u.teamGames > 0 ? u.teamGames : a.teamGames ?? a.leagueMaxGp;
  let share: number;
  if (u && u.teamGames > 0) {
    const base = (u.starts + K_SHARE * priorShare) / (u.teamGames + K_SHARE);
    share = a.injured || u.games10 === 0 ? base : 0.5 * base + 0.5 * ((u.starts10 + 5 * base) / (u.games10 + 5));
  } else if (w && tg > 0) share = (w.gp + K_SHARE * priorShare) / (tg + K_SHARE);
  else share = priorShare;
  share = Math.max(0, Math.min(SHARE_CAP, share));
  return { perStart, share, perTeamGame: perStart * share, teamGames: tg };
}
