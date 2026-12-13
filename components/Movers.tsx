"use client";

import { useMemo, useState } from "react";
import RankChip from "@/components/RankChip";
import { TIER_STYLE, type Tier } from "@/lib/tier-style";
import { tierByCut, tierLevel, type Cut } from "@/lib/position-moves";
import type { DirPlayer, TierDirectory } from "@/lib/team-makeup";

const f2 = (n: number) => n.toFixed(2);
const PAGE = 40;
const MIN_SEASON_GP = 10; // same minimum as the Team Makeup season rank (last season's average already needs 20+ gp)
const POSITIONS = ["ALL", "C", "LW", "RW", "D"];
const DEPTHS = [30, 60, 0]; // only players who were within this rank at his position in either season (0 = everyone)
// Impact weighs a move by where it happens. Ranks are compared on a log scale (halving your rank counts the same
// anywhere, and #2 to #1 counts less than #30 to #15), and any rank below CAP counts as CAP, so a climb from deep in the
// pack to the middle of it is worth little while a climb from LW10 to LW1 is worth a lot.
const CAP = 60;
// Rank alone misses the lines that matter (starter, rosterable), so every tier a player gains or loses adds or
// subtracts TIER_W as well: Elite to Replacement costs 4 tiers, Depth to Bench costs 1.
const TIER_W = 0.5;
const impactOf = (last: number, now: number, tierMove: number) => Math.log((Math.min(last, CAP) + 1) / (Math.min(now, CAP) + 1)) + TIER_W * tierMove;

// 1 + how many on the same list are strictly higher, so ties share a rank.
function rankIn(sortedDesc: number[], v: number) {
  const i = sortedDesc.findIndex((x) => x <= v);
  return i < 0 ? sortedDesc.length : i + 1;
}

interface Move {
  p: DirPlayer;
  last: number;
  now: number;
  change: number; // positive = climbed the position ranks
  impact: number; // positive = climbed, weighted toward the top of the position and for tiers crossed (see impactOf)
  lastTier: Tier;
  nowTier: Tier;
  lastCount: number;
  nowCount: number;
}

export default function Movers({ data }: { data: TierDirectory }) {
  const [dir, setDir] = useState<"up" | "down">("up");
  const [pos, setPos] = useState("ALL");
  const [avail, setAvail] = useState<"all" | "rostered" | "available">("all");
  const [depth, setDepth] = useState(60);
  const [sort, setSort] = useState<"impact" | "spots">("impact");
  const [shown, setShown] = useState(PAGE);

  // Position rank on last season's average vs this season's average alone, among every skater at his exact position
  // (rostered and available). Goalies are left out: their per-start and per-team-game numbers can't be compared.
  const cuts = data.tiers.cutoffs as unknown as Record<"F" | "D" | "G", Cut>;
  const moves = useMemo(() => {
    const skaters = data.players.filter((p) => !p.goalie);
    const lastBy = new Map<string, number[]>();
    const nowBy = new Map<string, number[]>();
    for (const p of skaters) {
      if (p.priorAvg !== null) lastBy.set(p.pos, [...(lastBy.get(p.pos) ?? []), p.priorAvg]);
      if (p.avg !== null && p.gp >= MIN_SEASON_GP) nowBy.set(p.pos, [...(nowBy.get(p.pos) ?? []), p.avg]);
    }
    for (const l of [...lastBy.values(), ...nowBy.values()]) l.sort((a, b) => b - a);
    const out: Move[] = [];
    for (const p of skaters) {
      if (p.priorAvg === null || p.avg === null || p.gp < MIN_SEASON_GP) continue;
      const lastList = lastBy.get(p.pos)!;
      const nowList = nowBy.get(p.pos)!;
      const last = rankIn(lastList, p.priorAvg);
      const now = rankIn(nowList, p.avg);
      const lastTier = tierByCut(p.priorAvg, cuts[p.group]);
      const nowTier = tierByCut(p.avg, cuts[p.group]);
      out.push({ p, last, now, change: last - now, impact: impactOf(last, now, tierLevel(nowTier) - tierLevel(lastTier)), lastTier, nowTier, lastCount: lastList.length, nowCount: nowList.length });
    }
    return out;
  }, [data.players, cuts]);

  const list = useMemo(() => {
    const rows = moves.filter(
      (m) =>
        (pos === "ALL" || m.p.pos === pos) &&
        (avail === "all" || (avail === "rostered" ? m.p.owner !== null : m.p.owner === null)) &&
        (depth === 0 || Math.min(m.last, m.now) <= depth) &&
        (sort === "impact" ? (dir === "up" ? m.impact > 0 : m.impact < 0) : dir === "up" ? m.change > 0 : m.change < 0),
    );
    const key = (m: Move) => (sort === "impact" ? m.impact : m.change);
    return rows.sort((a, b) => (dir === "up" ? key(b) - key(a) : key(a) - key(b)) || a.now - b.now);
  }, [moves, pos, avail, depth, dir, sort]);

  const seg = (on: boolean) => `px-3 py-1.5 text-sm border-r border-ice-line last:border-r-0 ${on ? "bg-rink text-ice" : "bg-white hover:bg-ice-panel"}`;
  const reset = () => setShown(PAGE);

  return (
    <div>
      <p className="text-xs text-muted mb-3 max-w-prose">
        How each skater&apos;s rank at his exact position moved from last season&apos;s average to this season&apos;s average alone. <b>Impact</b> weighs the move by where it happens: LW10 to LW1 counts far more than 168th to 42nd, and ranks below {CAP}th all count as {CAP}th. It also counts the tiers crossed, so dropping from Elite to Replacement, or from a starter to a player nobody would roster, hits hard. <b>Spots</b> is the plain number of places moved. Players need a full last season (20+ games) and 10+ games this season. Goalies aren&apos;t included.
      </p>
      <div className="flex flex-wrap gap-2 mb-2">
        <div className="flex border border-ice-line rounded-lg overflow-hidden">
          <button onClick={() => { setDir("up"); reset(); }} className={seg(dir === "up")}>
            ▲ Risers
          </button>
          <button onClick={() => { setDir("down"); reset(); }} className={seg(dir === "down")}>
            ▼ Fallers
          </button>
        </div>
        <div className="flex border border-ice-line rounded-lg overflow-hidden">
          <button onClick={() => { setSort("impact"); reset(); }} className={seg(sort === "impact")}>
            By impact
          </button>
          <button onClick={() => { setSort("spots"); reset(); }} className={seg(sort === "spots")}>
            By spots
          </button>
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
      <div className="flex flex-wrap items-center gap-1.5 mb-3">
        <span className="text-xs text-muted">Ranked within</span>
        {DEPTHS.map((d) => (
          <button key={d} onClick={() => { setDepth(d); reset(); }} className={`text-xs px-2.5 py-1 rounded-full border ${depth === d ? "bg-rink text-ice border-rink" : "bg-white border-ice-line hover:bg-ice-panel"}`}>
            {d === 0 ? "Everyone" : `Top ${d}`}
          </button>
        ))}
        <span className="text-xs text-muted">in either season</span>
      </div>

      <div className="text-xs text-muted mb-2">
        {list.length} player{list.length === 1 ? "" : "s"}
      </div>

      <div className="border border-ice-line bg-white rounded-lg overflow-hidden">
        {list.slice(0, shown).map((m, i) => {
          const p = m.p;
          const st = p.tier ? TIER_STYLE[p.tier] : null;
          const up = m.change > 0;
          return (
            <div key={p.id} className={`flex items-center gap-2 px-2.5 py-2 ${i ? "border-t border-ice-line" : ""}`} style={{ borderLeft: `4px solid ${st ? st.bg : "#CBD6E2"}` }}>
              <div className={`w-10 shrink-0 text-center ${up ? "text-green-700" : "text-center-red"}`}>
                <div className="text-base font-bold font-tabular leading-none">
                  {up ? "▲" : "▼"}
                  {Math.abs(m.change)}
                </div>
                <div className="text-[9px] uppercase tracking-wide opacity-70">spots</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className="text-sm font-semibold truncate">{p.name}</span>
                  <span className="shrink-0 text-[11px] text-muted">{p.pos}</span>
                </div>
                <div className="text-[11px] truncate">
                  <span className="text-muted">{p.nhl} · </span>
                  {p.owner ? <span className="text-rink">{p.owner}</span> : <span className="text-green-700 font-semibold">{p.status}</span>}
                  {p.injury ? <span className="text-center-red"> · {p.injury}</span> : null}
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <RankChip rank={m.last} pos={p.pos} title={`Last season: ${m.last} of ${m.lastCount} ${p.pos}`} />
                  <span className="text-muted text-xs">→</span>
                  <RankChip rank={m.now} pos={p.pos} title={`This season: ${m.now} of ${m.nowCount} ${p.pos}`} />
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="text-[9px] uppercase tracking-wide text-muted">Tier</span>
                  {([m.lastTier, m.nowTier] as Tier[]).map((tr, k) => (
                    <span key={k} className="contents">
                      {k ? <span className="text-muted text-xs">→</span> : null}
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-sm" style={{ background: TIER_STYLE[tr].bg, color: tr === "Superstar" ? "#FFFFFF" : TIER_STYLE[tr].fg }}>
                        {tr}
                      </span>
                    </span>
                  ))}
                </div>
                <div className="text-[11px] text-muted font-tabular mt-0.5">
                  {f2(p.priorAvg!)} last yr → {f2(p.avg!)} this season ({p.gp} gp) · <b className={m.impact >= 0 ? "text-green-700" : "text-center-red"}>impact {m.impact >= 0 ? "+" : "−"}{Math.abs(m.impact).toFixed(1)}</b>
                </div>
              </div>
              <div className="shrink-0 w-[74px] text-center">
                {st ? (
                  <div className="text-xs font-semibold rounded-md py-1" style={{ background: st.bg, color: p.tier === "Superstar" ? "#FFFFFF" : st.fg }}>
                    {p.tier}
                  </div>
                ) : null}
                <div className="text-[10px] text-muted mt-0.5">{p.est === null ? "" : `${f2(p.est)} rating`}</div>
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
  );
}
