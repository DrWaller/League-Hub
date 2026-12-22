"use client";

import { useEffect, useState } from "react";
import PlayerPhoto from "@/components/PlayerPhoto";
import TeamLogo from "@/components/TeamLogo";
import RankChip from "@/components/RankChip";
import { TIERS, TIER_STYLE, type Tier } from "@/lib/tier-style";
import type { MakeupPlayer, Signal, TeamMakeup as Data } from "@/lib/team-makeup";

const KEY = "pickups-team"; // the same "my team" the pickup tool remembers
const GROUP_LABEL = { F: "Forwards", D: "Defence", G: "Goalies" } as const;
const f2 = (n: number) => n.toFixed(2);
const SIGNAL_STYLE: Record<Signal, string> = {
  "Build around": "bg-rink text-ice",
  Keep: "border border-ice-line text-rink",
  Watch: "bg-gold/25 text-rink font-semibold",
  "Drop candidate": "bg-center-red text-white font-semibold",
  IR: "border border-ice-line text-muted",
  Unrated: "border border-ice-line text-muted",
};

// Letter grade colour: A green, B blue, C grey, D amber, F red (the +/- doesn't change it).
const GRADE_COLOR: Record<string, string> = { A: "#26864A", B: "#1B6FB5", C: "#7C8794", D: "#C98A2B", F: "#C41E3A" };
const gradeColor = (grade: string) => GRADE_COLOR[grade[0]?.toUpperCase()] ?? "#7C8794";

function GradeChip({ grade, size = "md" }: { grade: string; size?: "md" | "lg" }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md font-display text-white shrink-0 ${size === "lg" ? "w-14 h-14 text-3xl" : "w-10 h-10 text-xl"}`}
      style={{ background: gradeColor(grade) }}
    >
      {grade}
    </span>
  );
}

// 0-100 bar with a tick at 50 (league average).
function RatingBar({ value, color }: { value: number; color: string }) {
  const w = Math.max(2, Math.min(100, value));
  return (
    <div className="relative h-2 rounded-full bg-ice-panel overflow-hidden">
      <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${w}%`, background: color }} />
      <div className="absolute inset-y-0 left-1/2 w-px bg-board/40" />
    </div>
  );
}

function GroupPill({ label, value }: { label: string; value: number }) {
  const hi = value >= 60;
  const lo = value <= 40;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-tabular ${
        hi ? "bg-green-100 text-green-800" : lo ? "bg-red-100 text-center-red" : "bg-ice-panel text-muted"
      }`}
    >
      <span className="font-semibold">{label}</span> {value}
    </span>
  );
}

function Badge({ tier, small }: { tier: Tier | null; small?: boolean }) {
  if (!tier) return <span className={`inline-block px-1.5 py-0.5 text-xs text-muted border border-ice-line ${small ? "" : "w-[74px] text-center"}`}>–</span>;
  const s = TIER_STYLE[tier];
  return (
    <span className={`inline-block px-1.5 py-0.5 text-xs font-semibold ${small ? "" : "w-[74px] text-center"}`} style={{ background: s.bg, color: s.fg }}>
      {tier}
    </span>
  );
}

// One stat on a player row: label, number, games, and a fixed-height slot underneath for a rank chip or badge so
// every tile lines up. The rating tile is filled with the player's tier colour.
function Tile({ label, value, sub, below, fill, arrow, title }: { label: string; value: string; sub?: string; below?: React.ReactNode; fill?: { bg: string; fg: string } | null; arrow?: "up" | "down" | null; title?: string }) {
  return (
    <div className="rounded-md px-1.5 py-1.5 text-center min-w-0" style={fill ? { background: fill.bg, color: fill.fg } : undefined} title={title}>
      <div className={`text-[10px] uppercase tracking-wide ${fill ? "opacity-80" : "text-muted"}`}>{label}</div>
      <div className="text-lg font-bold font-tabular leading-tight">
        {value}
        {arrow === "up" ? <span className="text-green-700 text-sm"> ↑</span> : arrow === "down" ? <span className="text-center-red text-sm"> ↓</span> : null}
      </div>
      <div className={`text-[10px] font-tabular h-3 ${fill ? "opacity-80" : "text-muted"}`}>{sub ?? ""}</div>
      <div className="mt-1 h-5 flex items-center justify-center">{below}</div>
    </div>
  );
}

function Row({ p }: { p: MakeupPlayer }) {
  const accent = p.tier ? TIER_STYLE[p.tier].bg : "#CBD6E2";
  const g = p.goalie;
  const fill = p.tier ? { bg: TIER_STYLE[p.tier].bg, fg: p.tier === "Superstar" ? "#FFFFFF" : TIER_STYLE[p.tier].fg } : null;
  const posChip =
    p.posRank !== null ? <RankChip rank={p.posRank} pos={p.pos} title={`Rating rank: ${p.posRank} of ${p.posCount} ${p.pos} in the league (rostered and available)`} /> : null;
  return (
    <div className={`pl-3 pr-3 py-3 border-l-4 ${p.slot === "IR" ? "opacity-70" : ""} ${p.signal === "Drop candidate" ? "bg-center-red/5" : ""}`} style={{ borderLeftColor: accent }}>
      <div className="flex items-center gap-3">
        <PlayerPhoto playerId={p.id} name={p.name} size={44} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate">{p.name}</div>
          <div className="text-xs text-muted truncate">
            {p.nhl} · {p.pos}
            {p.slot !== "Lineup" ? ` · ${p.slot}` : ""}
            {p.injury ? <span className="text-center-red"> · {p.injury}</span> : null}
          </div>
        </div>
        <Badge tier={p.tier} />
      </div>

      {g ? (
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          <Tile label="Projected" value={`≈${g.pace}`} sub="pts" fill={fill} below={posChip} title="His points so far plus his team's games left at his per-team-game rate" />
          <Tile label="Per team gm" value={f2(g.perTeamGame)} sub={`${g.gamesLeft} left`} />
          <Tile label="Per start" value={f2(g.perStart)} sub="quality" />
          <Tile label="Starts" value={`${Math.round(g.share * 100)}%`} sub={g.starts !== null && g.teamGames !== null ? `${g.starts} of ${g.teamGames}` : ""} />
        </div>
      ) : (
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          <Tile label="Rating" value={p.est === null ? "–" : f2(p.est)} sub="this + last yr" fill={fill} below={posChip} title="This season's average pulled toward last season's" />
          <Tile
            label="Season"
            value={p.avg === null ? "–" : f2(p.avg)}
            sub={`${p.gp} gp`}
            below={p.seasonRank !== null ? <RankChip rank={p.seasonRank} pos={p.pos} title={`Ranked ${p.seasonRank} of ${p.seasonCount} ${p.pos} on this season's average alone (10+ games), rostered and available`} /> : null}
          />
          <Tile
            label="L30"
            value={p.l30 ? f2(p.l30.avg) : "–"}
            sub={p.l30 ? `${p.l30.gp} gp` : ""}
            arrow={p.trend}
            below={p.form ? <Badge tier={p.form} small /> : null}
            title="Last 30 days, with the tier that form would be"
          />
          <Tile
            label="Last yr"
            value={p.priorAvg === null ? "–" : f2(p.priorAvg)}
            sub={p.priorAvg === null ? "" : "20+ gp"}
            below={p.lastRank !== null ? <RankChip rank={p.lastRank} pos={p.pos} title={`Ranked ${p.lastRank} of ${p.lastCount} ${p.pos} on last season's average (20+ games), among today's rostered and available players`} /> : null}
          />
        </div>
      )}
      {g && p.injury ? <div className="mt-1.5 text-xs text-muted">Tier held while injured</div> : null}

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <span className={`px-1.5 py-0.5 ${SIGNAL_STYLE[p.signal]}`}>{p.signal}</span>
        <span className="text-muted">{p.why}</span>
      </div>
      {p.better ? (
        <div className="mt-1.5 text-xs flex flex-wrap items-center gap-x-1.5">
          <span className="text-muted">Available:</span> <span className="font-semibold">{p.better.name}</span> <span className="text-muted">({p.better.team})</span> <Badge tier={p.better.tier} small />{" "}
          <span className="text-muted font-tabular">{f2(p.better.est)} rating</span>
        </div>
      ) : null}
    </div>
  );
}

export default function TeamMakeup({ data, selected, logos }: { data: Data; selected: number | null; logos: Record<number, string> }) {
  const [id, setId] = useState<number | null>(selected);

  useEffect(() => {
    try {
      if (selected) localStorage.setItem(KEY, String(selected));
      else {
        const saved = Number(localStorage.getItem(KEY));
        if (saved && data.teams.some((t) => t.id === saved)) setId(saved);
      }
    } catch {
      /* private mode: fine */
    }
  }, [selected, data.teams]);

  const team = data.teams.find((t) => t.id === id) ?? null;
  const c = data.tiers.cutoffs;
  const basis =
    data.tiers.basis === "last season"
      ? `set from last season's final results (this season has ${data.tiers.gamesPlayed} games so far; they switch to this season at 20)`
      : `set from this season at the ${[0, 20, 40, 60][data.tiers.checkpoint]}-game checkpoint, then frozen until the next one`;

  const pick = (t: number) => {
    setId(t);
    try {
      localStorage.setItem(KEY, String(t));
      history.replaceState(null, "", `/team-makeup?team=${t}`);
    } catch {
      /* ignore */
    }
  };

  return (
    <div>
      <section className="mb-6">
        <h2 className="font-display text-xl mb-1">The cutoffs</h2>
        <p className="text-xs text-muted mb-2">Average fantasy points per game, {basis}. Goalies are on points per team game (points per start × share of starts), with the full-season total underneath ({data.seasonGames} games).</p>
        <div className="border border-ice-line bg-white overflow-x-auto">
          <table className="w-full text-sm font-tabular">
            <thead>
              <tr className="text-muted text-xs border-b border-ice-line">
                <th className="text-left px-3 py-2"></th>
                {[...TIERS].reverse().map((t) => (
                  <th key={t} className="px-2 py-2 text-center">
                    <Badge tier={t} small />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(["F", "D", "G"] as const).map((g) => (
                <tr key={g} className="border-b border-ice-line last:border-0">
                  <td className="px-3 py-2 font-semibold">{GROUP_LABEL[g]}</td>
                  <td className="text-center text-muted">{c[g].bench != null ? `under ${f2(c[g].bench)}` : "—"}</td>
                  {(["bench", "depth", "elite", "superstar", "franchise"] as const).map((k) => (
                    <td key={k} className="text-center">
                      {c[g][k] != null ? `${f2(c[g][k]!)}+` : "—"}
                      {g === "G" && c[g][k] != null ? <div className="text-[10px] text-muted">≈ {Math.round(c[g][k]! * data.seasonGames)} pts</div> : null}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="font-display text-xl mb-1">Team ratings</h2>
        <p className="text-xs text-muted mb-2">
          Each roster graded against the other teams (50 = league average). A team&apos;s starters are its best players at each position for the league&apos;s lineup slots, whatever ESPN shows in the lineup today;
          injured reserve doesn&apos;t count. Each starter is worth his rating minus the starter line for his position, so a star counts for the points he scores and a starter below the line counts against the team. Bench depth adds a little: each good bench player (Bench tier or better, up to the league's bench spots) counts for 30% of his points over the Bench line. Position
          columns use the same scale, so you can see where a team is strong and where it&apos;s thin.
        </p>
        <ol className="border border-ice-line bg-white divide-y divide-ice-line">
          {[...data.teams]
            .filter((t) => t.rating)
            .sort((a, b) => a.rating!.rank - b.rating!.rank)
            .map((t) => {
              const r = t.rating!;
              return (
                <li key={t.id}>
                  <button
                    onClick={() => pick(t.id)}
                    className={`w-full text-left px-3 py-3 hover:bg-ice-panel/60 ${t.id === id ? "bg-ice-panel" : ""}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-center font-display text-muted shrink-0">{r.rank}</span>
                      <TeamLogo url={logos[t.id]} name={t.name} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className={`truncate ${t.id === id ? "font-semibold" : "font-medium"}`}>{t.name}</span>
                          <span className="text-xs text-muted font-tabular shrink-0">{r.rating}</span>
                        </div>
                        <div className="mt-1.5">
                          <RatingBar value={r.rating} color={gradeColor(r.grade)} />
                        </div>
                      </div>
                      <GradeChip grade={r.grade} />
                    </div>
                    <div className="mt-2 pl-8 flex gap-1.5">
                      {(["F", "D", "G"] as const).map((g) => (
                        <GroupPill key={g} label={g} value={r.groups[g]} />
                      ))}
                    </div>
                  </button>
                </li>
              );
            })}
        </ol>
      </section>

      <section className="mb-8">
        <h2 className="font-display text-xl mb-1">All teams</h2>
        <p className="text-xs text-muted mb-2">Each bar is a roster split by tier, best on the left (injured reserve not counted). Tap a team for its players.</p>
        <ul className="border border-ice-line bg-white divide-y divide-ice-line">
          {data.teams.map((t) => (
            <li key={t.id}>
              <button onClick={() => pick(t.id)} className={`w-full text-left px-3 py-3 hover:bg-ice-panel/60 ${t.id === id ? "bg-ice-panel" : ""}`}>
                <div className="flex items-center gap-2.5 mb-2">
                  <TeamLogo url={logos[t.id]} name={t.name} size={28} />
                  <span className={`truncate ${t.id === id ? "font-semibold" : "font-medium"}`}>{t.name}</span>
                </div>
                <div className="flex h-7 rounded-md overflow-hidden gap-px bg-white">
                  {TIERS.filter((k) => t.counts[k] > 0).map((k) => (
                    <div
                      key={k}
                      className="flex items-center justify-center text-xs font-semibold font-tabular"
                      style={{ flex: t.counts[k], background: TIER_STYLE[k].bg, color: TIER_STYLE[k].fg }}
                      title={`${t.counts[k]} ${k}`}
                    >
                      {t.counts[k]}
                    </div>
                  ))}
                </div>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {TIERS.map((t) => (
            <span key={t} className="inline-flex items-center gap-1">
              <span className="inline-block w-3 h-3" style={{ background: TIER_STYLE[t].bg }} /> {t}
            </span>
          ))}
        </p>
      </section>

      {!team ? (
        <p className="text-muted">Pick a team above to see its players.</p>
      ) : (
        <section>
          <div className="bg-rink text-ice rounded-md p-4 mb-4 flex items-center gap-4">
            <div className="rounded-md bg-white/10 p-1.5 shrink-0">
              <TeamLogo url={logos[team.id]} name={team.name} size={56} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-2xl leading-tight">{team.name}</h2>
              {team.rating ? (
                <>
                  <p className="text-xs text-ice/70 font-tabular mt-0.5">
                    #{team.rating.rank} of {data.teams.length} · rating {team.rating.rating}
                  </p>
                  <div className="mt-2 flex gap-1.5">
                    {(["F", "D", "G"] as const).map((g) => (
                      <GroupPill key={g} label={g} value={team.rating!.groups[g]} />
                    ))}
                  </div>
                </>
              ) : null}
            </div>
            {team.rating ? <GradeChip grade={team.rating.grade} size="lg" /> : null}
          </div>
          {team.rating ? <p className="text-xs text-muted mb-4">{team.rating.note}</p> : null}
          {(["F", "D", "G"] as const).map((g) => {
            const list = team.players.filter((p) => p.group === g);
            if (list.length === 0) return null;
            return (
              <div key={g} className="mb-6">
                <h3 className="font-display text-lg mb-1">{GROUP_LABEL[g]} <span className="text-sm text-muted font-sans">· {list.length}</span></h3>
                <div className="border border-ice-line bg-white divide-y divide-ice-line">
                  {list.map((p) => (
                    <Row key={p.id} p={p} />
                  ))}
                </div>
              </div>
            );
          })}
          <details className="text-xs text-muted max-w-prose border border-ice-line bg-white rounded-md px-3 py-2">
            <summary className="cursor-pointer font-semibold text-rink">How to read these numbers</summary>
            <ul className="mt-2 space-y-1.5 list-disc pl-4">
              <li>
                <b>Rating</b> is his average this season pulled toward last season&apos;s, so a few games don&apos;t swing it. The chip under it is his rank among every player at his exact position, owned or available.
              </li>
              <li>
                <b>Season</b> and <b>Last yr</b> are those averages alone, each with its own position rank (Season needs 10+ games, Last yr 20+; skaters only).
              </li>
              <li>
                <b>L30</b> is his last 30 days against the same cutoffs. The small badge is the tier that form would be, and an arrow means it&apos;s a tier or more away from his rating.
              </li>
              <li>
                <b>Rank chips:</b> solid gold is top 3, navy with gold is top 10, grey is everyone else. The star marks the best at his position.
              </li>
              <li>
                <b>Signals:</b> Build around is Core and above, Keep is Depth or Bench, and Drop candidate is Replacement with no recent surge. Watch means rating and recent form disagree. &quot;Available&quot; names the best free agent at his position who rates above him.
              </li>
              <li>
                <b>Goalies</b> are rated on points per team game: points per start (quality) times his share of his team&apos;s starts (security). The projection is his points so far plus his team&apos;s real games left at that rate, with his start share pulled toward last season&apos;s and capped. A hurt goalie keeps his season share so his tier holds.
              </li>
            </ul>
          </details>
        </section>
      )}
    </div>
  );
}
