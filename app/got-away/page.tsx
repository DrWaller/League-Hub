import { getLeagueMeta } from "@/lib/espn";
import { getGotAway } from "@/lib/got-away";
import PlayerPhoto from "@/components/PlayerPhoto";

export const dynamic = "force-dynamic";
export const metadata = { title: "The One That Got Away" };

const day = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" });

export default async function GotAwayPage() {
  const meta = await getLeagueMeta();
  const data = await getGotAway(meta.season).catch(() => null);
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">The One That Got Away</h1>
      <p className="text-muted mb-4 max-w-prose">
        Players one manager dropped who were then picked up by someone else and put to work. Ranked by points scored in games the new team started them.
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
              <div key={`${g.playerId}-${g.pickerId}`} className="flex items-center gap-3 px-3 py-3">
                <span className="w-5 text-center font-display text-muted shrink-0">{g.rank}</span>
                <PlayerPhoto playerId={g.playerId} name={g.name} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">
                    {g.name} <span className="text-xs text-muted">{g.position}</span>
                  </div>
                  <div className="text-xs text-center-red truncate">Dropped by {g.dropper} · {day(g.droppedAt)}</div>
                  <div className="text-xs text-green-700 truncate">
                    {g.stillThere ? "Now on" : "Picked up by"} {g.picker} · {day(g.pickedAt)}
                  </div>
                </div>
                <div className="text-right shrink-0 font-tabular">
                  <div className="font-display text-xl">{g.points.toFixed(1)}</div>
                  <div className="text-[10px] text-muted">
                    {g.started} GP · {g.avg.toFixed(1)}/gm · {g.vor >= 0 ? "+" : ""}
                    {g.vor.toFixed(1)} VOR
                  </div>
                </div>
              </div>
            ))}
          </div>
          <h2 className="font-display text-xl mb-1">Biggest regrets</h2>
          <p className="text-xs text-muted mb-2">Managers ranked by points their dropped players have scored elsewhere.</p>
          <div className="border border-ice-line bg-white divide-y divide-ice-line">
            {data.droppers.map((d) => (
              <div key={d.teamId} className="flex items-center justify-between px-3 py-2.5">
                <span className="font-medium truncate">{d.team}</span>
                <span className="text-sm font-tabular text-muted shrink-0">
                  {d.count} player{d.count === 1 ? "" : "s"} · {d.points.toFixed(1)} pts
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
