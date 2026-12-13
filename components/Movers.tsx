"use client";

import { useMemo, useState } from "react";
import RankChip from "@/components/RankChip";
import { TIER_STYLE, type Tier } from "@/lib/tier-style";
import { computeMoves, pickMoves, RANK_CAP, type Cut, type Move } from "@/lib/position-moves";
import type { TierDirectory } from "@/lib/team-makeup";

const f2 = (n: number) => n.toFixed(2);
const PAGE = 40;
const POSITIONS = ["ALL", "C", "LW", "RW", "D"];
const DEPTHS = [30, 60, 0]; // only players who were within this rank at his position in either season (0 = everyone)

export default function Movers({ data }: { data: TierDirectory }) {
  const [dir, setDir] = useState<"up" | "down">("up");
  const [pos, setPos] = useState("ALL");
  const [avail, setAvail] = useState<"all" | "rostered" | "available">("all");
  const [depth, setDepth] = useState(60);
  const [sort, setSort] = useState<"impact" | "spots">("impact");
  const [shown, setShown] = useState(PAGE);

  const cuts = data.tiers.cutoffs as unknown as Record<"F" | "D" | "G", Cut>;
  const moves = useMemo(() => computeMoves(data.players, cuts), [data.players, cuts]);
  const list = useMemo(() => pickMoves(moves, { dir, pos, avail, depth, sort }), [moves, dir, pos, avail, depth, sort]);

  const seg = (on: boolean) => `px-3 py-1.5 text-sm border-r border-ice-line last:border-r-0 ${on ? "bg-rink text-ice" : "bg-white hover:bg-ice-panel"}`;
  const reset = () => setShown(PAGE);

  return (
    <div>
      <p className="text-xs text-muted mb-3 max-w-prose">
        How each skater&apos;s rank at his exact position moved from last season&apos;s average to this season&apos;s average alone. <b>Impact</b> weighs the move by where it happens: LW10 to LW1 counts far more than 168th to 42nd, and ranks below {RANK_CAP}th all count as {RANK_CAP}th. It also counts the tiers crossed, so dropping from Elite to Replacement, or from a starter to a player nobody would roster, hits hard. <b>Spots</b> is the plain number of places moved. Players need a full last season (20+ games) and 10+ games this season. Goalies aren&apos;t included.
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

      <div className="mb-3">
        <a
          href={`/api/cards/risers-fallers?${new URLSearchParams({ pos, avail, depth: String(depth), sort }).toString()}`}
          download="risers-and-fallers.png"
          className="inline-block text-xs uppercase tracking-widest border border-ice-line px-3 py-1.5 text-rink hover:bg-ice-panel"
        >
          Download graphic for the group chat
        </a>
        <span className="ml-2 text-xs text-muted">top 4 risers and fallers with these filters</span>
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
