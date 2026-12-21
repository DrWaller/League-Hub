import Link from "next/link";
import { getLeagueMeta } from "@/lib/espn";
import { getRecordWatch } from "@/lib/records-data";
import type { WatchGroup } from "@/lib/record-watch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Record Watch" };

const GROUPS: { key: WatchGroup; blurb: string }[] = [
  { key: "Single game", blurb: "This season's best (and worst) single weeks against the all-time books." },
  { key: "Season pace", blurb: "Where each full-season record is heading if teams keep their current pace." },
  { key: "Career", blurb: "Milestones and passing moves that are reachable before the regular season ends." },
];

export default async function RecordWatchPage({ searchParams }: { searchParams?: { from?: string } }) {
  const meta = await getLeagueMeta();
  const fromYear = Number(searchParams?.from) || null;
  const data = await getRecordWatch(meta.season, fromYear).catch(() => null);
  if (!data) {
    return (
      <div>
        <h1 className="font-display text-3xl mb-1">Record Watch</h1>
        <p className="text-muted">No completed weeks yet, so there is nothing to compare with the record book.</p>
      </div>
    );
  }
  const broken = data.items.filter((i) => i.broken).length;
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Record Watch</h1>
      <p className="text-muted mb-4 max-w-prose">
        Who is closest to breaking a league record this season. Compared with the record book from before {data.season}{fromYear ? ` (single-game and season records from ${fromYear} on)` : ""}, through week {data.played} of {data.total}.
        {broken > 0 ? ` ${broken} record${broken === 1 ? " has" : "s have"} already fallen.` : ""}
      </p>
      {/* Same switch as the Records page: which seasons the single-game and season records count. Career milestones always use every season. */}
      <div className="inline-flex items-center gap-1 rounded-full bg-ice-panel p-1 font-body mb-4 mr-3">
        <Link href="/record-watch" scroll={false} className={`px-3 py-1 text-xs rounded-full transition ${!fromYear ? "bg-rink text-ice shadow-sm" : "text-muted hover:text-rink"}`}>All seasons</Link>
        <Link href="/record-watch?from=2021" scroll={false} className={`px-3 py-1 text-xs rounded-full transition ${fromYear ? "bg-rink text-ice shadow-sm" : "text-muted hover:text-rink"}`}>2021 on</Link>
      </div>
      <a href={`/api/cards/record-watch${fromYear ? `?from=${fromYear}` : ""}`} download="record-watch.png" className="inline-block text-xs uppercase tracking-widest border border-ice-line px-3 py-1.5 text-rink hover:bg-ice-panel mb-5">
        Download graphic
      </a>

      {GROUPS.map((g) => {
        const rows = data.items.filter((i) => i.group === g.key);
        if (rows.length === 0) return null;
        return (
          <section key={g.key} className="mb-6">
            <h2 className="font-display text-xl mb-0.5">{g.key}</h2>
            <p className="text-xs text-muted mb-2">{g.blurb}</p>
            <div className="border border-ice-line bg-white divide-y divide-ice-line">
              {rows.map((i) => {
                const w = Math.max(3, Math.min(100, i.progress * 100));
                return (
                  <div key={i.id} className="px-3 py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="font-medium min-w-0">{i.title}</div>
                      {i.broken ? (
                        <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest bg-gold text-rink px-2 py-0.5 rounded-full">Broken</span>
                      ) : (
                        <span className="shrink-0 text-xs font-tabular text-muted">{Math.round(Math.min(i.progress, 1) * 100)}%</span>
                      )}
                    </div>
                    <div className="text-sm font-tabular mt-0.5">
                      <span className="font-bold text-rink">{i.who}</span> · {i.now}
                    </div>
                    <div className="h-2 rounded-full bg-ice-panel overflow-hidden mt-1.5">
                      <div className={`h-full rounded-full ${i.broken ? "bg-gold" : "bg-rink"}`} style={{ width: `${w}%` }} />
                    </div>
                    <div className="text-xs text-muted mt-1">
                      {i.group === "Career" ? "Target" : "Record"}: {i.record} · {i.holder}
                      {i.note ? ` · ${i.note}` : ""}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
