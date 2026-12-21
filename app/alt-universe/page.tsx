import { getAltUniverse, winEq, fmtWins, fmtRec, heat } from "@/lib/alt-universe";
import { getTeamLogos } from "@/lib/content";
import TeamLogo from "@/components/TeamLogo";
import AltGrid, { type AltTeam, type AltCell } from "@/components/AltGrid";

export const dynamic = "force-dynamic";
export const metadata = { title: "Alternate Universe Standings" };

export default async function AltUniversePage() {
  const [data, logos] = await Promise.all([getAltUniverse().catch(() => null), getTeamLogos()]);
  if (!data) {
    return (
      <div>
        <h1 className="font-display text-3xl mb-1">Alternate Universe</h1>
        <p className="text-muted">No completed weeks to compare yet.</p>
      </div>
    );
  }
  const teams: AltTeam[] = data.rows.map((r) => ({
    id: r.id,
    name: r.name,
    logo: logos[r.id],
    rec: fmtRec(r.actual),
    realRank: r.actualRank,
    fairRank: r.fairRank,
    avgWins: r.avgWins.toFixed(1),
    luck: r.luck,
  }));
  const cells: Record<number, Record<number, AltCell>> = {};
  for (const r of data.rows)
    cells[r.id] = Object.fromEntries(
      data.rows.map((c) => {
        const rec = r.cells[c.id];
        const w = winEq(rec);
        return [c.id, { wins: w, label: fmtWins(w), rec: fmtRec(rec), bg: heat(data.games ? w / data.games : 0.5) }];
      }),
    );
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Alternate Universe</h1>
      <p className="text-muted mb-4 max-w-prose">
        Every team&apos;s record if it had played every other manager&apos;s schedule, with the same scores each week. Through {data.weeks} week{data.weeks === 1 ? "" : "s"} ({data.games} games each). Fair rank orders teams by their average wins across all {data.rows.length} schedules, so it strips out schedule luck.
      </p>
      <a href="/api/cards/alt-universe" download="alternate-universe.png" className="inline-block text-xs uppercase tracking-widest border border-ice-line px-3 py-1.5 text-rink hover:bg-ice-panel mb-5">
        Download graphic
      </a>

      <h2 className="font-display text-xl mb-1">Real vs fair standings</h2>
      <div className="border border-ice-line bg-white divide-y divide-ice-line mb-6">
        {data.rows.map((r) => {
          const move = r.actualRank - r.fairRank; // positive: the real standings rank him lower than he deserves
          return (
            <div key={r.id} className="flex items-center gap-2.5 px-3 py-2.5">
              <span className="w-5 text-center font-display text-muted shrink-0">{r.fairRank}</span>
              <TeamLogo url={logos[r.id]} name={r.name} size={32} />
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{r.name}</div>
                <div className="text-xs text-muted font-tabular">
                  Real {fmtRec(r.actual)} (#{r.actualRank}) · fair {fmtWins(Math.round(r.avgWins * 10) / 10)} wins
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={`text-sm font-bold font-tabular ${r.luck > 0.05 ? "text-green-700" : r.luck < -0.05 ? "text-center-red" : "text-muted"}`}>
                  {r.luck > 0.05 ? "+" : r.luck < -0.05 ? "−" : ""}
                  {Math.abs(r.luck).toFixed(1)} wins
                </div>
                <div className="text-[10px] text-muted">{r.luck > 0.05 ? "lucky" : r.luck < -0.05 ? "unlucky" : "even"}{move !== 0 ? ` · ${move > 0 ? "▲" : "▼"}${Math.abs(move)} in fair rank` : ""}</div>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="font-display text-xl mb-1">Every team on every schedule</h2>
      <p className="text-xs text-muted mb-2">Tap a team to see its record on each manager&apos;s schedule, using the same weekly scores.</p>
      <AltGrid teams={teams} cells={cells} games={data.games} />

      <h2 className="font-display text-xl mb-1">Easiest and toughest schedules</h2>
      <p className="text-xs text-muted mb-2">Average wins everyone else would have on each manager&apos;s schedule.</p>
      <div className="border border-ice-line bg-white divide-y divide-ice-line">
        {data.ease.map((e, i) => (
          <div key={e.id} className="flex items-center gap-2.5 px-3 py-2">
            <span className="w-5 text-center text-xs text-muted font-tabular">{i + 1}</span>
            <TeamLogo url={logos[e.id]} name={e.name} size={24} />
            <span className="flex-1 min-w-0 truncate text-sm">{e.name}</span>
            <span className="text-sm font-tabular font-semibold">{e.avgWins.toFixed(1)}</span>
            <span className="text-[10px] text-muted w-14 text-right">{i === 0 ? "easiest" : i === data.ease.length - 1 ? "toughest" : ""}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
