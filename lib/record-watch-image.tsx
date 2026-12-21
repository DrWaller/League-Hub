import { frame } from "./portrait-graphics";
import { OG } from "./og-theme";
import type { RecordWatch } from "./record-watch";

// Portrait card: the closest chases (or already-broken records) as progress bars.
export async function renderRecordWatch(opts: { data: RecordWatch; footer?: string; n?: number }) {
  const { data } = opts;
  const rows = data.items.slice(0, Math.min(4, opts.n ?? 4));
  return frame({
    title: "Record Watch",
    subtitle: `Closest to the record book${data.from ? ` (${data.from} on)` : ""} · week ${data.played} of ${data.total}`,
    footer: opts.footer,
    compactHeader: false,
    body: ({ display }) => (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {rows.map((i) => {
          const w = Math.max(3, Math.min(100, i.progress * 100));
          return (
            <div key={i.id} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "14px 20px", borderRadius: 16, background: "#FFFFFF", border: i.broken ? `3px solid ${OG.gold}` : "2px solid #D5DEE8" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", fontFamily: display, fontWeight: 600, fontSize: 20, letterSpacing: 2, color: OG.muted }}>{i.group.toUpperCase()}</div>
                <div style={{ display: "flex", fontFamily: display, fontWeight: 700, fontSize: 26, color: i.broken ? OG.gold : OG.rinkDeep }}>{i.broken ? "BROKEN" : `${Math.round(Math.min(i.progress, 1) * 100)}%`}</div>
              </div>
              <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: OG.rinkDeep }}>{i.title}</div>
              <div style={{ display: "flex", fontSize: 24, color: OG.rinkDeep }}>{`${i.who} · ${i.now}`}</div>
              <div style={{ display: "flex", width: "100%", height: 16, borderRadius: 8, background: "#E3EAF2" }}>
                <div style={{ display: "flex", width: `${w}%`, height: 16, borderRadius: 8, background: i.broken ? OG.gold : OG.rinkDeep }} />
              </div>
              <div style={{ display: "flex", fontSize: 20, color: OG.muted }}>{`${i.group === "Career" ? "Target" : "Record"}: ${i.record} · ${i.holder}`}</div>
            </div>
          );
        })}
      </div>
    ),
  });
}
