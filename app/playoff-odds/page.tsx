import { getOddsHistory, oddsPoints, LINE_COLORS, PLAYOFF_SPOTS } from "@/lib/playoff-odds";
import { getTeamLogos } from "@/lib/content";
import TeamLogo from "@/components/TeamLogo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Playoff Odds Rollercoaster" };

const CW = 640;
const CH = 300;

export default async function PlayoffOddsPage() {
  const [data, logos] = await Promise.all([getOddsHistory().catch(() => null), getTeamLogos()]);
  if (!data) {
    return (
      <div>
        <h1 className="font-display text-3xl mb-1">Playoff Odds Rollercoaster</h1>
        <p className="text-muted">Needs at least one completed week.</p>
      </div>
    );
  }
  const colorOf = new Map<number, string>(data.teams.map((t, i) => [t.id, LINE_COLORS[i % LINE_COLORS.length]] as [number, string]));
  const wild = [...data.teams].sort((a, b) => Math.abs(b.swing) - Math.abs(a.swing))[0];
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Playoff Odds Rollercoaster</h1>
      <p className="text-muted mb-4 max-w-prose">
        Each team&apos;s chance of finishing in the top {PLAYOFF_SPOTS}, as it stood after every week. Each point re-simulates the rest of the schedule {1500} times using only the scores known by then.
        Through week {data.played} of {data.total}.
      </p>
      <a href="/api/cards/playoff-odds" download="playoff-odds.png" className="inline-block text-xs uppercase tracking-widest border border-ice-line px-3 py-1.5 text-rink hover:bg-ice-panel mb-5">
        Download graphic
      </a>

      <div className="border border-ice-line bg-white p-3 mb-2">
        <svg viewBox={`-30 -8 ${CW + 44} ${CH + 30}`} className="w-full h-auto">
          {[0, 25, 50, 75, 100].map((g) => (
            <g key={g}>
              <line x1={0} x2={CW} y1={CH - (g / 100) * CH} y2={CH - (g / 100) * CH} stroke="#E3EAF2" />
              <text x={-6} y={CH - (g / 100) * CH + 4} fontSize="11" textAnchor="end" fill="#6B7C8F">{g}%</text>
            </g>
          ))}
          {Array.from({ length: data.played + 1 }, (_, w) => (w % Math.max(1, Math.ceil(data.played / 12)) === 0 ? w : -1)).filter((w) => w >= 0).map((w) => (
            <text key={w} x={(w / Math.max(1, data.played)) * CW} y={CH + 16} fontSize="11" textAnchor="middle" fill="#6B7C8F">{w === 0 ? "Start" : `W${w}`}</text>
          ))}
          {[...data.teams].reverse().map((t) => (
            <polyline key={t.id} points={oddsPoints(t.odds, CW, CH, data.played)} fill="none" stroke={colorOf.get(t.id)} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />
          ))}
        </svg>
      </div>
      {wild && Math.abs(wild.swing) >= 5 && (
        <p className="text-sm mb-4">
          <strong>Wildest swing:</strong> {wild.name} {wild.swing > 0 ? "jumped" : "dropped"} {Math.abs(wild.swing).toFixed(0)} points in week {wild.swingWeek}.
        </p>
      )}

      <div className="border border-ice-line bg-white divide-y divide-ice-line">
        {data.teams.map((t) => (
          <div key={t.id} className="flex items-center gap-2.5 px-3 py-2.5">
            <span className="w-1.5 self-stretch rounded-full shrink-0" style={{ background: colorOf.get(t.id) }} />
            <TeamLogo url={logos[t.id]} name={t.name} size={32} />
            <div className="min-w-0 flex-1">
              <div className="font-medium truncate">{t.name}</div>
              <div className="text-xs text-muted font-tabular">
                Peak {t.high.pct.toFixed(0)}% ({t.high.week === 0 ? "start" : `W${t.high.week}`}) · low {t.low.pct.toFixed(0)}% ({t.low.week === 0 ? "start" : `W${t.low.week}`})
              </div>
            </div>
            <svg viewBox="0 0 80 28" className="w-20 h-7 shrink-0">
              <polyline points={oddsPoints(t.odds, 80, 28, data.played)} fill="none" stroke={colorOf.get(t.id)} strokeWidth={2} strokeLinejoin="round" />
            </svg>
            <div className="text-right shrink-0 w-16">
              <div className="font-display text-xl font-tabular">{t.now.toFixed(0)}%</div>
              <div className={`text-[10px] font-bold ${t.change > 0.5 ? "text-green-700" : t.change < -0.5 ? "text-center-red" : "text-muted"}`}>
                {t.change > 0.5 ? "▲" : t.change < -0.5 ? "▼" : "–"} {Math.abs(t.change).toFixed(0)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
