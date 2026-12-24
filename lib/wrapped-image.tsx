import { ImageResponse } from "next/og";
import { ReactNode } from "react";
import { getFontFamilies, loadGraphicFonts } from "./og-fonts";
import { TeamBadge } from "./og-team-logo";
import { NO_CACHE } from "./og-theme";
import type { Item, WrappedTeam } from "./wrapped";

// Christmas-themed portrait cards (1080 x 1350), naughty and nice side by side. All art is drawn here.

const W = 1080;
const H = 1350;
const RED = "#A8151F";
const GREEN = "#14633F";
const GOLD = "#F2C14E";
const CREAM = "#FFF8EA";
const INK = "#14281F";
const LIGHTS = ["#FF4D4D", "#FFD24A", "#4FD66B", "#4AA8FF"];

const starPoints = "12,1.5 15,8.6 22.5,9.2 16.8,14.1 18.6,21.5 12,17.6 5.4,21.5 7.2,14.1 1.5,9.2 9,8.6";
const Star = ({ size, fill = GOLD }: { size: number; fill?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><polygon points={starPoints} fill={fill} /></svg>
);
const Coal = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <polygon points="4,9 10,3 18,5 22,13 17,21 7,20 2,15" fill="#1B1B1F" />
    <polygon points="10,3 18,5 13,11 8,9" fill="#4A4A55" />
  </svg>
);

// Snow, a string of lights across the top and pine trees in the bottom corners.
function Scenery() {
  const flakes = Array.from({ length: 90 }, (_, i) => ({ x: (i * 397) % W, y: (i * 211 + (i % 7) * 37) % H, r: 2 + (i % 4), o: 0.25 + (i % 5) * 0.11 }));
  const bulbs = Array.from({ length: 18 }, (_, i) => ({ x: 30 + i * 60, y: 26 + Math.sin((i % 3) * 1.05) * 14, c: LIGHTS[i % 4] }));
  const tree = (x: number, s: number) => (
    <g transform={`translate(${x} ${H - 190 * s}) scale(${s})`}>
      <rect x="62" y="160" width="26" height="30" fill="#5A3A22" />
      <polygon points="75,0 128,70 22,70" fill="#1F7A4D" />
      <polygon points="75,38 140,122 10,122" fill="#196741" />
      <polygon points="75,80 150,168 0,168" fill="#145536" />
      <circle cx="56" cy="62" r="7" fill="#FF4D4D" />
      <circle cx="96" cy="108" r="7" fill="#FFD24A" />
      <circle cx="42" cy="150" r="7" fill="#4AA8FF" />
      <circle cx="112" cy="156" r="7" fill="#FF4D4D" />
      <polygon points={starPoints} fill={GOLD} transform="translate(57 -20) scale(1.5)" />
    </g>
  );
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
      {flakes.map((f, i) => <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#FFFFFF" opacity={f.o} />)}
      <path d={`M0 8 ${bulbs.map((b) => `L${b.x} ${b.y}`).join(" ")} L${W} 8`} stroke="#0B1F18" strokeWidth="4" fill="none" />
      {bulbs.map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={b.y + 16} r="19" fill={b.c} opacity="0.28" />
          <rect x={b.x - 6} y={b.y - 2} width="12" height="10" fill="#0B1F18" />
          <ellipse cx={b.x} cy={b.y + 18} rx="9" ry="13" fill={b.c} />
        </g>
      ))}
      <path d={`M0 ${H - 42} Q 270 ${H - 78} 540 ${H - 40} T ${W} ${H - 52} L ${W} ${H} L 0 ${H} Z`} fill="#F4F9FF" />
      {tree(6, 0.72)}
      {tree(W - 120, 0.72)}
    </svg>
  );
}

async function festive(title: string, body: (display: string) => ReactNode) {
  const fonts = await loadGraphicFonts();
  const { display, body: text } = getFontFamilies(fonts);
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", alignItems: "center", position: "relative", backgroundImage: "linear-gradient(180deg, #0B1F3A 0%, #0E3B34 60%, #12503C 100%)", fontFamily: text }}>
        <Scenery />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 70, height: 212 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: display, fontWeight: 700, fontSize: 30, letterSpacing: 8, color: GOLD }}>
            <Star size={26} />
            <div style={{ display: "flex" }}>HOLIDAY WRAPPED 2026</div>
            <Star size={26} />
          </div>
          <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: title.length > 22 ? 58 : 76, lineHeight: 1.15, color: "#FFFFFF", textTransform: "uppercase" }}>{title}</div>
        </div>
        {body(display)}
      </div>
    ),
    { width: W, height: H, fonts, headers: NO_CACHE }
  );
}

function Side({ naughty, text, size, display, width, grow }: { naughty: boolean; text: string; size: number; display: string; width: number; grow?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width, flexGrow: grow ? 1 : 0, padding: "8px 16px 10px", borderRadius: 14, background: naughty ? RED : GREEN, color: "#FFFFFF" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: display, fontWeight: 700, fontSize: Math.round(size * 0.9), letterSpacing: 4, color: "#FFE7A6" }}>
        {naughty ? <Coal size={size} /> : <Star size={size} />}
        <div style={{ display: "flex" }}>{naughty ? "NAUGHTY" : "NICE"}</div>
      </div>
      <div style={{ display: "flex", fontSize: size, lineHeight: 1.22, marginTop: 3 }}>{text}</div>
    </div>
  );
}

export function renderWrappedSection(title: string, items: Item[]) {
  return festive(title, (display) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, width: 1024, height: 1032 }}>
      {items.map((it) => (
        <div key={it.kicker} style={{ display: "flex", flexDirection: "column", height: 200, padding: "4px 12px 8px", borderRadius: 20, background: CREAM, border: `3px solid ${GOLD}` }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingBottom: 3 }}>
            <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 30, lineHeight: 1.05, letterSpacing: 2, color: INK }}>{it.kicker.toUpperCase()}</div>
            <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 21, lineHeight: 1.1, color: RED }}>{it.title}</div>
          </div>
          <div style={{ display: "flex", gap: 10, flexGrow: 1 }}>
            <Side naughty text={it.naughty} size={21} display={display} width={486} />
            <Side naughty={false} text={it.nice} size={21} display={display} width={486} />
          </div>
        </div>
      ))}
    </div>
  ));
}

export function renderWrappedTeam(team: WrappedTeam, logo?: string) {
  const stats = [["RECORD", team.record], ["POINTS FOR", team.pf], ["LINEUP EFF.", team.efficiency], ["EXPECTED WINS", team.xWins], ["DRAFT GRADE", team.grade]];
  return festive(team.name, (display) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 1008 }}>
      {/* logo in an ornament-style wreath ring, wearing a Santa hat */}
      <div style={{ display: "flex", position: "relative", width: 380, height: 350, justifyContent: "center", alignItems: "flex-end" }}>
        <div style={{ display: "flex", width: 290, height: 290, borderRadius: 145, background: CREAM, border: `14px solid ${GOLD}`, alignItems: "center", justifyContent: "center" }}>
          <TeamBadge name={team.name} logo={logo} size={196} fontFamily={display} />
        </div>
        <svg width="220" height="160" viewBox="0 0 220 160" style={{ position: "absolute", left: 14, top: -10 }}>
          <path d="M30 118 C 50 40, 120 8, 190 62 L 178 80 C 140 56, 130 80, 150 112 Z" fill="#C8202B" />
          <path d="M22 128 C 60 96, 120 92, 158 108" stroke="#FFFFFF" strokeWidth="30" strokeLinecap="round" fill="none" />
          <circle cx="190" cy="76" r="20" fill="#FFFFFF" />
        </svg>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14, width: 1008, marginTop: 30 }}>
        {[...stats, ["BEST PICK", team.bestPick]].map(([label, value]) => (
          <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 316, height: 132, borderRadius: 18, background: CREAM, border: `3px solid ${GOLD}` }}>
            <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: label === "BEST PICK" ? 28 : 54, color: INK, textAlign: "center" }}>{value}</div>
            <div style={{ display: "flex", fontSize: 19, letterSpacing: 2, color: RED }}>{label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 16, width: 1008, height: 260, marginTop: 28 }}>
        <Side naughty text={team.naughty} size={33} display={display} width={496} />
        <Side naughty={false} text={team.nice} size={33} display={display} width={496} />
      </div>
    </div>
  ));
}
