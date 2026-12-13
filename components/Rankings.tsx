"use client";

import { useMemo, useState } from "react";
import { TIERS, TIER_STYLE, type Tier } from "@/lib/tier-style";
import RankChip from "@/components/RankChip";
import Movers from "@/components/Movers";
import { positionMoves } from "@/lib/position-moves";
import type { DirPlayer, TierDirectory } from "@/lib/team-makeup";

const f2 = (n: number) => n.toFixed(2);
const PAGE = 50;
const MIN_SEASON_GP = 10; // same minimum as the Team Makeup season rank
const MIN_L30_GP = 5; // same minimum as the hub's L30 tier

type View = "val" | "est" | "avg" | "l30" | "ly";
const VIEWS: { id: View; label: string }[] = [
  { id: "val", label: "Value" },
  { id: "est", label: "Rating" },
  { id: "avg", label: "Season" },
  { id: "l30", label: "L30" },
  { id: "ly", label: "Last yr" },
];
const POSITIONS = ["ALL", "C", "LW", "RW", "D", "G"];
type Cut = { franchise: number; superstar: number; elite: number; depth: number; bench?: number };
type Cuts = Record<"F" | "D" | "G", Cut>;
const tierByCut = (v: number, c: Cut): Tier =>
  v >= c.franchise ? "Superstar" : v >= c.superstar ? "Elite" : v >= c.elite ? "Core" : v >= c.depth ? "Depth" : c.bench != null && v >= c.bench ? "Bench" : "Replacement";

// The number a player is ranked on for each timeframe, or null when he can't be ranked on it (too few games, no full
// last season, or a goalie on a per-start measure). Goalies are on points per team game, so everyone is on fantasy points per game.
function valueFor(p: DirPlayer, view: View, cuts: Cuts): number | null {
  if (view === "val") return p.est === null ? null : p.est - cuts[p.group].depth; // points per game above the starter line
  if (view === "est") return p.est;
  if (view === "ly") return p.goalie ? null : p.priorAvg;
  if (view === "avg") return p.goalie ? p.goalie.perTeamGame : p.avg !== null && p.gp >= MIN_SEASON_GP ? p.avg : null;
  return p.goalie ? null : p.l30 && p.l30.gp >= MIN_L30_GP ? p.l30.avg : null;
}
function tierFor(p: DirPlayer, view: View, v: number, cuts: Cuts): Tier | null {
  if (view === "est" || view === "val") return p.tier;
  return tierByCut(v, cuts[p.group]);
}

// 1 + how many players on the same list have a strictly higher value, so ties share a rank.
function rankIn(sortedDesc: number[], v: number) {
  const i = sortedDesc.findIndex((x) => x <= v);
  return i < 0 ? sortedDesc.length : i + 1;
}

export default function Rankings({ data }: { data: TierDirectory }) {
  const [tab, setTab] = useState<"rank" | "moves">("rank");
  const [view, setView] = useState<View>("val");
  const [pos, setPos] = useState("ALL");
  const [tier, setTier] = useState<Tier | "ALL">("ALL");
  const [avail, setAvail] = useState<"all" | "rostered" | "available">("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);

  const cuts = data.tiers.cutoffs as unknown as Cuts;

  // League-wide ranks for the chosen timeframe, computed on everyone before any filter is applied.
  const ranked = useMemo(() => {
    const rows: { p: DirPlayer; v: number; t: Tier | null }[] = [];
    for (const p of data.players) {
      const v = valueFor(p, view, cuts);
      if (v === null || !Number.isFinite(v)) continue;
      rows.push({ p, v, t: tierFor(p, view, v, cuts) });
    }
    rows.sort((a, b) => b.v - a.v);
    const all = rows.map((r) => r.v);
    const byPos = new Map<string, number[]>();
    for (const r of rows) byPos.set(r.p.pos, [...(byPos.get(r.p.pos) ?? []), r.v]);
    return rows.map((r) => ({ ...r, ovr: rankIn(all, r.v), posRank: rankIn(byPos.get(r.p.pos)!, r.v) }));
  }, [data.players, view, cuts]);

  const moves = useMemo(() => positionMoves(data.players), [data.players]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return ranked.filter(
      (r) =>
        (pos === "ALL" || r.p.pos === pos) &&
        (tier === "ALL" || r.t === tier) &&
        (avail === "all" || (avail === "rostered" ? r.p.owner !== null : r.p.owner === null)) &&
        (!needle || r.p.name.toLowerCase().includes(needle) || r.p.nhl.toLowerCase() === needle || (r.p.owner ?? "").toLowerCase().includes(needle)),
    );
  }, [ranked, pos, tier, avail, q]);

  const seg = (on: boolean) => `px-3 py-1.5 text-sm border-r border-ice-line last:border-r-0 ${on ? "bg-rink text-ice" : "bg-white hover:bg-ice-panel"}`;
  const reset = () => setShown(PAGE);

  return (
    <div>
      <div className="flex border border-ice-line rounded-lg overflow-hidden mb-3 w-fit">
        <button onClick={() => setTab("rank")} className={seg(tab === "rank")}>
          Rankings
        </button>
        <button onClick={() => setTab("moves")} className={seg(tab === "moves")}>
          Risers &amp; Fallers
        </button>
      </div>
      {tab === "moves" ? (
        <Movers data={data} />
      ) : (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        <div className="flex border border-ice-line rounded-lg overflow-hidden">
          {VIEWS.map((v) => (
            <button key={v.id} onClick={() => { setView(v.id); reset(); }} className={seg(view === v.id)}>
              {v.label}
            </button>
          ))}
        </div>
        <div className="flex border border-ice-line rounded-lg overflow-hidden">
          {(["all", "rostered", "available"] as const).map((a) => (
            <button key={a} onClick={() => { setAvail(a); reset(); }} className={seg(avail === a)}>
              {a === "all" ? "All" : a === "rostered" ? "Rostered" : "Available"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-2">
        {POSITIONS.map((x) => (
          <button key={x} onClick={() => { setPos(x); reset(); }} className={`text-xs px-2.5 py-1 rounded-full border ${pos === x ? "bg-rink text-ice border-rink" : "bg-white border-ice-line hover:bg-ice-panel"}`}>
            {x === "ALL" ? "All positions" : x}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {(["ALL", ...TIERS] as (Tier | "ALL")[]).map((t) => {
          const on = tier === t;
          const st = t === "ALL" ? null : TIER_STYLE[t];
          return (
            <button
              key={t}
              onClick={() => { setTier(t); reset(); }}
              className={`text-xs px-2.5 py-1 rounded-full border ${on ? "font-semibold" : "opacity-80"}`}
              style={st ? { background: st.bg, color: st.fg, borderColor: on ? "#0B1F33" : st.bg } : { background: on ? "#0B1F33" : "#FFFFFF", color: on ? "#FFFFFF" : undefined, borderColor: "#CBD6E2" }}
            >
              {t === "ALL" ? "All tiers" : t}
            </button>
          );
        })}
      </div>

      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); reset(); }}
        placeholder="Search player, NHL team or fantasy team"
        className="w-full mb-3 px-3 py-2 text-sm border border-ice-line rounded-lg bg-white"
      />

      <div className="text-xs text-muted mb-2">
        {list.length} player{list.length === 1 ? "" : "s"}
        {view === "val" ? ` · Value = rating minus the starter line for his position group (F ${f2(cuts.F.depth)}, D ${f2(cuts.D.depth)}, G ${f2(cuts.G.depth)}): points per game above what a starter gives you` : ""}
        {view === "avg" ? " · Season needs 10+ games for skaters" : view === "l30" ? " · L30 needs 5+ games, skaters only" : view === "ly" ? " · Last yr needs a full season (20+ games), skaters only" : ""}
      </div>

      <div className="border border-ice-line bg-white rounded-lg overflow-hidden">
        {list.slice(0, shown).map((r, i) => {
          const p = r.p;
          const st = r.t ? TIER_STYLE[r.t] : null;
          const g = p.goalie;
          const mv = moves.get(p.id);
          return (
            <div key={p.id} className={`flex items-center gap-2 px-2.5 py-2 ${i ? "border-t border-ice-line" : ""}`} style={{ borderLeft: `4px solid ${st ? st.bg : "#CBD6E2"}` }}>
              <div className="w-8 shrink-0 text-center">
                <div className="text-base font-bold font-tabular leading-none">{r.ovr}</div>
                <div className="text-[9px] text-muted uppercase tracking-wide">ovr</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className="text-sm font-semibold truncate">{p.name}</span>
                  <span className="shrink-0 text-[11px] text-muted">{p.pos}</span>
                  <RankChip rank={r.posRank} pos={p.pos} title={`Ranked ${r.posRank} among ${p.pos} on this measure`} className="shrink-0" />
                </div>
                <div className="text-[11px] truncate">
                  <span className="text-muted">{p.nhl} · </span>
                  {p.owner ? <span className="text-rink">{p.owner}</span> : <span className="text-green-700 font-semibold">{p.status}</span>}
                  {p.injury ? <span className="text-center-red"> · {p.injury}</span> : null}
                </div>
                <div className="text-[11px] text-muted font-tabular">
                  {p.est === null ? "–" : f2(p.est)} rating · {g ? f2(g.perTeamGame) : p.avg === null ? "–" : f2(p.avg)} season ({p.gp} gp)
                  {!g ? ` · ${p.l30 ? f2(p.l30.avg) : "–"} L30` : ""}
                  {!g && p.priorAvg !== null ? ` · ${f2(p.priorAvg)} last yr` : ""}
                </div>
                {mv ? (
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[9px] uppercase tracking-wide text-muted">Pos rank</span>
                    {mv.last !== null ? <RankChip rank={mv.last} pos={p.pos} title={`Last season: ${mv.last} of ${mv.lastCount} ${p.pos}`} /> : <span className="text-[10px] text-muted">no full last yr</span>}
                    <span className="text-muted text-xs">→</span>
                    {mv.now !== null ? <RankChip rank={mv.now} pos={p.pos} title={`This season: ${mv.now} of ${mv.nowCount} ${p.pos}`} /> : <span className="text-[10px] text-muted">&lt;10 gp</span>}
                    {mv.last !== null && mv.now !== null && mv.last !== mv.now ? (
                      <span className={`text-xs font-bold font-tabular ${mv.last > mv.now ? "text-green-700" : "text-center-red"}`}>
                        {mv.last > mv.now ? "▲" : "▼"}
                        {Math.abs(mv.last - mv.now)}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <div className="shrink-0 w-[74px] text-center">
                <div className="text-base font-bold font-tabular rounded-md py-0.5" style={st ? { background: st.bg, color: r.t === "Superstar" ? "#FFFFFF" : st.fg } : undefined}>
                  {view === "val" ? (r.v >= 0 ? "+" : "−") + f2(Math.abs(r.v)) : f2(r.v)}
                </div>
                <div className="text-[10px] text-muted mt-0.5">{r.t ?? "–"}</div>
              </div>
            </div>
          );
        })}
        {list.length === 0 ? <div className="px-3 py-6 text-sm text-muted text-center">No players match these filters.</div> : null}
      </div>

      {shown < list.length ? (
        <button onClick={() => setShown(shown + PAGE)} className="mt-3 w-full py-2 text-sm border border-ice-line rounded-lg bg-white hover:bg-ice-panel">
          Show more ({list.length - shown} left)
        </button>
      ) : null}
    </div>
      )}
    </div>
  );
}
