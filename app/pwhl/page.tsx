import Link from "next/link";
import TeamLogo from "@/components/TeamLogo";
import { getPwhlSeason, getPwhlStandings, getPwhlScores, getPwhlSkaters, getPwhlGoalies, pwhlLogo, type PwhlGame } from "@/lib/pwhl";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "standings", label: "Standings" },
  { key: "scores", label: "Scores" },
  { key: "leaders", label: "Leaders" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const th = "py-2 pr-2 md:pr-4 font-body font-normal";
const td = "py-2.5 pr-2 md:pr-4";

function Unavailable() {
  return <p className="text-muted">Couldn&apos;t load PWHL data right now. Try again in a minute.</p>;
}

async function Standings({ seasonId }: { seasonId: string }) {
  const sections = await getPwhlStandings(seasonId);
  if (!sections) return <Unavailable />;
  return (
    <div className="space-y-8">
      {sections.map((s) => (
        <div key={s.title} className="overflow-x-auto">
          {s.title && <h2 className="font-display text-xl mb-2">{s.title}</h2>}
          <table className="w-full text-sm font-tabular border-collapse">
            <thead>
              <tr className="text-left text-muted border-b border-ice-line">
                <th className={th}>#</th>
                <th className={th}>Team</th>
                <th className={`${th} text-right`}>GP</th>
                <th className={`${th} text-right`} title="Regulation wins">RW</th>
                <th className={`${th} text-right`} title="Overtime / shootout wins">OTW</th>
                <th className={`${th} text-right`} title="Overtime / shootout losses">OTL</th>
                <th className={`${th} text-right`}>L</th>
                <th className={`${th} text-right`}>PTS</th>
                <th className={`${th} text-right`}>GF</th>
                <th className={`${th} text-right`}>GA</th>
                <th className={`${th} text-right`}>Streak</th>
              </tr>
            </thead>
            <tbody>
              {s.teams.map((t, i) => (
                <tr key={t.id || t.code} className="border-b border-ice-line/60">
                  <td className={`${td} text-muted`}>{t.rank || i + 1}</td>
                  <td className={`${td} font-body`}>
                    <div className="flex items-center gap-3">
                      <TeamLogo url={t.id ? pwhlLogo(t.id) : undefined} name={t.name} size={36} />
                      <span className="leading-tight">{t.name}</span>
                    </div>
                  </td>
                  <td className={`${td} text-right`}>{t.gp}</td>
                  <td className={`${td} text-right`}>{t.rw}</td>
                  <td className={`${td} text-right`}>{t.otw}</td>
                  <td className={`${td} text-right`}>{t.otl}</td>
                  <td className={`${td} text-right`}>{t.l}</td>
                  <td className={`${td} text-right font-semibold`}>{t.pts}</td>
                  <td className={`${td} text-right`}>{t.gf}</td>
                  <td className={`${td} text-right`}>{t.ga}</td>
                  <td className={`${td} text-right`}>
                    {t.streak ? (
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                          /^W/i.test(t.streak) ? "bg-green-100 text-green-800" : /^L/i.test(t.streak) ? "bg-red-100 text-center-red" : "bg-ice-panel text-muted"
                        }`}
                      >
                        {t.streak}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <p className="text-xs text-muted">PWHL points: 3 for a regulation win, 2 for an overtime/shootout win, 1 for an overtime/shootout loss.</p>
    </div>
  );
}

function GameCard({ g }: { g: PwhlGame }) {
  const row = (t: PwhlGame["home"], win: boolean) => (
    <div className="flex items-center gap-3">
      <TeamLogo url={t.id ? pwhlLogo(t.id) : undefined} name={t.name} size={32} />
      <span className={`flex-1 ${win ? "font-semibold" : ""}`}>{t.name}</span>
      {g.state !== "upcoming" && <span className={`font-tabular text-lg ${win ? "font-semibold" : "text-muted"}`}>{t.goals}</span>}
    </div>
  );
  const homeWin = g.state === "final" && g.home.goals > g.away.goals;
  const awayWin = g.state === "final" && g.away.goals > g.home.goals;
  return (
    <div className="border border-ice-line bg-white p-3 space-y-2">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>{g.state === "upcoming" ? g.time : g.status}</span>
        {g.state === "live" && <span className="text-center-red font-semibold uppercase tracking-wider">Live</span>}
      </div>
      {row(g.away, awayWin)}
      {row(g.home, homeWin)}
      {g.venue && <div className="text-[11px] text-muted">{g.venue}</div>}
    </div>
  );
}

async function Scores() {
  const games = await getPwhlScores(3, 3);
  if (!games) return <Unavailable />;
  if (!games.length) return <p className="text-muted">No PWHL games in the next or last few days.</p>;
  const byDate = new Map<string, PwhlGame[]>();
  for (const g of games) byDate.set(g.date, [...(byDate.get(g.date) ?? []), g]);
  return (
    <div className="space-y-6">
      {[...byDate.entries()].map(([date, list]) => (
        <section key={date}>
          <h2 className="font-display text-lg mb-2">{list[0].dateLabel}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((g) => (
              <GameCard key={g.id} g={g} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

async function Leaders({ seasonId }: { seasonId: string }) {
  const [skaters, goalies] = await Promise.all([getPwhlSkaters(seasonId, 15), getPwhlGoalies(seasonId, 10)]);
  if (!skaters && !goalies) return <Unavailable />;
  return (
    <div className="space-y-10">
      {skaters && (
        <section className="overflow-x-auto">
          <h2 className="font-display text-xl mb-2">Points leaders</h2>
          <table className="w-full text-sm font-tabular border-collapse">
            <thead>
              <tr className="text-left text-muted border-b border-ice-line">
                <th className={th}>#</th>
                <th className={th}>Player</th>
                <th className={th}>Team</th>
                <th className={`${th} text-right`}>GP</th>
                <th className={`${th} text-right`}>G</th>
                <th className={`${th} text-right`}>A</th>
                <th className={`${th} text-right`}>PTS</th>
                <th className={`${th} text-right`}>P/GP</th>
                <th className={`${th} text-right`}>+/-</th>
                <th className={`${th} text-right`}>PIM</th>
              </tr>
            </thead>
            <tbody>
              {skaters.map((p, i) => (
                <tr key={p.id || i} className="border-b border-ice-line/60">
                  <td className={`${td} text-muted`}>{i + 1}</td>
                  <td className={`${td} font-body`}>
                    {p.name} <span className="text-xs text-muted">{p.pos}{p.rookie ? " · R" : ""}</span>
                  </td>
                  <td className={td}>{p.team}</td>
                  <td className={`${td} text-right`}>{p.gp}</td>
                  <td className={`${td} text-right`}>{p.g}</td>
                  <td className={`${td} text-right`}>{p.a}</td>
                  <td className={`${td} text-right font-semibold`}>{p.pts}</td>
                  <td className={`${td} text-right`}>{p.ptsPg}</td>
                  <td className={`${td} text-right`}>{p.plusMinus}</td>
                  <td className={`${td} text-right`}>{p.pim}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {goalies && (
        <section className="overflow-x-auto">
          <h2 className="font-display text-xl mb-2">Goalies</h2>
          <table className="w-full text-sm font-tabular border-collapse">
            <thead>
              <tr className="text-left text-muted border-b border-ice-line">
                <th className={th}>#</th>
                <th className={th}>Goalie</th>
                <th className={th}>Team</th>
                <th className={`${th} text-right`}>GP</th>
                <th className={`${th} text-right`}>W</th>
                <th className={`${th} text-right`}>L</th>
                <th className={`${th} text-right`}>OTL</th>
                <th className={`${th} text-right`}>SV%</th>
                <th className={`${th} text-right`}>GAA</th>
                <th className={`${th} text-right`}>SO</th>
              </tr>
            </thead>
            <tbody>
              {goalies.map((p, i) => (
                <tr key={p.id || i} className="border-b border-ice-line/60">
                  <td className={`${td} text-muted`}>{i + 1}</td>
                  <td className={`${td} font-body`}>{p.name}</td>
                  <td className={td}>{p.team}</td>
                  <td className={`${td} text-right`}>{p.gp}</td>
                  <td className={`${td} text-right font-semibold`}>{p.w}</td>
                  <td className={`${td} text-right`}>{p.l}</td>
                  <td className={`${td} text-right`}>{p.otl}</td>
                  <td className={`${td} text-right`}>{p.sv}</td>
                  <td className={`${td} text-right`}>{p.gaa}</td>
                  <td className={`${td} text-right`}>{p.so}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted mt-2">Sorted by wins, then save percentage.</p>
        </section>
      )}
    </div>
  );
}

export default async function PwhlPage({ searchParams }: { searchParams: { tab?: string } }) {
  const tab: Tab = TABS.some((t) => t.key === searchParams.tab) ? (searchParams.tab as Tab) : "standings";
  // Scores don't need a season id, so that tab still works if the season lookup fails.
  const season = await getPwhlSeason();

  return (
    <div>
      <h1 className="font-display text-3xl mb-1">PWHL</h1>
      <p className="text-muted mb-4">{season ? `${season.name} — live from the PWHL.` : "Live from the PWHL."}</p>

      <div className="flex gap-2 mb-6 flex-wrap">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "standings" ? "/pwhl" : `/pwhl?tab=${t.key}`}
            className={`px-3 py-1.5 text-sm border ${t.key === tab ? "bg-rink text-ice border-rink" : "border-ice-line hover:border-rink-bright"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "scores" ? <Scores /> : !season ? <Unavailable /> : tab === "leaders" ? <Leaders seasonId={season.id} /> : <Standings seasonId={season.id} />}
    </div>
  );
}
