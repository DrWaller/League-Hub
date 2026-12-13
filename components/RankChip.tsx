// A position-rank badge. #1-3 are solid gold, #4-10 navy with gold type, the rest a quiet grey. Gold is the
// Superstar tier colour, so the top ranks use it sparingly: a solid fill only for the podium.
export default function RankChip({ rank, pos, title, className = "" }: { rank: number; pos: string; title?: string; className?: string }) {
  const style =
    rank <= 3
      ? "bg-gold text-rink font-bold ring-1 ring-rink/40"
      : rank <= 10
        ? "bg-rink text-gold font-semibold ring-1 ring-gold/50"
        : "bg-ice-panel text-muted font-medium";
  return (
    <span title={title} className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] leading-none font-tabular whitespace-nowrap ${style} ${className}`}>
      {rank === 1 ? <span aria-hidden="true">★</span> : null}
      <span className="opacity-75">{pos}</span>
      <span>#{rank}</span>
    </span>
  );
}
