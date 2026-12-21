// Record Watch: how close is anyone to breaking a league record this season?
// Compares the season in progress with the all-time books from BEFORE this season, so a record that has
// already fallen shows as "broken" instead of quietly becoming the new bar.

import { regularSeasonFinals } from "./luck";
import { buildRecords, type RecManager, type RecSeason } from "./records";

export type WatchGroup = "Single game" | "Season pace" | "Career";

export interface WatchItem {
  id: string;
  group: WatchGroup;
  title: string;
  holder: string; // who owns the record now (or the milestone)
  record: string; // the number to beat
  now: string; // the chaser's number
  who: string; // the chaser
  progress: number; // 0..1+ (1 = tied / reached)
  broken: boolean;
  gap: string; // plain-English distance from the record ("8.40 short", "12.5 pts ahead")
  note?: string;
}

export interface RecordWatch {
  season: number;
  played: number;
  total: number;
  items: WatchItem[];
  from: number | null; // single-game and season records only count seasons from this year on
}

const f2 = (n: number) => n.toFixed(2);
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const comma = (n: number) => Math.round(n).toLocaleString("en-US");

export function computeRecordWatch(managers: RecManager[], past: RecSeason[], current: RecSeason, from: number | null = null): RecordWatch | null {
  const finals = regularSeasonFinals(current.matchups);
  if (finals.length === 0) return null;
  const nameOf = new Map(managers.map((m) => [m.id, m.name]));
  // Career milestones always use every season; the single-game and season records can start at a cutoff year
  // (the Records page's "2021 on" switch, since scoring changed slightly in 2021).
  const priorAll = buildRecords(managers, past);
  const prior = from ? buildRecords(managers, past.filter((r) => r.season >= from)) : priorAll;
  const teamById = new Map(current.teams.map((t) => [t.id, t]));
  const who = (id: number) => {
    const t = teamById.get(id);
    return (t?.managerId != null ? nameOf.get(t.managerId) : null) ?? t?.name ?? "Unknown";
  };
  const played = Math.max(...finals.map((m) => m.week));
  const lastPast = past.length ? [...past].sort((a, b) => b.season - a.season)[0] : null;
  const total = Math.max(played, lastPast ? Math.max(0, ...regularSeasonFinals(lastPast.matchups).map((m) => m.week)) : played);
  const remaining = Math.max(0, total - played);

  // This season so far, per team.
  type S = { id: number; w: number; l: number; t: number; pf: number; gp: number };
  const st = new Map<number, S>();
  const s = (id: number) => (st.has(id) ? st.get(id)! : (st.set(id, { id, w: 0, l: 0, t: 0, pf: 0, gp: 0 }), st.get(id)!));
  const games: { id: number; week: number; score: number; opp: number; oppScore: number }[] = [];
  for (const m of finals) {
    const h = s(m.homeTeamId);
    const a = s(m.awayTeamId);
    h.gp++; a.gp++; h.pf += m.homeScore; a.pf += m.awayScore;
    if (m.homeScore > m.awayScore) { h.w++; a.l++; } else if (m.awayScore > m.homeScore) { a.w++; h.l++; } else { h.t++; a.t++; }
    games.push({ id: m.homeTeamId, week: m.week, score: m.homeScore, opp: m.awayTeamId, oppScore: m.awayScore });
    games.push({ id: m.awayTeamId, week: m.week, score: m.awayScore, opp: m.homeTeamId, oppScore: m.homeScore });
  }
  const teams = [...st.values()];
  const items: WatchItem[] = [];

  // ---- Single game ----
  const hi = [...games].sort((a, b) => b.score - a.score)[0];
  const hiRec = prior.highScores[0];
  if (hi && hiRec)
    items.push({ id: "hi", group: "Single game", title: "Highest score in a week", holder: `${hiRec.managerName ?? hiRec.teamName}, ${hiRec.season}`, record: f2(hiRec.score), now: f2(hi.score), who: `${who(hi.id)}, week ${hi.week}`, gap: hi.score > hiRec.score ? `${f2(hi.score - hiRec.score)} over` : `${f2(hiRec.score - hi.score)} short`, progress: hi.score / hiRec.score, broken: hi.score > hiRec.score });
  const lo = [...games].sort((a, b) => a.score - b.score)[0];
  const loRec = prior.lowScores[0];
  if (lo && loRec)
    items.push({ id: "lo", group: "Single game", title: "Lowest score in a week", holder: `${loRec.managerName ?? loRec.teamName}, ${loRec.season}`, record: f2(loRec.score), now: f2(lo.score), who: `${who(lo.id)}, week ${lo.week}`, gap: lo.score < loRec.score ? `${f2(loRec.score - lo.score)} lower` : `${f2(lo.score - loRec.score)} above`, progress: lo.score > 0 ? loRec.score / lo.score : 2, broken: lo.score < loRec.score });
  const blow = games.filter((g) => g.score > g.oppScore).sort((a, b) => b.score - b.oppScore - (a.score - a.oppScore))[0];
  const blowRec = prior.biggestWins[0];
  if (blow && blowRec) {
    const mg = blow.score - blow.oppScore;
    items.push({ id: "blow", group: "Single game", title: "Biggest blowout", holder: `${blowRec.managerName ?? blowRec.teamName}, ${blowRec.season}`, record: `by ${f2(blowRec.margin)}`, now: `by ${f2(mg)}`, who: `${who(blow.id)} over ${who(blow.opp)}, week ${blow.week}`, gap: mg > blowRec.margin ? `${f2(mg - blowRec.margin)} bigger` : `${f2(blowRec.margin - mg)} short`, progress: mg / blowRec.margin, broken: mg > blowRec.margin });
  }
  const close = games.filter((g) => g.score > g.oppScore).sort((a, b) => a.score - a.oppScore - (b.score - b.oppScore))[0];
  const closeRec = prior.closestGames[0];
  if (close && closeRec) {
    const mg = close.score - close.oppScore;
    items.push({ id: "close", group: "Single game", title: "Closest finish", holder: `${closeRec.managerName ?? closeRec.teamName}, ${closeRec.season}`, record: `by ${f2(closeRec.margin)}`, now: `by ${f2(mg)}`, who: `${who(close.id)} over ${who(close.opp)}, week ${close.week}`, gap: mg < closeRec.margin ? `${f2(closeRec.margin - mg)} closer` : `${f2(mg - closeRec.margin)} too wide`, progress: mg > 0 ? closeRec.margin / mg : 2, broken: mg < closeRec.margin });
  }

  // ---- Season pace (a team needs 3+ games before its pace means anything) ----
  const pace = teams.filter((t) => t.gp >= 3);
  const proj = (t: S) => (t.pf / t.gp) * (total || t.gp);
  const pfLead = [...pace].sort((a, b) => proj(b) - proj(a))[0];
  const pfRec = prior.highScoringSeasons[0];
  if (pfLead && pfRec)
    items.push({ id: "pf", group: "Season pace", title: "Most points in a season", holder: `${pfRec.managerName}, ${pfRec.season}`, record: `${comma(pfRec.pointsFor)} pts`, now: `${comma(proj(pfLead))} pts pace`, who: `${who(pfLead.id)} (${comma(pfLead.pf)} so far)`, gap: proj(pfLead) > pfRec.pointsFor ? `${comma(proj(pfLead) - pfRec.pointsFor)} pts ahead` : `${comma(pfRec.pointsFor - proj(pfLead))} pts short`, progress: proj(pfLead) / pfRec.pointsFor, broken: proj(pfLead) > pfRec.pointsFor, note: remaining ? `${remaining} week${remaining === 1 ? "" : "s"} left` : undefined });
  const wp = (t: S) => (t.w + t.t / 2) / t.gp;
  const best = [...pace].sort((a, b) => wp(b) - wp(a))[0];
  const bestRec = prior.bestSeasons[0];
  if (best && bestRec)
    items.push({ id: "best", group: "Season pace", title: "Best regular-season record", holder: `${bestRec.managerName}, ${bestRec.season}`, record: `${bestRec.wins}-${bestRec.losses}-${bestRec.ties} (${pct(bestRec.winPct)})`, now: `${best.w}-${best.l}-${best.t} (${pct(wp(best))})`, who: who(best.id), gap: wp(best) > bestRec.winPct ? `${((wp(best) - bestRec.winPct) * 100).toFixed(1)} pts ahead` : `${((bestRec.winPct - wp(best)) * 100).toFixed(1)} pts short`, progress: wp(best) / bestRec.winPct, broken: wp(best) > bestRec.winPct && remaining === 0 });
  const worst = [...pace].sort((a, b) => wp(a) - wp(b))[0];
  const worstRec = prior.worstSeasons[0];
  if (worst && worstRec)
    items.push({ id: "worst", group: "Season pace", title: "Worst regular-season record", holder: `${worstRec.managerName}, ${worstRec.season}`, record: `${worstRec.wins}-${worstRec.losses}-${worstRec.ties} (${pct(worstRec.winPct)})`, now: `${worst.w}-${worst.l}-${worst.t} (${pct(wp(worst))})`, who: who(worst.id), gap: wp(worst) < worstRec.winPct ? `${((worstRec.winPct - wp(worst)) * 100).toFixed(1)} pts lower` : `${((wp(worst) - worstRec.winPct) * 100).toFixed(1)} pts above`, progress: wp(worst) > 0 ? worstRec.winPct / wp(worst) : 2, broken: wp(worst) < worstRec.winPct && remaining === 0 });

  // ---- Career: live totals (finished seasons + this one) for the managers playing now ----
  const career = new Map(priorAll.careers.map((c) => [c.managerId, { name: c.name, w: c.wins, pf: c.pointsFor }]));
  const live = new Map<number, { name: string; w: number; pf: number; gp: number }>();
  for (const t of teams) {
    const mid = teamById.get(t.id)?.managerId;
    if (mid == null) continue;
    const c = career.get(mid) ?? { name: nameOf.get(mid) ?? `Manager ${mid}`, w: 0, pf: 0 };
    live.set(mid, { name: c.name, w: c.w + t.w + t.t / 2, pf: c.pf + t.pf, gp: t.gp });
  }
  const everyoneWins = [...career.entries()].map(([id, c]) => ({ id, name: c.name, w: live.get(id)?.w ?? c.w }));
  for (const [id, m] of live) {
    // Next round number of wins (every 25).
    const wTarget = (Math.floor(m.w / 25) + 1) * 25;
    if (wTarget - m.w <= remaining)
      items.push({ id: `w-${id}`, group: "Career", title: `${wTarget} career wins`, holder: "Milestone", record: `${wTarget} wins`, now: `${m.w % 1 ? m.w.toFixed(1) : m.w} wins`, who: m.name, gap: `${wTarget - m.w} to go`, progress: m.w / wTarget, broken: false, note: `${wTarget - m.w} to go, ${remaining} week${remaining === 1 ? "" : "s"} left` });
    // Next round number of points (every 1,000).
    const avg = m.pf / Math.max(1, m.gp);
    const pTarget = (Math.floor(m.pf / 1000) + 1) * 1000;
    if (pTarget - m.pf <= avg * remaining * 1.15) {
      const left = pTarget - m.pf;
      items.push({ id: `p-${id}`, group: "Career", title: `${comma(pTarget)} career points`, holder: "Milestone", record: `${comma(pTarget)} pts`, now: `${comma(m.pf)} pts`, who: m.name, gap: `${comma(left)} to go`, progress: m.pf / pTarget, broken: false, note: `${comma(left)} to go` });
    }
    // Passing the next manager above in career wins.
    const above = everyoneWins.filter((o) => o.id !== id && o.w > m.w).sort((a, b) => a.w - b.w)[0];
    if (above && above.w - m.w <= remaining)
      items.push({ id: `pass-${id}`, group: "Career", title: `Pass ${above.name} in career wins`, holder: `${above.name}, ${above.w % 1 ? above.w.toFixed(1) : above.w} wins`, record: `${above.w} wins`, now: `${m.w % 1 ? m.w.toFixed(1) : m.w} wins`, who: m.name, gap: `${(above.w - m.w).toFixed(above.w % 1 || m.w % 1 ? 1 : 0)} behind`, progress: m.w / above.w, broken: false, note: `${(above.w - m.w).toFixed(above.w % 1 || m.w % 1 ? 1 : 0)} behind` });
  }

  items.sort((a, b) => Number(b.broken) - Number(a.broken) || b.progress - a.progress);
  return { season: current.season, played, total, items, from };
}
