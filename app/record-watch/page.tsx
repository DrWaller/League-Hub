import Link from "next/link";
import { getLeagueMeta } from "@/lib/espn";
import { getRecordWatch } from "@/lib/records-data";
import type { WatchGroup, WatchItem } from "@/lib/record-watch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Record Watch" };

const TYPES: { key: WatchGroup; label: string }[] = [
  { key: "Single game", label: "Single game" },
  { key: "Season pace", label: "Season pace" },
  { key: "Career", label: "Career" },
];
const TYPE_BLURB: Record<WatchGroup, string> = {
  "Single game": "a single week",
  "Season pace": "a full season, at the current pace",
  Career: "a career milestone",
};
const CLOSE = 0.95; // 95% of the way there counts as "within reach"

function Card({ i }: { i: WatchItem }) {
  const pct = Math.max(2, Math.min(100, i.progress * 100));
  const tone = i.broken ? "gold" : i.progress >= CLOSE ? "green" : "rink";
  const fill = tone === "gold" ? "bg-gold" : tone === "green" ? "bg-green-600" : "bg-rink";
  const pill =
    tone === "gold" ? "bg-gold text-rink" : tone === "green" ? "bg-green-100 text-green-800" : "bg-ice-panel text-muted";
  return (
    <div className={`px-3.5 py-3 border-l-4 ${tone === "gold" ? "border-gold" : tone === "green" ? "border-green-600" : "border-transparent"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-muted">{i.group}</div>
          <div className="font-medium leading-tight">{i.title}</div>
        </div>
        <span className={`shrink-0 text-[11px] font-bold font-tabular rounded-full px-2.5 py-1 ${pill}`}>
          {i.broken ? `Broken · ${i.gap}` : i.progress >= 1 ? "Tied" : i.gap}
        </span>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <div className="font-bold text-rink min-w-0 truncate">{i.who}</div>
        <div className="font-display text-xl font-tabular shrink-0">{i.now}</div>
      </div>
      <div className="relative h-3 rounded-full bg-ice-panel overflow-hidden mt-1.5">
        <div className={`h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
        <div className="absolute right-0 top-0 h-full w-0.5 bg-rink/60" />
      </div>
      <div className="flex justify-between gap-3 text-[11px] text-muted mt-1">
        <span>{Math.round(Math.min(i.progress, 1) * 100)}% of the way</span>
        <span className="text-right">
          {i.group === "Career" ? "Target" : "Record"} {i.record} · {i.holder}
        </span>
      </div>
      {i.note && <div className="text-[11px] text-muted mt-0.5">{i.note}</div>}
    </div>
  );
}

function Section({ title, sub, items }: { title: string; sub: string; items: WatchItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-6">
      <div className="flex items-baseline justify-between mb-1.5">
        <h2 className="font-display text-xl">{title}</h2>
        <span className="text-xs text-muted">{items.length}</span>
      </div>
      <p className="text-xs text-muted mb-2">{sub}</p>
      <div className="border border-ice-line bg-white divide-y divide-ice-line">
        {items.map((i) => (
          <Card key={i.id} i={i} />
        ))}
      </div>
    </section>
  );
}

export default async function RecordWatchPage({ searchParams }: { searchParams?: { from?: string; type?: string } }) {
  const meta = await getLeagueMeta();
  const fromYear = Number(searchParams?.from) || null;
  const type = TYPES.find((t) => t.key === searchParams?.type)?.key ?? null;
  const data = await getRecordWatch(meta.season, fromYear).catch(() => null);
  if (!data) {
    return (
      <div>
        <h1 className="font-display text-3xl mb-1">Record Watch</h1>
        <p className="text-muted">No completed weeks yet, so there is nothing to compare with the record book.</p>
      </div>
    );
  }
  const href = (o: { from?: number | null; type?: string | null }) => {
    const q = [o.from ? `from=${o.from}` : "", o.type ? `type=${encodeURIComponent(o.type)}` : ""].filter(Boolean).join("&");
    return `/record-watch${q ? `?${q}` : ""}`;
  };
  const all = data.items;
  const shown = type ? all.filter((i) => i.group === type) : all;
  const broken = shown.filter((i) => i.broken);
  const close = shown.filter((i) => !i.broken && i.progress >= CLOSE);
  const radar = shown.filter((i) => !i.broken && i.progress < CLOSE);
  const pill = (on: boolean) => `px-3 py-1.5 text-xs rounded-full whitespace-nowrap transition ${on ? "bg-rink text-ice shadow-sm" : "text-muted hover:text-rink"}`;
  const tile = "flex-1 border border-ice-line bg-white px-3 py-2.5";
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Record Watch</h1>
      <p className="text-muted mb-4 max-w-prose">
        Who is closest to a league record this season, measured against the record book from before {data.season}. Through week {data.played} of {data.total}.
      </p>

      <div className="flex gap-2 mb-4">
        <div className={`${tile} ${all.some((i) => i.broken) ? "border-gold" : ""}`}>
          <div className="font-display text-2xl leading-none">{all.filter((i) => i.broken).length}</div>
          <div className="text-[11px] uppercase tracking-widest text-muted mt-1">Broken</div>
        </div>
        <div className={tile}>
          <div className="font-display text-2xl leading-none text-green-700">{all.filter((i) => !i.broken && i.progress >= CLOSE).length}</div>
          <div className="text-[11px] uppercase tracking-widest text-muted mt-1">Within 5%</div>
        </div>
        <div className={tile}>
          <div className="font-display text-2xl leading-none">{all.length}</div>
          <div className="text-[11px] uppercase tracking-widest text-muted mt-1">Tracked</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-2">
        <div className="inline-flex items-center gap-1 rounded-full bg-ice-panel p-1 font-body">
          <Link href={href({ type })} scroll={false} className={pill(!fromYear)}>All seasons</Link>
          <Link href={href({ from: 2021, type })} scroll={false} className={pill(!!fromYear)}>2021 on</Link>
        </div>
        <a href={`/api/cards/record-watch${fromYear ? `?from=${fromYear}` : ""}`} download="record-watch.png" className="text-xs uppercase tracking-widest border border-ice-line px-3 py-2 text-rink hover:bg-ice-panel">
          Download graphic
        </a>
      </div>
      {fromYear && <p className="text-[11px] text-muted mb-2">Single-game and season records count {fromYear} on. Career milestones always use every season.</p>}

      <div className="flex gap-1 rounded-full bg-ice-panel p-1 font-body mb-5 overflow-x-auto">
        <Link href={href({ from: fromYear })} scroll={false} className={pill(!type)}>Everything</Link>
        {TYPES.map((t) => (
          <Link key={t.key} href={href({ from: fromYear, type: t.key })} scroll={false} className={pill(type === t.key)}>
            {t.label}
          </Link>
        ))}
      </div>

      <Section title="Records broken" sub="Already past the old mark this season." items={broken} />
      <Section title="Within reach" sub="At least 95% of the way to the record." items={close} />
      <Section title="On the radar" sub={type ? `Chasing ${TYPE_BLURB[type]}.` : "Further back, but still in the chase."} items={radar} />
      {shown.length === 0 && <p className="text-muted">Nothing to show for this view yet.</p>}
    </div>
  );
}
