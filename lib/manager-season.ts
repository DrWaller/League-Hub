// A manager's live "This season" snapshot: standings, recent games, schedule luck, playoff odds, records in reach,
// players he dropped who got away, and trade ideas. Every piece loads on its own, so one failing source just hides
// that block. Nothing is stored: each visit reads the current numbers, so the tab is up to date as of the latest week.

import { getStandings, getMatchups } from "./espn";
import { getManagerSeasons } from "./content";
import { regularSeasonFinals } from "./luck";
import { computeAlt, type AltRow } from "./alt-universe";
import { getOddsHistory, type OddsTeam } from "./playoff-odds";
import { getRecordWatch } from "./records-data";
import { getGotAway, type GotAway } from "./got-away";
import { getMatchmaker, type TradeIdea } from "./trade-matchmaker";
import type { WatchItem } from "./record-watch";
import type { Team } from "./types";

export interface RecentGame {
  week: number;
  opp: string;
  score: number;
  oppScore: number;
  result: "W" | "L" | "T";
}
export interface ManagerSeason {
  season: number;
  played: number;
  team: Team;
  rank: number;
  teams: number;
  recent: RecentGame[];
  alt: AltRow | null;
  odds: OddsTeam | null;
  oddsWeeks: number;
  watch: WatchItem[];
  droppedAway: GotAway[];
  pickedUp: GotAway[];
  trades: TradeIdea[];
}

const safe = async <T,>(p: Promise<T>): Promise<T | null> => p.catch((e) => (console.error("manager season block failed", e), null));

export async function getManagerSeason(managerId: number, managerName: string, season: number): Promise<ManagerSeason | null> {
  const [seasons, standings, matchupsRes] = await Promise.all([getManagerSeasons(), getStandings(), getMatchups()]);
  // This season's team slot, else whoever held the same slot most recently (same fallback the Records page uses).
  const mine =
    seasons.find((s) => s.season === season && s.managerId === managerId) ??
    [...seasons].filter((s) => s.managerId === managerId && s.season < season).sort((a, b) => b.season - a.season)[0];
  if (!mine) return null;
  const teamId = mine.teamId;
  const currentHolder = seasons.find((s) => s.season === season && s.teamId === teamId)?.managerId;
  if (currentHolder != null && currentHolder !== managerId) return null; // the slot belongs to someone else now
  const team = standings.teams.find((t) => t.id === teamId);
  if (!team) return null;
  const sorted = [...standings.teams].sort((a, b) => b.wins - a.wins || a.losses - b.losses || b.pointsFor - a.pointsFor);
  const rank = sorted.findIndex((t) => t.id === teamId) + 1;

  const finals = regularSeasonFinals(matchupsRes.matchups);
  const nameOf = new Map(standings.teams.map((t) => [t.id, t.name] as [number, string]));
  const recent: RecentGame[] = finals
    .filter((m) => m.homeTeamId === teamId || m.awayTeamId === teamId)
    .sort((a, b) => b.week - a.week)
    .slice(0, 5)
    .map((m) => {
      const home = m.homeTeamId === teamId;
      const score = home ? m.homeScore : m.awayScore;
      const oppScore = home ? m.awayScore : m.homeScore;
      return { week: m.week, opp: nameOf.get(home ? m.awayTeamId : m.homeTeamId) ?? "Unknown", score, oppScore, result: score > oppScore ? "W" : score < oppScore ? "L" : "T" };
    });
  const played = finals.length ? Math.max(...finals.map((m) => m.week)) : 0;

  const alt = computeAlt(matchupsRes.matchups, standings.teams.map((t) => ({ id: t.id, name: t.name })))?.rows.find((r) => r.id === teamId) ?? null;
  const [oddsAll, watchAll, away, mm] = await Promise.all([safe(getOddsHistory()), safe(getRecordWatch(season)), safe(getGotAway(season)), safe(getMatchmaker())]);
  const watch = (watchAll?.items ?? []).filter((i) => (i.who.includes(managerName) || i.who.includes(team.name)) && (i.broken || i.progress >= 0.6)).slice(0, 4);
  return {
    season,
    played,
    team,
    rank,
    teams: standings.teams.length,
    recent,
    alt,
    odds: oddsAll?.teams.find((t) => t.id === teamId) ?? null,
    oddsWeeks: oddsAll?.played ?? 0,
    watch,
    droppedAway: (away?.list ?? []).filter((g) => g.dropperId === teamId).slice(0, 3),
    pickedUp: (away?.list ?? []).filter((g) => g.pickerId === teamId).slice(0, 3),
    trades: (mm?.ideas ?? []).filter((i) => i.a.teamId === teamId || i.b.teamId === teamId).slice(0, 2),
  };
}
