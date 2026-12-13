import { fmtRec, fmtWins } from "@/lib/alt-universe";
import { oddsPoints } from "@/lib/playoff-odds";
import type { ManagerSeason } from "@/lib/manager-season";

const ord = (n: number) => `${n}${["th", "st", "nd", "rd"][(n % 100 >= 11 && n % 100 <= 13) || n % 10 > 3 ? 0 : n % 10]}`;

// Live "This season" tab. Server component: every visit shows the latest week.
export default function ManagerThisSeason({ d }: { d: ManagerSeason }) {
  const t = d.team;
  const day = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" });
  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-display text-xl mb-1">{t.name}</h3>
        <p className="text-sm text-muted mb-3">Through week {d.played}. Updates as each week finishes.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="Record" value={`${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ""}`} sub={`${ord(d.rank)} of ${d.teams}`} />
          <Stat label="Points for" value={t.pointsFor.toFixed(1)} sub={`${t.pointsAgainst.toFixed(1)} against`} />
          {d.alt && <Stat label="Fair record" value={`${fmtWins(Math.round(d.alt.avgWins * 10) / 10)} wins`} sub={`${d.alt.luck > 0.05 ? "+" : d.alt.luck < -0.05 ? "−" : ""}${Math.abs(d.alt.luck).toFixed(1)} luck · fair #${d.alt.fairRank}`} />}
          {d.odds && <Stat label="Playoff odds" value={`${d.odds.now.toFixed(0)}%`} sub={`${d.odds.change > 0.5 ? "▲" : d.odds.change < -0.5 ? "▼" : "–"} ${Math.abs(d.odds.change).toFixed(0)} this week`} />}
        </div>
      </section>

      {d.odds && d.oddsWeeks > 0 && (
        <section>
          <h4 className="font-display text-lg mb-1">Playoff odds by week</h4>
          <svg viewBox="0 0 300 70" className="w-full max-w-md h-auto border border-ice-line bg-white p-1">
            <line x1="0" x2="300" y1="35" y2="35" stroke="#E3EAF2" />
            <polyline points={oddsPoints(d.odds.odds, 300, 68, d.oddsWeeks)} fill="none" stroke="#13294B" strokeWidth="2.5" strokeLinejoin="round" transform="translate(0,1)" />
          </svg>
          <p className="text-xs text-muted mt-1">
            Peak {d.odds.high.pct.toFixed(0)}% · low {d.odds.low.pct.toFixed(0)}%
          </p>
        </section>
      )}

      {d.recent.length > 0 && (
        <section>
          <h4 className="font-display text-lg mb-1">Last {d.recent.length} games</h4>
          <div className="border border-ice-line bg-white divide-y divide-ice-line">
            {d.recent.map((g) => (
              <div key={g.week} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className={`w-6 text-center font-bold ${g.result === "W" ? "text-green-700" : g.result === "L" ? "text-center-red" : "text-muted"}`}>{g.result}</span>
                <span className="text-muted w-14 shrink-0">Week {g.week}</span>
                <span className="flex-1 truncate">vs {g.opp}</span>
                <span className="font-tabular">
                  {g.score.toFixed(2)}–{g.oppScore.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {d.watch.length > 0 && (
        <section>
          <h4 className="font-display text-lg mb-1">Records in reach</h4>
          <div className="border border-ice-line bg-white divide-y divide-ice-line">
            {d.watch.map((i) => (
              <div key={i.id} className="px-3 py-2 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="font-medium">{i.title}</span>
                  <span className={`text-xs font-bold ${i.broken ? "text-gold" : "text-muted"}`}>{i.broken ? "BROKEN" : `${Math.round(Math.min(1, i.progress) * 100)}%`}</span>
                </div>
                <div className="text-xs text-muted">
                  {i.now} · {i.group === "Career" ? "target" : "record"} {i.record}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(d.droppedAway.length > 0 || d.pickedUp.length > 0) && (
        <section>
          <h4 className="font-display text-lg mb-1">Waiver wire</h4>
          <div className="border border-ice-line bg-white divide-y divide-ice-line">
            {d.pickedUp.map((g) => (
              <div key={`p${g.playerId}`} className="px-3 py-2 text-sm flex justify-between gap-3">
                <span className="truncate">
                  <span className="text-green-700 font-bold">Found</span> {g.name} <span className="text-xs text-muted">dropped by {g.dropper}, added {day(g.pickedAt)}</span>
                </span>
                <span className="font-tabular shrink-0">{g.points.toFixed(1)} pts</span>
              </div>
            ))}
            {d.droppedAway.map((g) => (
              <div key={`d${g.playerId}`} className="px-3 py-2 text-sm flex justify-between gap-3">
                <span className="truncate">
                  <span className="text-center-red font-bold">Got away</span> {g.name} <span className="text-xs text-muted">now with {g.picker}</span>
                </span>
                <span className="font-tabular shrink-0">{g.points.toFixed(1)} pts</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {d.trades.length > 0 && (
        <section>
          <h4 className="font-display text-lg mb-1">Trade ideas</h4>
          <div className="border border-ice-line bg-white divide-y divide-ice-line">
            {d.trades.map((i) => {
              const me = i.a.teamId === d.team.id ? i.a : i.b;
              const them = me === i.a ? i.b : i.a;
              return (
                <div key={`${i.a.gives.id}-${i.b.gives.id}`} className="px-3 py-2 text-sm">
                  Send <strong>{me.gives.name}</strong> ({me.gives.pos}), get <strong>{them.gives.name}</strong> ({them.gives.pos}) from {them.team}
                  <div className="text-xs text-muted">
                    Your lineup +{me.gain.toFixed(2)} pts/gm · theirs +{them.gain.toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <p className="text-xs text-muted">Full league views: Alternate Universe, Playoff Odds, Record Watch, The One That Got Away and Trade Matchmaker (under Tools).</p>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border border-ice-line bg-white px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-widest text-muted">{label}</div>
      <div className="font-display text-2xl leading-tight">{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}
