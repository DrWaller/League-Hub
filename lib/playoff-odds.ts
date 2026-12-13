// Playoff odds rollercoaster: for every week already played, "what were each team's chances of finishing in the
// playoff spots as of that week?" Re-simulates the rest of the regular season from only the scores known then.
// A team's weekly score ~ Normal(its average so far, pulled toward the league average early on, league spread).
// Seat order is wins (a tie counts half), then points for. Seeded, so the chart is stable between visits.

import { regularSeasonFinals } from "./luck";
import { getMatchups, getStandings } from "./espn";
import type { Matchup } from "./types";

export const PLAYOFF_SPOTS = 6;
const SIMS = 1500;
const SHRINK = 3; // weeks of league-average "prior"

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(r: () => number) {
  return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
}

export interface OddsTeam {
  id: number;
  name: string;
  odds: number[]; // index = weeks played (0 = before the season), 0..100
  now: number;
  change: number; // vs one week ago
  high: { week: number; pct: number };
  low: { week: number; pct: number };
  swing: number; // biggest one-week move
  swingWeek: number;
}
export interface OddsHistory {
  played: number;
  total: number;
  teams: OddsTeam[];
}

export function computeOddsHistory(matchups: Matchup[], teams: { id: number; name: string }[], spots = PLAYOFF_SPOTS): OddsHistory | null {
  const finals = regularSeasonFinals(matchups);
  if (finals.length === 0) return null;
  const sched = matchups.filter((m) => !m.isPlayoff && !m.isExcluded);
  const played = Math.max(...finals.map((m) => m.week));
  const total = Math.max(played, ...sched.map((m) => m.week));
  const ids = teams.map((t) => t.id);
  const n = ids.length;
  const idx = new Map(ids.map((id, i) => [id, i]));
  const spotsN = Math.min(spots, n);
  const r = rng(20270101);
  const series: number[][] = ids.map(() => []);

  for (let w = 0; w <= played; w++) {
    // Standings and scoring after week w.
    const wins = new Array(n).fill(0);
    const pf = new Array(n).fill(0);
    const gp = new Array(n).fill(0);
    const all: number[] = [];
    for (const m of finals) {
      if (m.week > w) continue;
      const h = idx.get(m.homeTeamId), a = idx.get(m.awayTeamId);
      if (h == null || a == null) continue;
      pf[h] += m.homeScore; pf[a] += m.awayScore; gp[h]++; gp[a]++;
      all.push(m.homeScore, m.awayScore);
      if (m.homeScore > m.awayScore) wins[h]++; else if (m.awayScore > m.homeScore) wins[a]++; else { wins[h] += 0.5; wins[a] += 0.5; }
    }
    const lgMean = all.length ? all.reduce((x, y) => x + y, 0) / all.length : 100;
    const lgSd = all.length > 3 ? Math.sqrt(all.reduce((x, y) => x + (y - lgMean) ** 2, 0) / all.length) : lgMean * 0.18;
    const mean = ids.map((_, i) => (pf[i] + SHRINK * lgMean) / (gp[i] + SHRINK));
    const rest = sched.filter((m) => m.week > w).map((m) => [idx.get(m.homeTeamId), idx.get(m.awayTeamId)] as const).filter((p): p is [number, number] => p[0] != null && p[1] != null);
    const made = new Array(n).fill(0);
    for (let s = 0; s < SIMS; s++) {
      const W = wins.slice();
      const P = pf.slice();
      for (const [h, a] of rest) {
        const hs = mean[h] + gauss(r) * lgSd;
        const as = mean[a] + gauss(r) * lgSd;
        P[h] += hs; P[a] += as;
        if (hs > as) W[h]++; else W[a]++;
      }
      const order = ids.map((_, i) => i).sort((x, y) => W[y] - W[x] || P[y] - P[x]);
      for (let k = 0; k < spotsN; k++) made[order[k]]++;
    }
    for (let i = 0; i < n; i++) series[i].push((made[i] / SIMS) * 100);
  }

  const out: OddsTeam[] = teams.map((t, i) => {
    const o = series[i];
    let hi = { week: 0, pct: -1 }, lo = { week: 0, pct: 101 }, swing = 0, swingWeek = 0;
    o.forEach((p, w) => {
      if (p > hi.pct) hi = { week: w, pct: p };
      if (p < lo.pct) lo = { week: w, pct: p };
      if (w > 0 && Math.abs(p - o[w - 1]) > Math.abs(swing)) { swing = p - o[w - 1]; swingWeek = w; }
    });
    return { id: t.id, name: t.name, odds: o, now: o[o.length - 1], change: o.length > 1 ? o[o.length - 1] - o[o.length - 2] : 0, high: hi, low: lo, swing, swingWeek };
  });
  return { played, total, teams: out.sort((a, b) => b.now - a.now) };
}

export async function getOddsHistory(): Promise<OddsHistory | null> {
  const [{ matchups }, { teams }] = await Promise.all([getMatchups(), getStandings()]);
  return computeOddsHistory(matchups, teams.map((t) => ({ id: t.id, name: t.name })));
}

// Distinct line colours for up to 12 teams.
export const LINE_COLORS = ["#C8102E", "#13294B", "#D9A441", "#1F8A4C", "#6B4FBB", "#E07B00", "#0E8FA8", "#B5368C", "#6C7A89", "#8B5A2B", "#2F6FDE", "#3B3B3B"];

// SVG polyline points for one team's odds in a w x h box (0 weeks at the left, 100% at the top).
export function oddsPoints(odds: number[], w: number, h: number, weeks: number): string {
  return odds.map((p, i) => `${((i / Math.max(1, weeks)) * w).toFixed(1)},${(h - (p / 100) * h).toFixed(1)}`).join(" ");
}
