import { frame } from "./portrait-graphics";
import { PlayerAvatar } from "./og-avatar";
import { headshotUrl } from "./headshots";
import { TIER_STYLE, type Tier } from "./tier-style";
import type { Move } from "./position-moves";
import { OG } from "./og-theme";

// Portrait (1080 x 1350) graphic for the league group chat: the biggest risers and fallers in position rank since
// last season. Satori: every element with more than one child needs display:flex, and text is a single string.

const GREEN = "#1F8A4C";
const RED = OG.centerRed;
const fit = (room: number, chars: number, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(room / (Math.max(1, chars) * 0.5))));

export async function renderRisersFallers(opts: { risers: Move[]; fallers: Move[]; subtitle: string; footer?: string; headshots?: Set<number> }) {
  const headshots = opts.headshots ?? new Set<number>();
  const sections = [
    { key: "up", label: "RISERS", color: GREEN, rows: opts.risers },
    { key: "down", label: "FALLERS", color: RED, rows: opts.fallers },
  ].filter((s) => s.rows.length > 0);
  const total = sections.reduce((a, s) => a + s.rows.length, 0);
  const usable = 1054;
  const bannerH = 52;
  const sectionGap = 20;
  const rowGap = 10;
  const rowH = Math.min(124, Math.floor((usable - bannerH * sections.length - sectionGap * (sections.length - 1) - rowGap * (total - sections.length) - 8 * sections.length) / Math.max(1, total)));
  const avatar = Math.round(rowH * 0.68);
  return frame({
    title: "Risers & Fallers",
    subtitle: opts.subtitle,
    footer: opts.footer,
    compactHeader: false,
    body: ({ display }) => (
      <div style={{ display: "flex", flexDirection: "column", gap: sectionGap }}>
        {sections.map((s) => (
          <div key={s.key} style={{ display: "flex", flexDirection: "column", gap: rowGap }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: bannerH, padding: "0 22px", borderRadius: 12, background: s.color, color: "#FFFFFF" }}>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 32, letterSpacing: 4 }}>{s.label}</div>
              <div style={{ display: "flex", fontFamily: display, fontWeight: 600, fontSize: 20, letterSpacing: 2, opacity: 0.9 }}>POSITION RANK · LAST SEASON TO NOW</div>
            </div>
            {s.rows.map((m) => {
              const p = m.p;
              const up = m.change > 0;
              const c = up ? GREEN : RED;
              const nameSize = fit(380, p.name.length, 22, 34);
              const chip = (t: Tier) => (
                <div key={t} style={{ display: "flex", padding: "2px 10px", borderRadius: 6, background: TIER_STYLE[t].bg, color: t === "Superstar" ? "#FFFFFF" : TIER_STYLE[t].fg, fontSize: Math.round(rowH * 0.16), fontWeight: 700, lineHeight: 1.15 }}>{t}</div>
              );
              return (
                <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 14, height: rowH, flexShrink: 0, background: "#FFFFFF", border: "3px solid #D5DEE8", borderRadius: 18, overflow: "hidden", paddingRight: 18 }}>
                  <div style={{ display: "flex", alignSelf: "stretch", width: 12, background: c }} />
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 104, flexShrink: 0 }}>
                    <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: Math.round(rowH * 0.4), lineHeight: 1, color: c }}>{`${up ? "▲" : "▼"}${Math.abs(m.change)}`}</div>
                    <div style={{ display: "flex", fontFamily: display, fontWeight: 600, fontSize: Math.round(rowH * 0.15), letterSpacing: 2, color: OG.muted }}>SPOTS</div>
                  </div>
                  <PlayerAvatar name={p.name} src={headshotUrl(p.id)} hasHeadshot={headshots.has(p.id)} size={avatar} fontFamily={display} fontSize={Math.round(avatar * 0.36)} border={`4px solid ${OG.gold}`} />
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", fontSize: nameSize, fontWeight: 700, color: OG.rinkDeep, lineHeight: 1.05, whiteSpace: "nowrap" }}>{p.name}</div>
                    <div style={{ display: "flex", fontSize: Math.round(rowH * 0.17), color: OG.muted, lineHeight: 1.1, whiteSpace: "nowrap" }}>{`${p.nhl} · ${p.pos} · ${p.owner ?? "Free agent"}`}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ display: "flex", fontFamily: display, fontWeight: 600, fontSize: Math.round(rowH * 0.22), color: OG.muted }}>{`${p.pos} #${m.last}`}</div>
                      <div style={{ display: "flex", width: 22, height: 4, background: c, borderRadius: 2 }} />
                      <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: Math.round(rowH * 0.3), color: OG.rinkDeep }}>{`${p.pos} #${m.now}`}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {chip(m.lastTier)}
                      <div style={{ display: "flex", width: 16, height: 3, background: OG.muted, borderRadius: 2 }} />
                      {chip(m.nowTier)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    ),
  });
}
