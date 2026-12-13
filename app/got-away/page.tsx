import { getLeagueMeta } from "@/lib/espn";
import { getGotAway } from "@/lib/got-away";
import PlayerPhoto from "@/components/PlayerPhoto";
import TeamLogo from "@/components/TeamLogo";
import { getTeamLogos } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata = { title: "The One That Got Away" };

const day = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" });

export default async function GotAwayPage() {
  const meta = await getLeagueMeta();
  const [data, logos] = await Promise.all([getGotAway(meta.season).catch(() => null), getTeamLogos().catch(() => ({} as Record<number, string>))]);
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">The One That Got Away</h1>
      <p className="text-muted mb-4 max-w-prose">
        Each player was dropped by one manager, then picked up by a different team. The big number is how many points he has scored above what a typical starter at his position scores, in games his new team started him. Players averaging below the starter line don\u2019t count.
      </p>
      {!data || data.list.length === 0 ? (
        <p className="text-muted">Nothing yet: no dropped player has been picked up and started by another team (or the pickup tracking hasn&apos;t synced).</p>
      ) : (
        <>
          <a href="/api/cards/got-away" download="one-that-got-away.png" className="inline-block text-xs uppercase tracking-widest border border-ice-line px-3 py-1.5 text-rink hover:bg-ice-panel mb-5">
            Download graphic
          </a>
          <div className="border border-ice-line bg-white divide-y divide-ice-line mb-6">
            {data.list.slice(0, 30).map((g) => (
              <div key={`${g.playerId}-${g.pickerId}`} className="px-3 py-3">
                <div className="flex items-center gap-3">
                  <span className="w-5 text-center font-display text-muted shrink-0">{g.rank}</span>
                  <PlayerPhoto playerId={g.playerId} name={g.name} size={44} />
                  <div className="min-w-0 flex-1 font-medium leading-tight">
                    {g.name} <span className="text-xs text-muted">{g.position}</span>
                  </div>
                  <div className="text-right shrink-0"><div className="font-display text-2xl font-tabular text-green-700 leading-none">+{g.edge.toFixed(1)}</div><div className="text-[9px] tracking-widest text-muted mt-0.5">ABOVE STARTER</div></div>
                </div>
                <div className="mt-2 pl-8 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="w-[4.5rem] shrink-0 text-center rounded bg-center-red text-white text-[10px] font-bold tracking-widest py-0.5">DROPPED</span>
                    <TeamLogo url={logos[g.dropperId]} name={g.dropper} size={20} />
                    <span className="font-medium">{g.dropper}</span>
                    <span className="text-xs text-muted">{day(g.droppedAt)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="w-[4.5rem] shrink-0 text-center rounded bg-green-700 text-white text-[10px] font-bold tracking-widest py-0.5">{g.stillThere ? "NOW ON" : "PICKED UP"}</span>
                    <TeamLogo url={logos[g.pickerId]} name={g.picker} size={20} />
                    <span className="font-medium">{g.picker}</span>
                    <span className="text-xs text-muted">{day(g.pickedAt)}</span>
                  </div>
                  <div className="text-xs text-muted font-tabular">
                    {g.started} games started · {g.points.toFixed(1)} pts total · {g.avg.toFixed(1)} pts/gm vs {g.line.toFixed(2)} starter line
                  </div>
                </div>
              </div>
            ))}
          </div>
          <h2 className="font-display text-xl mb-1">Biggest regrets</h2>
          <p className="text-xs text-muted mb-2">Managers ranked by how far above a starter their dropped players have scored elsewhere.</p>
          <div className="border border-ice-line bg-white divide-y divide-ice-line">
            {data.droppers.map((d) => (
              <div key={d.teamId} className="flex items-center justify-between px-3 py-2.5">
                <span className="font-medium truncate">{d.team}</span>
                <span className="text-sm font-tabular text-muted shrink-0">
                  {d.count} player{d.count === 1 ? "" : "s"} · +{d.points.toFixed(1)} above starter
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
