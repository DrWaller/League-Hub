import Link from "next/link";
import { getDraftSheet } from "@/lib/draft-sheet";
import { TIER_STYLE } from "@/lib/tier-style";
import PlayerPhoto from "@/components/PlayerPhoto";

export const dynamic = "force-dynamic";
export const metadata = { title: "2027 Draft Cheat Sheet" };

const POSITIONS = ["ALL", "C", "LW", "RW", "D", "G"];

export default async function DraftSheetPage({ searchParams }: { searchParams: { pos?: string; n?: string; free?: string } }) {
  const data = await getDraftSheet().catch(() => null);
  const pos = POSITIONS.includes((searchParams?.pos ?? "").toUpperCase()) ? (searchParams!.pos as string).toUpperCase() : "ALL";
  const n = [50, 100, 200, 300].includes(Number(searchParams?.n)) ? Number(searchParams.n) : 100;
  const freeOnly = searchParams?.free === "1";
  const href = (p: string, nn = n, f = freeOnly) => `/draft-sheet?pos=${p}&n=${nn}${f ? "&free=1" : ""}`;
  const chip = "px-3 py-1 text-xs rounded-full transition";
  const on = "bg-rink text-ice";
  const off = "bg-ice-panel text-muted hover:text-rink";

  if (!data) {
    return (
      <div>
        <h1 className="font-display text-3xl mb-1">2027 Draft Cheat Sheet</h1>
        <p className="text-muted">Couldn&apos;t load players from ESPN right now.</p>
      </div>
    );
  }
  const list = data.players.filter((p) => (pos === "ALL" || p.pos === pos) && (!freeOnly || p.status !== "Rostered")).slice(0, n);
  let lastRound = 0;
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">2027 Draft Cheat Sheet</h1>
      <p className="text-muted mb-4 max-w-prose">
        Every player ranked by Value (this season&apos;s blended rating minus the starter line), cut into rounds for a {data.teams}-team draft. Beside each is where your league actually took him in recent drafts
        {data.seasonsUsed.length ? ` (${data.seasonsUsed.slice(0, 3).join(", ")})` : ""}. <strong className="text-green-700">Bargain</strong> means the league has usually taken him later than his Value rank; <strong className="text-center-red">Reach</strong> means earlier.
      </p>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {POSITIONS.map((p) => (
          <Link key={p} href={href(p)} className={`${chip} ${pos === p ? on : off}`}>
            {p === "ALL" ? "All" : p}
          </Link>
        ))}
        <span className="w-2" />
        {[50, 100, 200, 300].map((x) => (
          <Link key={x} href={href(pos, x)} className={`${chip} ${n === x ? on : off}`}>
            Top {x}
          </Link>
        ))}
        <span className="w-2" />
        <Link href={href(pos, n, !freeOnly)} className={`${chip} ${freeOnly ? on : off}`}>
          Not on a roster
        </Link>
      </div>
      <p className="text-[11px] text-muted mb-3">Ranks and rounds are always overall, even when a position is filtered.</p>
      <div className="border border-ice-line bg-white">
        {list.map((p) => {
          const head = pos === "ALL" && p.round !== lastRound;
          lastRound = p.round;
          const t = p.tier ? TIER_STYLE[p.tier] : null;
          const edge = p.edge;
          return (
            <div key={p.id}>
              {head && <div className="px-3 py-1 bg-rink text-ice font-display tracking-widest text-sm">ROUND {p.round}</div>}
              <div className="flex items-center gap-2.5 px-3 py-2 border-b border-ice-line last:border-0">
                <span className="w-8 text-center font-display text-muted shrink-0">{p.rank}</span>
                <PlayerPhoto playerId={p.id} name={p.name} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">
                    {p.name} <span className="text-xs text-muted">{p.nhl} · {p.pos}</span>
                  </div>
                  <div className="text-[11px] text-muted truncate">
                    {p.owner ?? "Free agent"}
                    {p.history.length ? ` · drafted ${p.history.map((h) => `#${h.pick} (${h.season})`).join(", ")}` : " · not drafted here recently"}
                  </div>
                </div>
                {t && p.tier ? (
                  <span className="hidden sm:inline px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0" style={{ background: t.bg, color: p.tier === "Superstar" ? "#fff" : t.fg }}>
                    {p.tier}
                  </span>
                ) : null}
                <div className="text-right shrink-0 w-16">
                  <div className="font-display text-lg font-tabular">{p.value >= 0 ? "+" : ""}{p.value.toFixed(2)}</div>
                  {edge !== null && Math.abs(edge) >= 8 ? (
                    <div className={`text-[10px] font-bold ${edge > 0 ? "text-green-700" : "text-center-red"}`}>{edge > 0 ? "Bargain" : "Reach"} {edge > 0 ? "+" : "−"}{Math.abs(Math.round(edge))}</div>
                  ) : (
                    <div className="text-[10px] text-muted">Value</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {list.length === 0 && <div className="p-4 text-muted text-sm">No players match.</div>}
      </div>
    </div>
  );
}
