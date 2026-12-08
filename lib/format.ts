// Fantasy points are always shown with two decimals (62.60, 1,851.00): player points move in 0.05 steps, so
// two decimals is exact. Use these instead of rounding by hand.
export const pts = (n: number) => n.toFixed(2);
export const ptsComma = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Every percentile shown on a graphic goes through this one rule: round DOWN and cap at 99, so a player is only
// shown as 99th once he is truly in the 99+ range (the Superstar cutoff) and nobody is ever shown as 100th.
export const pctDisplay = (pct: number) => Math.max(0, Math.min(99, Math.floor(pct)));

// 1st, 2nd, 3rd, 4th ... 11th, 12th, 13th ... 21st, 22nd, 101st.
export function ordinal(n: number): string {
  const v = Math.abs(Math.round(n));
  const teen = v % 100 >= 11 && v % 100 <= 13;
  const suffix = teen ? "th" : v % 10 === 1 ? "st" : v % 10 === 2 ? "nd" : v % 10 === 3 ? "rd" : "th";
  return `${Math.round(n)}${suffix}`;
}

// Month period names are typed by hand ("October" vs "November 2026"); show them all the same way, without the year.
export function periodName(label: string): string {
  return label.replace(/[\s,]*\b(19|20)\d{2}\b/g, "").trim() || label;
}
