import { frame } from "./portrait-graphics";
import { PlayerAvatar } from "./og-avatar";
import { headshotUrl } from "./headshots";
import { OG } from "./og-theme";
import type { GotAway } from "./got-away";

const fit = (room: number, chars: number, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(room / (Math.max(1, chars) * 0.5))));
const day = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" });

// Portrait card: the players who got away, with who dropped them and who is now cashing in.
export async function renderGotAway(opts: { rows: GotAway[]; footer?: string; headshots: Set<number> }) {
  const rows = opts.rows.slice(0, 5);
  const rowH = Math.min(196, Math.floor((1054 - 12 * (rows.length - 1)) / Math.max(1, rows.length)));
  return frame({
    title: "The One That Got Away",
    subtitle: "Dropped by one manager, scoring for another",
    footer: opts.footer,
    compactHeader: false,
    body: ({ display }) => (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {rows.map((g, i) => (
          <div key={g.playerId} style={{ display: "flex", alignItems: "center", gap: 16, height: rowH, background: "#FFFFFF", border: "3px solid #D5DEE8", borderRadius: 18, padding: "0 20px" }}>
            <div style={{ display: "flex", width: 44, justifyContent: "center", fontFamily: display, fontWeight: 700, fontSize: 40, color: i === 0 ? OG.gold : OG.rinkDeep }}>{String(g.rank)}</div>
            <PlayerAvatar name={g.name} src={headshotUrl(g.playerId)} hasHeadshot={opts.headshots.has(g.playerId)} size={Math.round(rowH * 0.6)} fontFamily={display} fontSize={Math.round(rowH * 0.2)} border={`4px solid ${OG.gold}`} />
            <div style={{ display: "flex", flexDirection: "column", gap: 6, flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
              <div style={{ display: "flex", fontSize: fit(400, g.name.length, 24, 38), fontWeight: 700, color: OG.rinkDeep, whiteSpace: "nowrap" }}>{`${g.name} · ${g.position}`}</div>
              <div style={{ display: "flex", fontSize: 22, color: OG.centerRed, whiteSpace: "nowrap" }}>{`Dropped by ${g.dropper} (${day(g.droppedAt)})`}</div>
              <div style={{ display: "flex", fontSize: 22, color: "#1F8A4C", whiteSpace: "nowrap" }}>{`${g.stillThere ? "Now on" : "Picked up by"} ${g.picker} (${day(g.pickedAt)})`}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 46, lineHeight: 1, color: OG.rinkDeep }}>{g.points.toFixed(1)}</div>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 600, fontSize: 18, letterSpacing: 2, color: OG.muted }}>{`PTS · ${g.started} GP`}</div>
            </div>
          </div>
        ))}
      </div>
    ),
  });
}
