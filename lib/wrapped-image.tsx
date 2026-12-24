import { frame } from "./portrait-graphics";
import { TeamBadge } from "./og-team-logo";
import { OG } from "./og-theme";
import { AS_OF, type Item, type Tone, type WrappedTeam } from "./wrapped";

const RED = "#B3202E";
const GREEN = "#1E6B45";
const FOOTER = "HAPPY HOLIDAYS";

export function renderWrappedSection(title: string, items: Item[], tone: Tone) {
  return frame({
    title,
    subtitle: `Holiday Wrapped · ${AS_OF}`,
    footer: FOOTER,
    body: ({ display }) => (
      <div style={{ display: "flex", flexDirection: "column", gap: 14, flexGrow: 1 }}>
        {items.map((it, i) => (
          <div key={it.kicker} style={{ display: "flex", flexGrow: 1, background: "#FFFFFF", borderRadius: 18, border: "3px solid #D5DEE8", overflow: "hidden" }}>
            <div style={{ display: "flex", width: 14, background: i % 2 ? GREEN : RED }} />
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "8px 24px", width: 950 }}>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 22, letterSpacing: 3, color: i % 2 ? GREEN : RED }}>{it.kicker.toUpperCase()}</div>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 40, lineHeight: 1.1, color: OG.rinkDeep }}>{it.title}</div>
              <div style={{ display: "flex", fontSize: 25, lineHeight: 1.25, color: OG.muted, marginTop: 4 }}>{tone === "chirps" ? it.chirp : it.clean}</div>
            </div>
          </div>
        ))}
      </div>
    ),
  });
}

export function renderWrappedTeam(team: WrappedTeam, tone: Tone, logo?: string) {
  const stats = [
    ["RECORD", team.record],
    ["POINTS FOR", team.pf],
    ["LINEUP EFFICIENCY", team.efficiency],
    ["EXPECTED WINS", team.xWins],
    ["DRAFT GRADE", team.grade],
  ];
  return frame({
    title: "Holiday Wrapped",
    subtitle: AS_OF,
    footer: FOOTER,
    body: ({ display }) => (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", flexGrow: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <TeamBadge name={team.name} logo={logo} size={220} fontFamily={display} />
          <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: team.name.length > 22 ? 48 : 62, color: OG.rinkDeep, textAlign: "center" }}>{team.name}</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16, width: 984 }}>
          {stats.map(([label, value]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 312, padding: "14px 0", background: "#FFFFFF", border: "3px solid #D5DEE8", borderRadius: 18 }}>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 56, color: OG.rinkDeep }}>{value}</div>
              <div style={{ display: "flex", fontSize: 20, letterSpacing: 2, color: OG.muted }}>{label}</div>
            </div>
          ))}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 312, padding: "14px 8px", background: GREEN, borderRadius: 18, color: "#FFFFFF" }}>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 700, textAlign: "center" }}>{team.bestPick}</div>
            <div style={{ display: "flex", fontSize: 20, letterSpacing: 2, marginTop: 8 }}>BEST PICK</div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", width: 984, padding: "28px 36px", background: RED, borderRadius: 22, color: "#FFFFFF", fontSize: 36, lineHeight: 1.3, textAlign: "center" }}>
          {tone === "chirps" ? team.chirp : team.clean}
        </div>
      </div>
    ),
  });
}
