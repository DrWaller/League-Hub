"use client";

import { useState } from "react";
import TeamLogo from "@/components/TeamLogo";

export interface AltTeam {
  id: number;
  name: string;
  logo?: string;
  rec: string; // real record, "6-5"
  realRank: number;
  fairRank: number;
  avgWins: string; // "3.6"
  luck: number;
}
export interface AltCell {
  wins: number;
  label: string; // "7" or "6.5"
  rec: string; // "7-4"
  bg: string; // heat colour
}

// Phone-first view of the alternate-universe grid: pick a team, see its record on every schedule as a bar list
// (its real schedule in gold), and a compact logo-by-logo heat map underneath where a tap on a row selects it.
export default function AltGrid({ teams, cells, games }: { teams: AltTeam[]; cells: Record<number, Record<number, AltCell>>; games: number }) {
  const [sel, setSel] = useState<number>(teams[0]?.id);
  const t = teams.find((x) => x.id === sel) ?? teams[0];
  if (!t) return null;
  const by = new Map(teams.map((x) => [x.id, x]));
  const mine = cells[t.id] ?? {};
  const list = teams.map((o) => ({ o, c: mine[o.id] })).filter((x) => x.c).sort((a, b) => b.c.wins - a.c.wins || a.o.fairRank - b.o.fairRank);
  const best = list[0];
  const worst = list[list.length - 1];
  const luckTxt = t.luck > 0.05 ? `+${t.luck.toFixed(1)} wins lucky` : t.luck < -0.05 ? `${t.luck.toFixed(1).replace("-", "−")} wins unlucky` : "right on fair";
  const luckCls = t.luck > 0.05 ? "text-green-700" : t.luck < -0.05 ? "text-center-red" : "text-muted";

  return (
    <div className="mb-8">
      {/* team picker */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1">
        {teams.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setSel(x.id)}
            aria-label={x.name}
            aria-pressed={x.id === t.id}
            className={`shrink-0 rounded-md p-1 border-2 transition ${x.id === t.id ? "border-gold bg-ice-panel" : "border-transparent opacity-60"}`}
          >
            <TeamLogo url={x.logo} name={x.name} size={36} />
          </button>
        ))}
      </div>

      {/* selected team */}
      <div className="border border-ice-line bg-white mb-3">
        <div className="flex items-center gap-3 px-3 py-3 border-b border-ice-line">
          <TeamLogo url={t.logo} name={t.name} size={44} />
          <div className="min-w-0 flex-1">
            <div className="font-display text-lg leading-tight">{t.name}</div>
            <div className="text-xs text-muted font-tabular">
              Real {t.rec} (#{t.realRank}) · fair {t.avgWins} wins (#{t.fairRank})
            </div>
          </div>
          <div className={`text-xs font-bold font-tabular text-right shrink-0 ${luckCls}`}>{luckTxt}</div>
        </div>
        {best && worst && (
          <p className="px-3 py-2 text-xs text-muted border-b border-ice-line">
            Best on <b className="text-rink">{best.o.id === t.id ? "his own" : `${best.o.name}'s`}</b> schedule ({best.c.rec}), worst on <b className="text-rink">{worst.o.id === t.id ? "his own" : `${worst.o.name}'s`}</b> ({worst.c.rec}).
          </p>
        )}
        <div className="divide-y divide-ice-line">
          {list.map(({ o, c }) => {
            const real = o.id === t.id;
            const w = games ? Math.max(4, (c.wins / games) * 100) : 4;
            return (
              <div key={o.id} className={`flex items-center gap-2.5 px-3 py-1.5 ${real ? "bg-gold/15" : ""}`}>
                <TeamLogo url={o.logo} name={o.name} size={26} />
                <div className="w-[34%] min-w-0">
                  <div className="text-xs truncate leading-tight">{o.name}</div>
                  <div className="text-[10px] text-muted leading-tight">{real ? "real schedule" : "schedule"}</div>
                </div>
                <div className="flex-1 h-4 rounded-sm bg-ice-panel overflow-hidden">
                  <div className="h-full rounded-sm" style={{ width: `${w}%`, background: real ? "#C9A227" : c.bg.replace(/[\d.]+\)$/, "0.85)") }} />
                </div>
                <div className="w-14 text-right font-tabular text-sm font-semibold">
                  {c.label}
                  <span className="text-[10px] text-muted font-normal"> ({c.rec})</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* compact heat map: logos on both axes, tap a row to select */}
      <div className="border border-ice-line bg-white p-2">
        <div className="text-[10px] uppercase tracking-widest text-muted mb-1">All schedules · rows are teams, columns are whose schedule</div>
        <div className="grid items-center gap-px" style={{ gridTemplateColumns: `28px repeat(${teams.length}, minmax(0,1fr)) 30px` }}>
          <div />
          {teams.map((c) => (
            <div key={c.id} className="flex justify-center pb-1">
              <TeamLogo url={c.logo} name={c.name} size={22} />
            </div>
          ))}
          <div className="text-[9px] text-muted text-center pb-1">avg</div>
          {teams.map((r) => (
            <div key={r.id} className="contents">
              <button type="button" onClick={() => setSel(r.id)} aria-label={`Show ${r.name}`} className={`flex justify-center py-0.5 rounded-sm ${r.id === t.id ? "bg-gold/40" : ""}`}>
                <TeamLogo url={r.logo} name={r.name} size={22} />
              </button>
              {teams.map((c) => {
                const cell = cells[r.id]?.[c.id];
                const self = c.id === r.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSel(r.id)}
                    title={`${r.name} on ${by.get(c.id)?.name}'s schedule: ${cell?.rec ?? ""}`}
                    className={`text-center text-[11px] font-tabular py-1.5 ${self ? "font-bold ring-2 ring-rink ring-inset" : ""} ${r.id === t.id && !self ? "ring-1 ring-gold ring-inset" : ""}`}
                    style={{ background: cell?.bg }}
                  >
                    {cell?.label}
                  </button>
                );
              })}
              <div className="text-center text-[11px] font-tabular font-semibold">{r.avgWins}</div>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-muted mt-1.5">Numbers are wins. The dark outlined diagonal is each team&apos;s real record. Green is better than average, red is worse.</p>
      </div>
    </div>
  );
}
