import { frame } from "./portrait-graphics";
import { OG } from "./og-theme";
import { LINE_COLORS, oddsPoints, PLAYOFF_SPOTS, type OddsHistory } from "./playoff-odds";

const fit = (room: number, chars: number, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(room / (Math.max(1, chars) * 0.5))));

// Portrait card: all teams' playoff odds by week as one chart (an SVG data-URI image), legend below.
export async function renderPlayoffOdds(opts: { data: OddsHistory; footer?: string }) {
  const { data } = opts;
  const W = 984, H = 540, PL = 56, PB = 36, PT = 10, PR = 14;
  const iw = W - PL - PR, ih = H - PB - PT;
  const col = (i: number) => LINE_COLORS[i % LINE_COLORS.length];
  const grid = [0, 25, 50, 75, 100]
    .map((g) => `<line x1="${PL}" x2="${W - PR}" y1="${PT + ih - (g / 100) * ih}" y2="${PT + ih - (g / 100) * ih}" stroke="#D5DEE8" stroke-width="2"/>`)
    .join("");
  const lines = [...data.teams]
    .map((t, i) => ({ t, i }))
    .reverse()
    .map(({ t, i }) => `<polyline transform="translate(${PL},${PT})" points="${oddsPoints(t.odds, iw, ih, data.played)}" fill="none" stroke="${col(i)}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grid}${lines}</svg>`;
  const src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  const wild = [...data.teams].sort((a, b) => Math.abs(b.swing) - Math.abs(a.swing))[0];
  const half = Math.ceil(data.teams.length / 2);
  const cols = [data.teams.slice(0, half), data.teams.slice(half)];
  return frame({
    title: "Playoff Odds Rollercoaster",
    subtitle: `Chance to finish top ${PLAYOFF_SPOTS} · week by week · through week ${data.played}`,
    footer: opts.footer,
    compactHeader: false,
    body: ({ display }) => (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", position: "relative", width: W, height: H, background: "#FFFFFF", border: "3px solid #D5DEE8", borderRadius: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} width={W - 6} height={H - 6} alt="" style={{ display: "flex" }} />
          {[0, 25, 50, 75, 100].map((g) => (
            <div key={g} style={{ display: "flex", position: "absolute", left: 6, top: PT + ih - (g / 100) * ih - 12, fontSize: 18, color: OG.muted }}>{`${g}%`}</div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {cols.map((c, ci) => (
            <div key={ci} style={{ display: "flex", flexDirection: "column", gap: 8, flexGrow: 1, flexBasis: 0 }}>
              {c.map((t, ri) => {
                const i = ci * half + ri;
                const up = t.change > 0.5, down = t.change < -0.5;
                return (
                  <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, height: 50, padding: "0 12px", background: "#FFFFFF", border: "2px solid #D5DEE8", borderRadius: 12 }}>
                    <div style={{ display: "flex", width: 16, height: 16, borderRadius: 8, background: col(i), flexShrink: 0 }} />
                    <div style={{ display: "flex", flexGrow: 1, width: 250, overflow: "hidden", fontSize: fit(250, t.name.length, 16, 24), fontWeight: 700, color: OG.rinkDeep, whiteSpace: "nowrap" }}>{t.name}</div>
                    <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 28, color: OG.rinkDeep }}>{`${t.now.toFixed(0)}%`}</div>
                    <div style={{ display: "flex", width: 56, fontSize: 18, fontWeight: 700, color: up ? "#1F8A4C" : down ? OG.centerRed : OG.muted }}>{`${up ? "▲" : down ? "▼" : "–"}${Math.abs(t.change).toFixed(0)}`}</div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {wild && Math.abs(wild.swing) >= 5 ? (
          <div style={{ display: "flex", justifyContent: "center", fontSize: 24, color: OG.rinkDeep, fontWeight: 700 }}>{`Wildest swing: ${wild.name} ${wild.swing > 0 ? "+" : "−"}${Math.abs(wild.swing).toFixed(0)} points in week ${wild.swingWeek}`}</div>
        ) : null}
      </div>
    ),
  });
}
