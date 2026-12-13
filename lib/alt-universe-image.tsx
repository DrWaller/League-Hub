import { frame } from "./portrait-graphics";
import { TeamBadge } from "./og-team-logo";
import { OG } from "./og-theme";
import { winEq, fmtWins, heat, type AltUniverse } from "./alt-universe";

// Portrait (1080 x 1350) heat-map: every team (rows) on every schedule (columns), plus real record and fair average.
// Satori: every element with more than one child needs display:flex, text is a single string.

const fit = (room: number, chars: number, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(room / (Math.max(1, chars) * 0.5))));

export async function renderAltUniverse(opts: { data: AltUniverse; logos: Record<number, string>; footer?: string }) {
  const { data, logos } = opts;
  const n = data.rows.length;
  const cellW = Math.min(56, Math.floor(540 / n));
  const rowH = Math.min(92, Math.floor(880 / (n + 1)));
  const labelW = 984 - cellW * n - 70 - 84;
  const lucky = [...data.rows].sort((a, b) => b.luck - a.luck)[0];
  const unlucky = [...data.rows].sort((a, b) => a.luck - b.luck)[0];
  const toughest = data.ease[data.ease.length - 1];
  const easiest = data.ease[0];
  const callouts = [
    { label: "LUCKIEST", who: lucky.name, val: `+${Math.max(0, lucky.luck).toFixed(1)} wins`, color: "#1F8A4C" },
    { label: "UNLUCKIEST", who: unlucky.name, val: `−${Math.max(0, -unlucky.luck).toFixed(1)} wins`, color: OG.centerRed },
    { label: "TOUGHEST SCHEDULE", who: toughest.name, val: `${toughest.avgWins.toFixed(1)} avg wins`, color: OG.rinkDeep },
    { label: "EASIEST SCHEDULE", who: easiest.name, val: `${easiest.avgWins.toFixed(1)} avg wins`, color: OG.rinkDeep },
  ];
  return frame({
    title: "Alternate Universe",
    subtitle: `Every team on every schedule · ${data.weeks} weeks`,
    footer: opts.footer,
    compactHeader: false,
    body: ({ display }) => (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", height: rowH, gap: 0 }}>
          <div style={{ display: "flex", width: labelW, fontFamily: display, fontWeight: 600, fontSize: 18, letterSpacing: 2, color: OG.muted, alignItems: "center" }}>SCHEDULE OWNER ▶</div>
          {data.rows.map((r) => (
            <div key={r.id} style={{ display: "flex", width: cellW, justifyContent: "center" }}>
              <TeamBadge name={r.name} logo={logos[r.id]} size={Math.min(44, cellW - 8)} fontFamily={display} />
            </div>
          ))}
          <div style={{ display: "flex", width: 70, justifyContent: "center", fontFamily: display, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: OG.rinkDeep }}>REAL</div>
          <div style={{ display: "flex", width: 84, justifyContent: "center", fontFamily: display, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: OG.rinkDeep }}>FAIR</div>
        </div>
        {data.rows.map((r) => (
          <div key={r.id} style={{ display: "flex", alignItems: "center", height: rowH - 6, background: "#FFFFFF", border: "2px solid #D5DEE8", borderRadius: 14, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, width: labelW - 4, paddingLeft: 12 }}>
              <div style={{ display: "flex", width: 34, justifyContent: "center", fontFamily: display, fontWeight: 700, fontSize: 30, color: r.fairRank === 1 ? OG.gold : OG.rinkDeep }}>{String(r.fairRank)}</div>
              <TeamBadge name={r.name} logo={logos[r.id]} size={Math.round(rowH * 0.55)} fontFamily={display} />
              <div style={{ display: "flex", width: labelW - 4 - 12 - 34 - Math.round(rowH * 0.55) - 30, overflow: "hidden", fontSize: fit(labelW - 4 - 12 - 34 - Math.round(rowH * 0.55) - 30, r.name.length, 15, 28), fontWeight: 700, color: OG.rinkDeep, whiteSpace: "nowrap" }}>{r.name}</div>
            </div>
            {data.rows.map((c) => {
              const rec = r.cells[c.id];
              const own = c.id === r.id;
              return (
                <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: cellW, height: rowH - 6, background: heat(data.games ? winEq(rec) / data.games : 0.5), border: own ? `3px solid ${OG.rinkDeep}` : "none", fontFamily: display, fontWeight: own ? 700 : 600, fontSize: Math.min(30, cellW - 18), color: OG.rinkDeep }}>
                  {fmtWins(winEq(rec))}
                </div>
              );
            })}
            <div style={{ display: "flex", width: 70, justifyContent: "center", fontFamily: display, fontWeight: 700, fontSize: 30, color: OG.rinkDeep }}>{fmtWins(winEq(r.actual))}</div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 84 }}>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 30, color: OG.rinkDeep }}>{r.avgWins.toFixed(1)}</div>
              <div style={{ display: "flex", fontSize: 15, fontWeight: 700, color: r.luck > 0.05 ? "#1F8A4C" : r.luck < -0.05 ? OG.centerRed : OG.muted }}>{`${r.luck > 0.05 ? "+" : r.luck < -0.05 ? "−" : ""}${Math.abs(r.luck).toFixed(1)}`}</div>
            </div>
          </div>
        ))}
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          {callouts.map((c) => (
            <div key={c.label} style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0, padding: "10px 14px", borderRadius: 14, background: "#FFFFFF", border: "2px solid #D5DEE8", gap: 2 }}>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 600, fontSize: 16, letterSpacing: 2, color: OG.muted }}>{c.label}</div>
              <div style={{ display: "flex", fontSize: fit(190, c.who.length, 15, 24), fontWeight: 700, color: OG.rinkDeep, whiteSpace: "nowrap", overflow: "hidden", width: 200 }}>{c.who}</div>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 26, color: c.color }}>{c.val}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 4, fontSize: 18, color: OG.muted }}>Numbers are wins. Outlined = real schedule. FAIR = average wins across all schedules; small number = luck (real minus fair).</div>
      </div>
    ),
  });
}
