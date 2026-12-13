// The One That Got Away: players one manager dropped who then produced for someone else. A pickup counts when
// ANOTHER team added the player after the drop; his production is what he scored in games that team started him.
// Built on the pickup log (points while tracked) and the saved add/drop history. Server only (Postgres).

import { getPickupLog, type PickupLogEntry } from "./best-pickup";
import { loadRosterMoves } from "./roster-moves";
import { getStandings } from "./espn";
import { getLeagueTiers } from "./league-tiers";
import { getWeekCalendar } from "./week-calendar";
import { LEAGUE_FIRST_NIGHT } from "./records-config";

export interface GotAway {
  playerId: number;
  name: string;
  position: string;
  dropperId: number;
  dropper: string;
  droppedAt: number;
  pickerId: number;
  picker: string;
  pickedAt: number;
  stillThere: boolean;
  started: number;
  points: number; // while started by the new team
  avg: number;
  vor: number;
  line: number; // the league starter line (points per game) for his position group
  edge: number; // points above a starter: games started x (his average - the line). The ranking number
  rank: number;
}

export interface DropperRow {
  teamId: number;
  team: string;
  count: number;
  points: number;
}

export async function getGotAway(season: number): Promise<{ list: GotAway[]; droppers: DropperRow[] } | null> {
  const [log, moves, standings, tiers] = await Promise.all([getPickupLog(season), loadRosterMoves(season), getStandings(), getLeagueTiers().catch(() => null)]);
  if (!log) return null;
  const nameOf = new Map(standings.teams.map((t) => [t.id, t.name]));
  // Drops before the league's first scoring day are pre-season roster cleanup (last year's players released when the
  // new season rolls over), not real drops, so they never count.
  const cal = await getWeekCalendar(season).catch(() => null);
  const first = LEAGUE_FIRST_NIGHT[season] || (cal?.startDate && /^\d{4}-\d{2}-\d{2}$/.test(cal.startDate) ? cal.startDate : "");
  const floor = first ? new Date(`${first}T00:00:00-04:00`).getTime() : 0;
  const drops = moves.filter((m) => m.move === "drop" && m.movedAt >= floor);
  const out: Omit<GotAway, "rank">[] = [];
  for (const e of log as PickupLogEntry[]) {
    if (e.started === 0) continue;
    // The latest drop of him by a different team before this team added him.
    const d = drops.filter((x) => x.playerId === e.playerId && x.teamId !== e.teamId && x.movedAt <= e.addedAt + 60_000).sort((a, b) => b.movedAt - a.movedAt)[0];
    if (!d) continue;
    const group = e.position === "G" ? "G" : e.position === "D" ? "D" : "F";
    const line = tiers?.cutoffs[group]?.depth ?? 0;
    const edge = e.started * (e.avg - line);
    // Production below the starter line is no loss to the team that dropped him.
    if (tiers && edge <= 0) continue;
    out.push({
      playerId: e.playerId,
      name: e.name,
      position: e.position,
      dropperId: d.teamId,
      dropper: nameOf.get(d.teamId) ?? `Team ${d.teamId}`,
      droppedAt: d.movedAt,
      pickerId: e.teamId,
      picker: nameOf.get(e.teamId) ?? `Team ${e.teamId}`,
      pickedAt: e.addedAt,
      stillThere: e.droppedAt === null,
      started: e.started,
      points: e.pointsCounted,
      avg: e.avg,
      vor: e.vor,
      line,
      edge,
    });
  }
  out.sort((a, b) => b.edge - a.edge);
  const list = out.map((x, i) => ({ ...x, rank: i + 1 }));
  const by = new Map<number, DropperRow>();
  for (const g of list) {
    const r = by.get(g.dropperId) ?? { teamId: g.dropperId, team: g.dropper, count: 0, points: 0 };
    r.count++;
    r.points += g.edge;
    by.set(g.dropperId, r);
  }
  return { list, droppers: [...by.values()].sort((a, b) => b.points - a.points) };
}
