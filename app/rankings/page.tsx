import { getTierDirectory } from "@/lib/team-makeup";
import Rankings from "@/components/Rankings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Player Rankings" };

export default async function RankingsPage() {
  const data = await getTierDirectory().catch((e) => {
    console.error("Rankings failed", e);
    return null;
  });
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Player Rankings</h1>
      <p className="text-muted mb-5 max-w-prose">
        Every league player ranked by Rating, Season, L30 or Last yr, rostered or available. The big number is the league-wide rank on that measure; the gold chip is his rank among players at his exact position.
      </p>
      {data ? <Rankings data={data} /> : <p className="text-muted">Couldn&apos;t load players from ESPN right now.</p>}
    </div>
  );
}
