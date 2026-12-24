"use client";

import { useState } from "react";
import { SECTIONS, TEAMS } from "@/lib/wrapped";

const CARDS = [...SECTIONS.map((s) => ({ key: s.key, title: s.title })), ...TEAMS.map((t) => ({ key: t.slug, title: t.name }))];
const url = (key: string) => `/api/cards/wrapped?card=${key}&v=3`;
const fileName = (key: string, i: number) => `wrapped-${String(i + 1).padStart(2, "0")}-${key}.png`;

export default function Wrapped() {
  const [files, setFiles] = useState<File[] | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Two taps on purpose: phones only open the share sheet straight from a tap, so the images are fetched first.
  async function prepare() {
    setError("");
    setDone(0);
    try {
      const out: File[] = [];
      for (let i = 0; i < CARDS.length; i++) {
        const res = await fetch(url(CARDS[i].key));
        if (!res.ok) throw new Error(CARDS[i].title);
        out.push(new File([await res.blob()], fileName(CARDS[i].key, i), { type: "image/png" }));
        setDone(i + 1);
      }
      setFiles(out);
    } catch (e) {
      setError(`Couldn't make the ${e instanceof Error ? e.message : ""} card. Try again.`);
      setDone(null);
    }
  }

  async function saveAll() {
    if (!files) return;
    if (navigator.canShare?.({ files })) {
      try {
        await navigator.share({ files });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    for (const f of files) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      a.click();
      await new Promise((r) => setTimeout(r, 400));
      URL.revokeObjectURL(a.href);
    }
  }

  return (
    <div className="space-y-6">
      <button onClick={files ? saveAll : prepare} disabled={done !== null && !files} className="w-full bg-center-red text-white py-3 font-medium">
        {files ? `Share or save all ${files.length} cards` : done === null ? `Get all ${CARDS.length} cards` : `Wrapping ${done} of ${CARDS.length}…`}
      </button>
      {error && <p className="text-sm text-center-red">{error}</p>}
      {CARDS.map((c, i) => (
        <figure key={c.key}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url(c.key)} alt={c.title} loading="lazy" className="w-full" style={{ aspectRatio: "1080 / 1350" }} />
          <a href={url(c.key)} download={fileName(c.key, i)} className="block text-right text-sm text-rink hover:underline mt-1">
            Download
          </a>
        </figure>
      ))}
    </div>
  );
}
