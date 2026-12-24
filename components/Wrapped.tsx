"use client";

import { useState } from "react";
import { SECTIONS, TEAMS, type Tone } from "@/lib/wrapped";

export default function Wrapped() {
  const [tone, setTone] = useState<Tone>("chirps");
  const link = (card: string) => (
    <a href={`/api/cards/wrapped?card=${card}&tone=${tone}`} download={`wrapped-${card}-${tone}.png`} className="text-sm text-rink hover:underline shrink-0">
      Download
    </a>
  );
  return (
    <div className="space-y-8">
      <div className="flex gap-2">
        {(["chirps", "clean"] as Tone[]).map((t) => (
          <button key={t} onClick={() => setTone(t)} aria-pressed={tone === t} className={`flex-1 border py-2 text-sm font-medium ${tone === t ? "bg-rink text-white border-rink" : "border-ice-line"}`}>
            {t === "chirps" ? "Chirps" : "Clean"}
          </button>
        ))}
      </div>
      {SECTIONS.map((s) => (
        <section key={s.key}>
          <div className="flex items-center justify-between gap-3 mb-2">
            <h2 className="font-display text-xl">{s.title}</h2>
            {link(s.key)}
          </div>
          <div className="space-y-2">
            {s.items.map((it) => (
              <div key={it.kicker} className="border border-ice-line bg-ice-panel p-3">
                <div className="text-xs uppercase tracking-wide text-center-red">{it.kicker}</div>
                <div className="font-display text-lg">{it.title}</div>
                <p className="text-sm text-muted">{tone === "chirps" ? it.chirp : it.clean}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section>
        <h2 className="font-display text-xl mb-2">Manager cards</h2>
        <div className="space-y-2">
          {TEAMS.map((t) => (
            <div key={t.slug} className="border border-ice-line bg-ice-panel p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="font-display text-lg">{t.name}</div>
                {link(t.slug)}
              </div>
              <div className="text-xs text-muted">{`${t.record} · ${t.pf} PF · Draft ${t.grade}`}</div>
              <p className="text-sm mt-1">{tone === "chirps" ? t.chirp : t.clean}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
