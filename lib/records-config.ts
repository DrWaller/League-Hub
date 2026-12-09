// The league changed its scoring slightly in 2021, so day-by-day records only count from that season on
// (the earlier seasons would otherwise fill the all-time lists). Change this one number to move the cutoff.
export const NIGHT_RECORDS_FROM_SEASON = 2021;

// First scoring day of each season (YYYY-MM-DD), when the league's Week 1 starts later than the NHL's opening
// night. Nights before it are pre-season for the league, so the night-based award races skip them. Key is the
// season's end year (2027 = 2026-27). A season not listed falls back to the opening night saved on Week Days.
export const LEAGUE_FIRST_NIGHT: Record<number, string> = {
  2027: "2026-10-05",
};
