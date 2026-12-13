import { getStandings, getMatchups } from "./espn";
import { regularSeasonFinals } from "./luck";
import type { Matchup } from "./types";

// Alternate-universe standings: every team's record on every OTHER team's schedule. Each week a team's score is
// compared with whoever the schedule owner faced that week (and if the schedule owner faced this very team, this
// team faces the schedule owner instead). The diagonal is the real record. Only completed regular-season weeks count.

export interface Rec {
  w: number;
  l: number;
  t: number;
}
export const winEq = (r: Rec) => r.w + 0.5 * r.t;
export const fmtWins = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
export const fmtRec = (r: Rec) => `${r.w}-${r.l}${r.t ? `-${r.t}` : ""}`;

export interface AltRow {
  id: number;
  name: string;
  actual: Rec;
  cells: Record<number, Rec>; // key = whose schedule
  avgWins: number; // mean win total across all schedules (own included)
  luck: number; // actual wins minus avgWins: positive = the real schedule treated him kindly
  best: { id: number; rec: Rec };
  worst: { id: number; rec: Rec };
  actualRank: number;
  fairRank: number; // rank by average wins across all schedules
}
export interface AltUniverse {
  weeks: number;
  games: number; // games per schedule
  rows: AltRow[]; // fair-rank order
  ease: { id: number; name: string; avgWins: number }[]; // each schedule: how many wins the OTHER teams average on it, easiest first
}

export function computeAlt(matchups: Matchup[], teams: { id: number; name: string }[]): AltUniverse | null {
  const finals = regularSeasonFinals(matchups);
  const weeks = Array.from(new Set(finals.map((m) => m.week))).sort((a, b) => a - b);
  if (weeks.length === 0) return null;
  const score = new Map<number, Map<number, number>>(); // week -> team -> score
  const opp = new Map<number, Map<number, number>>(); // week -> team -> opponent
  for (const m of finals) {
    if (!score.has(m.week)) {
      score.set(m.week, new Map());
      opp.set(m.week, new Map());
    }
    score.get(m.week)!.set(m.homeTeamId, m.homeScore);
    score.get(m.week)!.set(m.awayTeamId, m.awayScore);
    opp.get(m.week)!.set(m.homeTeamId, m.awayTeamId);
    opp.get(m.week)!.set(m.awayTeamId, m.homeTeamId);
  }
  const played = new Set<number>();
  for (const m of finals) {
    played.add(m.homeTeamId);
    played.add(m.awayTeamId);
  }
  const ts = teams.filter((t) => played.has(t.id));
  const cells = new Map<string, Rec>();
  const key = (t: number, x: number) => `${t}:${x}`;
  for (const t of ts) for (const x of ts) cells.set(key(t.id, x.id), { w: 0, l: 0, t: 0 });
  for (const wk of weeks) {
    const sc = score.get(wk)!;
    const op = opp.get(wk)!;
    for (const t of ts) {
      const mine = sc.get(t.id);
      if (mine === undefined) continue;
      for (const x of ts) {
        const faced = op.get(x.id);
        if (faced === undefined) continue;
        const o = faced === t.id ? x.id : faced;
        const theirs = sc.get(o);
        if (theirs === undefined || o === t.id) continue;
        const c = cells.get(key(t.id, x.id))!;
        if (mine > theirs) c.w++;
        else if (mine < theirs) c.l++;
        else c.t++;
      }
    }
  }
  const rows: AltRow[] = ts.map((t) => {
    const mine: Record<number, Rec> = {};
    for (const x of ts) mine[x.id] = cells.get(key(t.id, x.id))!;
    const list = ts.map((x) => ({ id: x.id, rec: mine[x.id] }));
    const best = list.reduce((a, b) => (winEq(b.rec) > winEq(a.rec) ? b : a));
    const worst = list.reduce((a, b) => (winEq(b.rec) < winEq(a.rec) ? b : a));
    const avgWins = list.reduce((s, c) => s + winEq(c.rec), 0) / list.length;
    const actual = mine[t.id];
    return { id: t.id, name: t.name, actual, cells: mine, avgWins, luck: winEq(actual) - avgWins, best, worst, actualRank: 0, fairRank: 0 };
  });
  [...rows].sort((a, b) => winEq(b.actual) - winEq(a.actual) || b.avgWins - a.avgWins).forEach((r, i, arr) => (r.actualRank = i > 0 && winEq(arr[i - 1].actual) === winEq(r.actual) ? arr[i - 1].actualRank : i + 1));
  const fair = [...rows].sort((a, b) => b.avgWins - a.avgWins || winEq(b.actual) - winEq(a.actual));
  fair.forEach((r, i) => (r.fairRank = i + 1));
  const ease = ts
    .map((x) => {
      const others = ts.filter((t) => t.id !== x.id);
      return { id: x.id, name: x.name, avgWins: others.reduce((s, t) => s + winEq(cells.get(key(t.id, x.id))!), 0) / Math.max(1, others.length) };
    })
    .sort((a, b) => b.avgWins - a.avgWins);
  const games = rows[0] ? rows[0].actual.w + rows[0].actual.l + rows[0].actual.t : 0;
  return { weeks: weeks.length, games, rows: fair, ease };
}

export async function getAltUniverse(): Promise<AltUniverse | null> {
  const [{ teams }, { matchups }] = await Promise.all([getStandings(), getMatchups()]);
  return computeAlt(matchups, teams.map((t) => ({ id: t.id, name: t.name })));
}

// Cell tint: green above .500 on that schedule, red below, stronger the further out (a ±35 point swing is the
// strongest shade). `pct` is win-equivalents over games.
export function heat(pct: number): string {
  const d = Math.max(-1, Math.min(1, (pct - 0.5) / 0.35));
  const a = 0.12 + 0.55 * Math.abs(d);
  return d >= 0 ? `rgba(31, 138, 76, ${a.toFixed(2)})` : `rgba(196, 30, 58, ${a.toFixed(2)})`;
}
