import { NextRequest } from "next/server";
import { getTierDirectory } from "@/lib/team-makeup";
import { getLeagueMeta } from "@/lib/espn";
import { checkHeadshots } from "@/lib/headshots";
import { computeMoves, pickMoves, type Cut } from "@/lib/position-moves";
import { renderRisersFallers } from "@/lib/risers-image";
import { seasonFooter } from "@/lib/portrait-graphics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Public (no login) graphic for the group chat: /api/cards/risers-fallers
// Optional: n (each side, 1-5, default 4), pos (C, LW, RW, D), avail (rostered | available), depth (30, 60, 0 = everyone),
// sort (impact | spots). Same ordering as the Risers & Fallers tab on the Rankings page.
export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams;
    const n = Math.max(1, Math.min(5, Number(q.get("n")) || 4));
    const pos = (q.get("pos") || "ALL").toUpperCase();
    const avail = q.get("avail") === "rostered" || q.get("avail") === "available" ? (q.get("avail") as "rostered" | "available") : "all";
    const depthRaw = q.get("depth");
    const depth = depthRaw === null ? 60 : Math.max(0, Math.min(500, Number(depthRaw) || 0));
    const sort = q.get("sort") === "spots" ? "spots" : "impact";
    const [dir, meta] = await Promise.all([getTierDirectory(), getLeagueMeta()]);
    if (!dir) return new Response("Couldn't load players from ESPN right now.", { status: 502 });
    const moves = computeMoves(dir.players, dir.tiers.cutoffs as unknown as Record<"F" | "D" | "G", Cut>);
    const risers = pickMoves(moves, { dir: "up", pos, avail, depth, sort }).slice(0, n);
    const fallers = pickMoves(moves, { dir: "down", pos, avail, depth, sort }).slice(0, n);
    if (risers.length === 0 && fallers.length === 0) return new Response("Nothing to show for those filters.", { status: 404 });
    const ids = [...risers, ...fallers].map((m) => m.p.id).filter((id) => id > 0);
    const headshots = ids.length ? await checkHeadshots(ids) : new Set<number>();
    const scope = [pos !== "ALL" ? pos : "", avail === "available" ? "free agents" : avail === "rostered" ? "rostered" : ""].filter(Boolean).join(" · ");
    return await renderRisersFallers({
      risers,
      fallers,
      subtitle: scope ? `Biggest moves since last season · ${scope}` : "Biggest moves since last season",
      footer: seasonFooter(meta.name, meta.season),
      headshots,
    });
  } catch (err) {
    console.error("Risers & fallers graphic failed", err);
    return new Response("Graphics generation failed: " + (err instanceof Error ? err.message : String(err)), { status: 500 });
  }
}
