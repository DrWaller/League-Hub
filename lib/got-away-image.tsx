import { frame } from "./portrait-graphics";
import { PlayerAvatar } from "./og-avatar";
import { TeamBadge } from "./og-team-logo";
import { headshotUrl } from "./headshots";
import { OG } from "./og-theme";
import type { GotAway } from "./got-away";

const GREEN = "#1F8A4C";
const fit = (room: number, chars: number, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(room / (Math.max(1, chars) * 0.5))));
const day = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" });

// Portrait card: players one manager dropped who are now scoring for another. Each row reads left to right:
// who he is, who gave up on him, who found him, and what he has scored since.
export async function renderGotAway(opts: { rows: GotAway[]; footer?: string; headshots: Set<number>; logos: Record<number, string> }) {
  const rows = opts.rows.slice(0, 5);
  const explainerH = 74;
  const gap = 12;
  const rowH = Math.min(190, Math.floor((1054 - explainerH - gap * rows.length) / Math.max(1, rows.length)));
  const avatar = Math.round(rowH * 0.56);
  return frame({
    title: "The One That Got Away",
    subtitle: "Dropped by one manager, now scoring for another",
    footer: opts.footer,
    compactHeader: false,
    body: ({ display }) => (
      <div style={{ display: "flex", flexDirection: "column", gap }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: explainerH, padding: "0 28px", borderRadius: 14, background: OG.rinkDeep, color: "#FFFFFF", fontSize: 24, textAlign: "center", lineHeight: 1.25 }}>
          Each player was dropped, then picked up by a different team. The big number is how many points he has scored above a typical starter at his position, in games his new team started him.
        </div>
        {rows.map((g, i) => (
          <div key={g.playerId} style={{ display: "flex", alignItems: "center", gap: 14, height: rowH, background: "#FFFFFF", border: i === 0 ? `3px solid ${OG.gold}` : "3px solid #D5DEE8", borderRadius: 18, padding: "0 20px 0 14px" }}>
            <div style={{ display: "flex", width: 40, justifyContent: "center", fontFamily: display, fontWeight: 700, fontSize: 38, color: i === 0 ? OG.gold : OG.muted }}>{String(g.rank)}</div>
            <PlayerAvatar name={g.name} src={headshotUrl(g.playerId)} hasHeadshot={opts.headshots.has(g.playerId)} size={avatar} fontFamily={display} fontSize={Math.round(avatar * 0.34)} border={`4px solid ${OG.gold}`} />
            <div style={{ display: "flex", flexDirection: "column", gap: 8, flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                <div style={{ display: "flex", fontSize: fit(400, g.name.length, 24, 38), fontWeight: 700, color: OG.rinkDeep, whiteSpace: "nowrap" }}>{g.name}</div>
                <div style={{ display: "flex", fontFamily: display, fontWeight: 600, fontSize: 24, color: OG.muted }}>{g.position}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ display: "flex", width: 150, justifyContent: "center", padding: "3px 0", borderRadius: 8, background: OG.centerRed, color: "#FFFFFF", fontFamily: display, fontWeight: 700, fontSize: 18, letterSpacing: 2 }}>DROPPED</div>
                <TeamBadge name={g.dropper} logo={opts.logos[g.dropperId]} size={30} fontFamily={display} />
                <div style={{ display: "flex", fontSize: fit(300, g.dropper.length, 17, 24), fontWeight: 700, color: OG.rinkDeep, whiteSpace: "nowrap" }}>{g.dropper}</div>
                <div style={{ display: "flex", fontSize: 18, color: OG.muted, whiteSpace: "nowrap" }}>{day(g.droppedAt)}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ display: "flex", width: 150, justifyContent: "center", padding: "3px 0", borderRadius: 8, background: GREEN, color: "#FFFFFF", fontFamily: display, fontWeight: 700, fontSize: 18, letterSpacing: 2 }}>{g.stillThere ? "NOW ON" : "PICKED UP"}</div>
                <TeamBadge name={g.picker} logo={opts.logos[g.pickerId]} size={30} fontFamily={display} />
                <div style={{ display: "flex", fontSize: fit(300, g.picker.length, 17, 24), fontWeight: 700, color: OG.rinkDeep, whiteSpace: "nowrap" }}>{g.picker}</div>
                <div style={{ display: "flex", fontSize: 18, color: OG.muted, whiteSpace: "nowrap" }}>{day(g.pickedAt)}</div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0, gap: 2 }}>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 58, lineHeight: 1, color: GREEN }}>{`+${g.edge.toFixed(1)}`}</div>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 600, fontSize: 17, letterSpacing: 2, color: OG.muted }}>ABOVE STARTER</div>
              <div style={{ display: "flex", fontSize: 19, color: OG.muted }}>{`${g.started} games · ${g.avg.toFixed(1)}/gm vs ${g.line.toFixed(1)}`}</div>
            </div>
          </div>
        ))}
      </div>
    ),
  });
}
