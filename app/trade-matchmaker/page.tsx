import Link from "next/link";
import { getMatchmaker, type TradeIdea } from "@/lib/trade-matchmaker";
import { getTeamLogos } from "@/lib/content";
import TeamLogo from "@/components/TeamLogo";
import PlayerPhoto from "@/components/PlayerPhoto";
import { TIER_STYLE } from "@/lib/tier-style";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trade Matchmaker" };

function Side({ s, logos }: { s: TradeIdea["a"]; logos: Record<number, string> }) {
  const p = s.gives;
  const t = p.tier ? TIER_STYLE[p.tier] : null;
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1.5 text-xs text-muted mb-1.5 min-w-0">
        <TeamLogo url={logos[s.teamId]} name={s.team} size={18} />
        <span className="truncate">{s.team} sends</span>
      </div>
      <div className="flex items-center gap-2 min-w-0">
        <PlayerPhoto playerId={p.id} name={p.name} size={40} />
        <div className="min-w-0">
          <div className="font-medium truncate">{p.name}</div>
          <div className="text-xs text-muted truncate">
            {p.nhl} · {p.pos}
            {t && p.tier ? (
              <span className="ml-1.5 px-1.5 rounded text-[10px] font-bold" style={{ background: t.bg, color: p.tier === "Superstar" ? "#fff" : t.fg }}>
                {p.tier}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      <div className="text-[11px] text-green-700 font-bold mt-1.5">
        Lineup {s.gain >= 0 ? "+" : ""}{s.gain.toFixed(2)} pts/gm if done
      </div>
    </div>
  );
}

export default async function TradeMatchmakerPage({ searchParams }: { searchParams: { team?: string } }) {
  const [data, logos] = await Promise.all([getMatchmaker().catch(() => null), getTeamLogos()]);
  const team = Number(searchParams?.team) || null;
  const ideas = data ? data.ideas.filter((i) => !team || i.a.teamId === team || i.b.teamId === team).slice(0, team ? 15 : 12) : [];
  const chip = "px-3 py-1 text-xs rounded-full transition";
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Trade Matchmaker</h1>
      <p className="text-muted mb-4 max-w-prose">
        One-for-one swaps that make both lineups better and are close to even on value. Each gain is the change in a team&apos;s lineup value (points per game over the starter line) if it did the deal, using the same
        lineup slots and ratings as Team Makeup. Just ideas: injuries, schedules and who you actually like are up to you.
      </p>
      {!data ? (
        <p className="text-muted">Couldn&apos;t load rosters from ESPN right now.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5 mb-4">
            <Link href="/trade-matchmaker" className={`${chip} ${!team ? "bg-rink text-ice" : "bg-ice-panel text-muted hover:text-rink"}`}>
              League-wide
            </Link>
            {data.teams.map((t) => (
              <Link key={t.id} href={`/trade-matchmaker?team=${t.id}`} className={`${chip} ${team === t.id ? "bg-rink text-ice" : "bg-ice-panel text-muted hover:text-rink"}`}>
                {t.name}
              </Link>
            ))}
          </div>
          {ideas.length === 0 ? (
            <p className="text-muted">No swap helps both sides by enough right now.</p>
          ) : (
            <div className="space-y-3">
              {ideas.map((i, n) => (
                <div key={`${i.a.gives.id}-${i.b.gives.id}`} className="border border-ice-line bg-white p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] uppercase tracking-widest text-muted">Idea {n + 1}</span>
                    <span className="text-[10px] text-muted">Value gap {i.gap.toFixed(2)}</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Side s={i.a} logos={logos} />
                    <span className="text-muted pt-9 shrink-0">⇄</span>
                    <Side s={i.b} logos={logos} />
                  </div>
                  <div className="text-xs text-muted mt-2">
                    {i.a.team} gets {i.b.gives.name} (+{i.a.gain.toFixed(2)}) · {i.b.team} gets {i.a.gives.name} (+{i.b.gain.toFixed(2)})
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
