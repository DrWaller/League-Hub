// PWHL data comes from HockeyTech ("LeagueStat"), the same public feed that powers thepwhl.com.
// It is undocumented, so every reader here is defensive: a failed or reshaped response returns null
// or an empty list and the page shows a friendly message instead of crashing.
const BASE = "https://lscluster.hockeytech.com/feed/index.php";
// The client key is the public one embedded in thepwhl.com's own pages. Override it in Vercel if it ever rotates.
const KEY = process.env.PWHL_API_KEY || "446521baf8c38984";
const REVALIDATE = 120; // seconds; keeps live-ish scores without hammering the feed

type Json = any;

async function hockeytech(params: Record<string, string | number>): Promise<Json | null> {
  const qs = new URLSearchParams({
    key: KEY,
    client_code: "pwhl",
    fmt: "json",
    lang: "en",
    league_id: "1",
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
  });
  try {
    const res = await fetch(`${BASE}?${qs}`, { next: { revalidate: REVALIDATE } });
    if (!res.ok) return null;
    let text = (await res.text()).trim();
    // The statviewfeed endpoints wrap their JSON in parentheses.
    if (text.startsWith("(") && text.endsWith(")")) text = text.slice(1, -1);
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Current season id: the newest season that is not a pre-season (so playoffs take over automatically). */
export async function getPwhlSeason(): Promise<{ id: string; name: string } | null> {
  const data = await hockeytech({ feed: "modulekit", view: "seasons" });
  const kit = data?.SiteKit;
  if (!kit) return null;
  const list = Object.values(kit).find(
    (v): v is Json[] => Array.isArray(v) && v.length > 0 && typeof v[0] === "object" && v[0] !== null && "season_id" in v[0],
  );
  const real = (list ?? []).filter((s) => !/pre-?season/i.test(String(s.season_name ?? "")));
  if (!real.length) return null;
  const best = real.reduce((a, b) => (num(b.season_id) > num(a.season_id) ? b : a));
  return { id: String(best.season_id), name: String(best.season_name ?? "") };
}

export function pwhlLogo(teamId: string | number) {
  return `https://assets.leaguestat.com/pwhl/logos/50x50/${teamId}.png`;
}

export interface PwhlTeamRow {
  id: string;
  code: string;
  name: string;
  rank: number;
  gp: number;
  rw: number; // regulation wins
  otw: number; // overtime / shootout wins
  otl: number; // overtime / shootout losses
  l: number; // regulation losses
  pts: number;
  gf: number;
  ga: number;
  streak: string;
}
export interface PwhlStandingsSection {
  title: string;
  teams: PwhlTeamRow[];
}

export async function getPwhlStandings(seasonId: string): Promise<PwhlStandingsSection[] | null> {
  const data = await hockeytech({
    feed: "statviewfeed",
    view: "teams",
    groupTeamsBy: "division",
    context: "overall",
    site_id: 0,
    special: "false",
    season: seasonId,
  });
  const sections = data?.[0]?.sections;
  if (!Array.isArray(sections)) return null;
  return sections.map((s: Json, i: number) => ({
    // The section title is blank in this feed; the conference name sits on the "name" column header.
    title: String(s.title || s.headers?.name?.label || (sections.length > 1 ? `Group ${i + 1}` : "")),
    teams: (s.data ?? []).map((d: Json): PwhlTeamRow => {
      const r = d.row ?? {};
      return {
        id: String(d.prop?.team_code?.teamLink ?? ""),
        code: String(r.team_code ?? ""),
        name: String(r.name ?? ""),
        rank: num(r.rank),
        gp: num(r.games_played),
        rw: num(r.regulation_wins),
        otw: num(r.non_reg_wins),
        otl: num(r.non_reg_losses),
        l: num(r.losses),
        pts: num(r.points),
        gf: num(r.goals_for),
        ga: num(r.goals_against),
        streak: String(r.streak_wl ?? ""),
      };
    }),
  }));
}

export interface PwhlGame {
  id: string;
  date: string; // YYYY-MM-DD
  dateLabel: string;
  time: string;
  status: string;
  state: "final" | "live" | "upcoming";
  venue: string;
  home: { id: string; code: string; name: string; goals: number };
  away: { id: string; code: string; name: string; goals: number };
}

export async function getPwhlScores(daysBack = 3, daysAhead = 3): Promise<PwhlGame[] | null> {
  const data = await hockeytech({
    feed: "modulekit",
    view: "scorebar",
    numberofdaysback: daysBack,
    numberofdaysahead: daysAhead,
  });
  const bar = data?.SiteKit?.Scorebar;
  if (!Array.isArray(bar)) return null;
  return bar
    .map((g: Json): PwhlGame => {
      const status = String(g.GameStatusStringLong || g.GameStatusString || "");
      const final = /final/i.test(status);
      const upcoming = !final && (/pre-?game|sched|^\s*$/i.test(status) || /\b\d{1,2}:\d{2}\s?[ap]m\b/i.test(status));
      return {
        id: String(g.ID),
        date: String(g.Date ?? ""),
        dateLabel: String(g.GameDate ?? g.Date ?? ""),
        time: String(g.ScheduledFormattedTime ?? ""),
        status,
        state: final ? "final" : upcoming ? "upcoming" : "live",
        venue: String(g.venue_name ?? "").replace(/\s*\|.*$/, ""),
        home: { id: String(g.HomeID), code: String(g.HomeCode), name: String(g.HomeLongName ?? g.HomeCity ?? ""), goals: num(g.HomeGoals) },
        away: { id: String(g.VisitorID), code: String(g.VisitorCode), name: String(g.VisitorLongName ?? g.VisitorCity ?? ""), goals: num(g.VisitorGoals) },
      };
    })
    .sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
}

export interface PwhlSkater {
  id: string;
  name: string;
  team: string;
  pos: string;
  gp: number;
  g: number;
  a: number;
  pts: number;
  ptsPg: string;
  plusMinus: number;
  pim: number;
  rookie: boolean;
}
export interface PwhlGoalie {
  id: string;
  name: string;
  team: string;
  gp: number;
  w: number;
  l: number;
  otl: number;
  sv: string;
  gaa: string;
  so: number;
}

function statRows(data: Json | null): Json[] | null {
  const rows = data?.[0]?.sections?.[0]?.data;
  return Array.isArray(rows) ? rows : null;
}

export async function getPwhlSkaters(seasonId: string, limit = 15): Promise<PwhlSkater[] | null> {
  const rows = statRows(
    await hockeytech({ feed: "statviewfeed", view: "players", season: seasonId, position: "skaters", sort: "points", limit }),
  );
  if (!rows) return null;
  return rows.map((d) => {
    const r = d.row ?? {};
    return {
      id: String(r.player_id ?? ""),
      name: String(r.name ?? ""),
      team: String(r.team_code ?? ""),
      pos: String(r.position ?? ""),
      gp: num(r.games_played),
      g: num(r.goals),
      a: num(r.assists),
      pts: num(r.points),
      ptsPg: String(r.points_per_game ?? ""),
      plusMinus: num(r.plus_minus),
      pim: num(r.penalty_minutes),
      rookie: String(r.rookie) === "1",
    };
  });
}

export async function getPwhlGoalies(seasonId: string, limit = 10): Promise<PwhlGoalie[] | null> {
  const rows = statRows(
    await hockeytech({ feed: "statviewfeed", view: "players", season: seasonId, position: "goalies", sort: "save_percentage", limit: 40 }),
  );
  if (!rows) return null;
  return rows
    .map((d): PwhlGoalie => {
      const r = d.row ?? {};
      return {
        id: String(r.player_id ?? ""),
        name: String(r.name ?? ""),
        team: String(r.team_code ?? ""),
        gp: num(r.games_played),
        w: num(r.wins),
        l: num(r.losses),
        otl: num(r.ot_losses) + num(r.shootout_losses),
        sv: String(r.save_percentage ?? ""),
        gaa: String(r.goals_against_average ?? ""),
        so: num(r.shutouts),
      };
    })
    // Most wins first (volume matters), then save percentage, so a goalie with one game doesn't top the list.
    .sort((a, b) => b.w - a.w || num(b.sv) - num(a.sv))
    .slice(0, limit);
}
