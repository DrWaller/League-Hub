// "Biggest Night VOR": a single night's fantasy points minus the replacement-level score for one game at his
// position, using the same per-game bar the weekly VOR uses (saved per week). Puts a goalie's night and a
// forward's night on one scale. Only nights the nightly job saved can appear (every big night is saved), and
// nights before the league's first scoring day are skipped (see nightly-store).

import { getBiggestNights, type BigNight } from "./nightly-store";
import { getWeekCalendar } from "./week-calendar";
import { loadRates } from "./vor-rates";

export interface NightVor extends BigNight {
  vor: number;
  replacement: number; // replacement points for one game at his position that week
  week: number | null;
}

const DAY = 86400000;

export async function getBiggestNightVor(season: number, limit = 5): Promise<NightVor[]> {
  const [nights, cal, rates] = await Promise.all([
    getBiggestNights(season, 1000),
    getWeekCalendar(season),
    loadRates(season).catch(() => new Map<number, Record<string, number>>()),
  ]);
  if (nights.length === 0 || rates.size === 0) return [];

  // Average rate per position across the saved weeks: used for a night in a week that has no saved rate yet.
  const avg: Record<string, number> = {};
  for (const pos of ["C", "LW", "RW", "D", "G"]) {
    const vals = Array.from(rates.values()).map((r) => r[pos]).filter((v): v is number => typeof v === "number");
    avg[pos] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  }

  const weekOf = (date: string): number | null => {
    if (!cal?.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(cal.startDate)) return null;
    const day = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${cal.startDate}T00:00:00Z`)) / DAY);
    if (day < 0) return null;
    let acc = 0;
    for (let i = 0; i < cal.lengths.length; i++) {
      acc += cal.lengths[i];
      if (day < acc) return i + 1;
    }
    return null;
  };

  const out = nights.map((n): NightVor => {
    const week = weekOf(n.date);
    const replacement = (week !== null ? rates.get(week)?.[n.position] : undefined) ?? avg[n.position] ?? 0;
    return { ...n, week, replacement, vor: Math.round((n.points - replacement) * 100) / 100 };
  });
  return out.sort((a, b) => b.vor - a.vor || b.points - a.points).slice(0, limit);
}
