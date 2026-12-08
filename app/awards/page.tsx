import Link from "next/link";
import { getStandings, getLeagueMeta, getManagerMonthSummary } from "@/lib/espn";
import { getWeeklyAwards, getTeamLogos, getMonthlyPeriods, getMonthlyAwards, getManagers, getManagerSeasons, getSeasonWeeklyAwards, getSeasonMonthlyAwards } from "@/lib/content";
import { AwardCategory, awardLabel } from "@/lib/types";
import TeamLogo from "@/components/TeamLogo";
import { pts, ptsComma, periodName } from "@/lib/format";

export const dynamic = "force-dynamic";

function AwardRow({
  cat,
  awards,
  teamById,
  logos,
  period,
}: {
  cat: AwardCategory;
  period: "week" | "month";
  awards: { category: string; playerName: string; teamId: number | null; note: string | null }[];
  teamById: (id: number | null) => { id: number; name: string } | undefined;
  logos: Record<number, string>;
}) {
  const award = awards.find((a) => a.category === cat);
  if (!award) return null;
  const team = teamById(award.teamId);
  return (
    <div className="flex items-center gap-3 py-3 border-b border-ice-line/60 last:border-b-0">
      <div className="w-40 text-sm text-muted shrink-0">{awardLabel(cat, period)}</div>
      {team && <TeamLogo url={logos[team.id]} name={team.name} size={24} />}
      <div>
        <div className="font-body font-medium">{award.playerName}</div>
        <div className="text-xs text-muted">
          {team && team.name}
          {team && award.note && " · "}
          {award.note}
        </div>
      </div>
    </div>
  );
}

function AwardGroups({
  awards,
  teamById,
  logos,
  period,
}: {
  period: "week" | "month";
  awards: { category: string; playerName: string; teamId: number | null; note: string | null }[];
  teamById: (id: number | null) => { id: number; name: string } | undefined;
  logos: Record<number, string>;
}) {
  return (
    <div className="space-y-10">
      <div>
        <h2 className="font-display text-xl mb-2">Three Stars</h2>
        <div>
          <AwardRow cat="star1" awards={awards} teamById={teamById} logos={logos} period={period} />
          <AwardRow cat="star2" awards={awards} teamById={teamById} logos={logos} period={period} />
          <AwardRow cat="star3" awards={awards} teamById={teamById} logos={logos} period={period} />
        </div>
      </div>
      <div>
        <h2 className="font-display text-xl mb-2">Forward</h2>
        <div>
          <AwardRow cat="forward" awards={awards} teamById={teamById} logos={logos} period={period} />
          <AwardRow cat="forward_runner_up" awards={awards} teamById={teamById} logos={logos} period={period} />
        </div>
      </div>
      <div>
        <h2 className="font-display text-xl mb-2">Defenseman</h2>
        <div>
          <AwardRow cat="defense" awards={awards} teamById={teamById} logos={logos} period={period} />
          <AwardRow cat="defense_runner_up" awards={awards} teamById={teamById} logos={logos} period={period} />
        </div>
      </div>
      <div>
        <h2 className="font-display text-xl mb-2">Goalie</h2>
        <div>
          <AwardRow cat="goalie" awards={awards} teamById={teamById} logos={logos} period={period} />
          <AwardRow cat="goalie_runner_up" awards={awards} teamById={teamById} logos={logos} period={period} />
        </div>
      </div>
    </div>
  );
}

type AwardLite = { category: string; playerName: string; teamId: number | null };

// One compact card. Left: the Three Stars (1 = best). Right: the Forward / Defenseman / Goalie winner.
function SummaryCard({
  title,
  href,
  awards,
}: {
  title: string;
  href: string;
  awards: AwardLite[];
}) {
  const name = (cat: string) => awards.find((a) => a.category === cat)?.playerName;
  const Line = ({ tag, who }: { tag: string; who?: string }) => (
    <li className="flex items-baseline gap-2 min-w-0">
      <span className="w-4 shrink-0 font-display text-muted text-xs">{tag}</span>
      <span className="truncate">{who ?? "–"}</span>
    </li>
  );
  return (
    <div className="border border-ice-line p-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-display text-lg leading-none">{title}</h3>
        <Link href={href} className="text-xs text-rink-bright hover:underline">
          Details →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 text-sm">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wide text-muted mb-1">Three Stars</div>
          <ul className="space-y-0.5">
            <Line tag="1" who={name("star1")} />
            <Line tag="2" who={name("star2")} />
            <Line tag="3" who={name("star3")} />
          </ul>
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wide text-muted mb-1">By position</div>
          <ul className="space-y-0.5">
            <Line tag="F" who={name("forward")} />
            <Line tag="D" who={name("defense")} />
            <Line tag="G" who={name("goalie")} />
          </ul>
        </div>
      </div>
    </div>
  );
}

// Who has won what: Three Stars finishes (1st/2nd/3rd) and Forward/Defenseman/Goalie wins.
function buildTally(awards: AwardLite[]) {
  const by = new Map<string, { name: string; s1: number; s2: number; s3: number; pos: number }>();
  for (const a of awards) {
    const key = a.category;
    if (!["star1", "star2", "star3", "forward", "defense", "goalie"].includes(key)) continue;
    const row = by.get(a.playerName) ?? { name: a.playerName, s1: 0, s2: 0, s3: 0, pos: 0 };
    if (key === "star1") row.s1++;
    else if (key === "star2") row.s2++;
    else if (key === "star3") row.s3++;
    else row.pos++;
    by.set(a.playerName, row);
  }
  return Array.from(by.values()).sort(
    (a, b) => b.s1 - a.s1 || b.s2 - a.s2 || b.s3 - a.s3 || b.pos - a.pos || a.name.localeCompare(b.name)
  );
}

function TallyTable({ title, awards, top = 10 }: { title: string; awards: AwardLite[]; top?: number }) {
  const rows = buildTally(awards);
  const cols = "grid grid-cols-[1fr_repeat(4,2.5rem)] items-baseline";
  const cell = (n: number) => (n ? <span className="font-semibold">{n}</span> : <span className="text-ice-line">–</span>);
  const renderRow = (r: (typeof rows)[number], i: number) => (
    <div key={r.name} className={`${cols} py-1.5 border-b border-ice-line/60 text-sm`}>
      <span className="truncate pr-2">
        <span className="text-muted font-tabular text-xs inline-block w-5">{i + 1}</span>
        {r.name}
      </span>
      <span className="text-center font-tabular">{cell(r.s1)}</span>
      <span className="text-center font-tabular">{cell(r.s2)}</span>
      <span className="text-center font-tabular">{cell(r.s3)}</span>
      <span className="text-center font-tabular">{cell(r.pos)}</span>
    </div>
  );
  return (
    <div className="mb-8">
      <h3 className="font-display text-lg mb-2">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-muted text-sm">Nothing posted yet.</p>
      ) : (
        <div className="border border-ice-line p-3">
          <div className={`${cols} pb-1.5 border-b border-ice-line text-[11px] uppercase tracking-wide text-muted`}>
            <span>Player</span>
            <span className="text-center">1st</span>
            <span className="text-center">2nd</span>
            <span className="text-center">3rd</span>
            <span className="text-center">F/D/G</span>
          </div>
          {rows.slice(0, top).map(renderRow)}
          {rows.length > top && (
            <details>
              <summary className="cursor-pointer text-xs text-rink-bright py-2">Show all {rows.length} players</summary>
              {rows.slice(top).map((r, i) => renderRow(r, i + top))}
            </details>
          )}
        </div>
      )}
    </div>
  );
}

export default async function AwardsPage({
  searchParams,
}: {
  searchParams: { view?: string; week?: string; season?: string; period?: string };
}) {
  const view = searchParams.view === "month" ? "month" : searchParams.view === "season" ? "season" : "week";
  const meta = await getLeagueMeta();
  const season = Number(searchParams.season) || meta.season;
  const [{ teams }, logos] = await Promise.all([getStandings(), getTeamLogos()]);
  const teamById = (id: number | null) => (id ? teams.find((t) => t.id === id) : undefined);

  const viewToggle = (
    <div className="flex gap-2 mb-6">
      <Link
        href="/awards?view=week"
        className={`px-3 py-1.5 text-sm border ${view === "week" ? "bg-rink text-ice border-rink" : "border-ice-line hover:border-rink-bright"}`}
      >
        Weekly
      </Link>
      <Link
        href="/awards?view=month"
        className={`px-3 py-1.5 text-sm border ${view === "month" ? "bg-rink text-ice border-rink" : "border-ice-line hover:border-rink-bright"}`}
      >
        Monthly
      </Link>
      <Link
        href="/awards?view=season"
        className={`px-3 py-1.5 text-sm border ${view === "season" ? "bg-rink text-ice border-rink" : "border-ice-line hover:border-rink-bright"}`}
      >
        Season
      </Link>
    </div>
  );

  if (view === "season") {
    const [weekly, monthly, periods] = await Promise.all([
      getSeasonWeeklyAwards(season),
      getSeasonMonthlyAwards(season),
      getMonthlyPeriods(season),
    ]);
    const weeks = Array.from(new Set(weekly.map((a) => a.week))).sort((a, b) => b - a);
    const periodsWithAwards = [...periods].reverse().filter((p) => monthly.some((a) => a.periodLabel === p.label));
    return (
      <div>
        <h1 className="font-display text-3xl mb-1">Season Awards Summary</h1>
        {viewToggle}
        <p className="text-muted mb-1">Every Player of the Week and Player of the Month at a glance.</p>
        <p className="text-muted text-sm mb-8">1st Star is the best performer, then 2nd, then 3rd. F/D/G counts Forward, Defenseman and Goalie wins.</p>

        <h2 className="font-display text-xl mb-3">Tally</h2>
        <TallyTable title="Players of the Week" awards={weekly} />
        <TallyTable title="Players of the Month" awards={monthly} />

        <h2 className="font-display text-xl mb-3 mt-10">By month</h2>
        {periodsWithAwards.length === 0 ? (
          <p className="text-muted mb-10">No monthly awards posted yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3 mb-10">
            {periodsWithAwards.map((p) => (
              <SummaryCard
                key={p.id}
                title={periodName(p.label)}
                href={`/awards?view=month&season=${season}&period=${encodeURIComponent(p.label)}`}
                awards={monthly.filter((a) => a.periodLabel === p.label)}
              />
            ))}
          </div>
        )}

        <h2 className="font-display text-xl mb-3">By week</h2>
        {weeks.length === 0 ? (
          <p className="text-muted">No weekly awards posted yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {weeks.map((w) => (
              <SummaryCard key={w} title={`Week ${w}`} href={`/awards?week=${w}`} awards={weekly.filter((a) => a.week === w)} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (view === "month") {
    const periods = await getMonthlyPeriods(season);
    const periodLabel = searchParams.period || periods[0]?.label;
    const period = periods.find((p) => p.label === periodLabel);

    const [awards, managers, managerSeasons, monthSummary] = await Promise.all([
      period ? getMonthlyAwards(season, period.label) : Promise.resolve([]),
      getManagers(),
      getManagerSeasons(),
      period ? getManagerMonthSummary(period.startWeek, period.endWeek, season) : Promise.resolve({ teams: [], live: false }),
    ]);

    const managerNameForTeam = (teamId: number) => {
      const ms = managerSeasons.find((s) => s.teamId === teamId && s.season === season);
      return ms?.managerId ? managers.find((m) => m.id === ms.managerId)?.name : undefined;
    };

    const ranked = [...monthSummary.teams].sort(
      (a, b) => b.wins - b.losses - (a.wins - a.losses) || b.pointsFor - a.pointsFor
    );

    return (
      <div>
        <h1 className="font-display text-3xl mb-1">Monthly Awards</h1>
        {viewToggle}

        {periods.length > 1 && (
          <div className="flex gap-2 mb-8 flex-wrap">
            {periods.map((p) => (
              <Link
                key={p.id}
                href={`/awards?view=month&season=${season}&period=${encodeURIComponent(p.label)}`}
                className={`px-3 py-1.5 text-sm border ${p.label === periodLabel ? "bg-rink text-ice border-rink" : "border-ice-line hover:border-rink-bright"}`}
              >
                {periodName(p.label)}
              </Link>
            ))}
          </div>
        )}

        {!period ? (
          <p className="text-muted">No monthly periods defined yet.</p>
        ) : (
          <>
            <div className="border border-ice-line p-5 mb-10">
              <h2 className="font-display text-xl mb-3">Manager of the Month</h2>
              {ranked.length === 0 ? (
                <p className="text-muted text-sm">No final matchups in this period yet.</p>
              ) : (
                <ol className="space-y-2 text-sm">
                  {ranked.slice(0, 3).map((t, i) => {
                    const team = teamById(t.teamId);
                    const managerName = managerNameForTeam(t.teamId);
                    return (
                      <li key={t.teamId} className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          {team && <TeamLogo url={logos[team.id]} name={team.name} size={22} />}
                          <span className="font-body">
                            {i + 1}. {team?.name ?? `Team ${t.teamId}`}
                            {managerName ? ` — ${managerName}` : ""}
                          </span>
                        </span>
                        <span className="font-tabular text-muted">
                          {t.wins}-{t.losses}
                          {t.ties ? `-${t.ties}` : ""} · {pts(t.pointsFor)} pts
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {awards.length === 0 ? (
              <p className="text-muted">No player awards posted for {periodName(period.label)} yet.</p>
            ) : (
              <AwardGroups awards={awards} teamById={teamById} logos={logos} period="month" />
            )}
          </>
        )}
      </div>
    );
  }

  // --- Weekly view ---
  const week = Number(searchParams.week) || meta.currentWeek;
  const awards = await getWeeklyAwards(meta.season, week);

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-display text-3xl">Weekly Awards</h1>
        <div className="flex items-center gap-3 font-tabular text-sm">
          <Link href={`/awards?week=${Math.max(1, week - 1)}`} className="px-2 py-1 border border-ice-line hover:border-rink-bright">
            ←
          </Link>
          <span>Week {week}</span>
          <Link href={`/awards?week=${week + 1}`} className="px-2 py-1 border border-ice-line hover:border-rink-bright">
            →
          </Link>
        </div>
      </div>
      {viewToggle}
      <p className="text-muted mb-8">Three Stars and the week&apos;s top performers by position.</p>

      {awards.length === 0 ? (
        <p className="text-muted">Nothing posted for week {week} yet.</p>
      ) : (
        <AwardGroups awards={awards} teamById={teamById} logos={logos} period="week" />
      )}
    </div>
  );
}
