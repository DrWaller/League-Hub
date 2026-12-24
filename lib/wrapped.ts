// Holiday Wrapped 2026: a frozen snapshot of the season as of Dec 24, so the chirps always match the numbers
// and nothing is recomputed from ESPN. Edit the text here.

export type Tone = "chirps" | "clean";
export interface Item { kicker: string; title: string; chirp: string; clean: string }
export interface WrappedTeam {
  slug: string; name: string; record: string; pf: string; efficiency: string; xWins: string; grade: string; bestPick: string; chirp: string; clean: string;
}

export const AS_OF = "Season so far · Dec 24, 2026";

export const SECTIONS: { key: string; title: string; items: Item[] }[] = [
  { key: "league", title: "League highlights", items: [
    { kicker: "Biggest night", title: "Sam Bennett · 8.70", chirp: "Three goals and an assist on Nov 21. Sandy Suns will be bringing this up until spring.", clean: "Three goals and an assist on Nov 21, the best single night so far." },
    { kicker: "Biggest team week", title: "Carter's Club · 123.00", chirp: "Week 4. Randy's 18-Wheelers put up 85.30 and never had a chance.", clean: "Week 4, the highest weekly score of the season." },
    { kicker: "Best pickup", title: "Seth Jones · 62.95 pts", chirp: "Added by the Mighty Quinns on Oct 11. Nine of you watched him sit there.", clean: "Added by the Mighty Quinns on Oct 11, with 28 starts since." },
    { kicker: "Hart watch", title: "McDavid · +76.32 VOR", chirp: "The Pylons have McDavid and are 6-5. Impressive, in a way.", clean: "Connor McDavid leads the Hart race, ahead of Leon Draisaitl." },
    { kicker: "Steal of the draft", title: "Cole Hutson · pick 116", chirp: "Now ranked #17. Randy's 18-Wheelers would like this to be the headline, please.", clean: "Now ranked #17, +27.02 VOR over his draft slot." },
  ] },
  { key: "awards", title: "Award races", items: [
    { kicker: "Norris", title: "Evan Bouchard · +63.59 VOR", chirp: "Reinhart of the Cards in front, and the rest of the blue line can't see him.", clean: "Leads all defensemen by 17.46 VOR for Reinhart of the Cards." },
    { kicker: "Vezina", title: "Joel Hofer · +44.19 VOR", chirp: "Jake Oettinger is 1.03 back. Nobody in either room is relaxing.", clean: "Leads for Carter's Club, 1.03 ahead of Jake Oettinger." },
    { kicker: "Art Ross", title: "McDavid · 122.50 pts", chirp: "Draisaitl is 6.20 behind. Old habits.", clean: "6.20 points ahead of Leon Draisaitl." },
    { kicker: "Presidents' Trophy", title: "Mighty Quinns · 7-4", chirp: "Three teams are 7-4. The Quinns would like you to check points for.", clean: "First of three 7-4 teams on points for (1,000.70)." },
    { kicker: "Fantasy Monster", title: "Adrian Kempe · 2 nights", chirp: "Tied on monster nights, ahead on bragging rights. Trash Pandas approve.", clean: "Leads the monster-night race on the best-night tiebreak." },
  ] },
  { key: "extras", title: "Luck, bench & draft", items: [
    { kicker: "Unluckiest", title: "DANtastic SENSations", chirp: "4 wins, 5.7 expected. The schedule put coal in your stocking.", clean: "4 wins against 5.7 expected." },
    { kicker: "Luckiest", title: "Farsta Strand Consiglieres", chirp: "6 wins, 3.3 expected. Santa came early.", clean: "6 wins against 3.3 expected." },
    { kicker: "Bench watch", title: "Sandy Suns · 91.2%", chirp: "78.70 points left on the bench. That bench had a great season.", clean: "Lineup efficiency leader is the Mighty Quinns at 97.4%; the Suns have the most room." },
    { kicker: "Draft report card", title: "Pylons A+ · Farsta F", chirp: "One room did its homework. One room copied the wrong sheet.", clean: "Best and toughest draft grades so far." },
    { kicker: "Toughest pick", title: "Jesper Bratt · pick 13", chirp: "Currently ranked 206th. Sandy Suns are accepting thoughts and prayers.", clean: "Currently ranked 206th for Sandy Suns." },
  ] },
];

export const TEAMS: WrappedTeam[] = [
  { slug: "quinns", name: "Mighty Quinns", record: "7-4", pf: "1,000.70", efficiency: "97.4%", xWins: "7.7", grade: "D", bestPick: "Luke Hughes (#95)", chirp: "First past 1,000 and setting 97.4% of a perfect lineup. Please get a hobby.", clean: "First in points and in lineup efficiency." },
  { slug: "carters", name: "Carter's Club", record: "7-4", pf: "915.60", efficiency: "94.0%", xWins: "6.1", grade: "A", bestPick: "Leon Draisaitl (#7)", chirp: "Draisaitl at 7: genius. Slafkovsky at 24: we don't talk about it.", clean: "Draisaitl has beaten his draft slot by 26.19 VOR." },
  { slug: "suns", name: "Sandy Suns", record: "7-4", pf: "892.90", efficiency: "91.2%", xWins: "6.2", grade: "B-", bestPick: "Will Cuylle (#93)", chirp: "Elite goalies. Jesper Bratt at 13 is currently ranked 206th.", clean: "The league's top goalie tandem at 127.40 pts." },
  { slug: "pylons", name: "Ottawa Angry Pylons", record: "6-5", pf: "970.35", efficiency: "93.8%", xWins: "7.6", grade: "A+", bestPick: "Bo Horvat (#90)", chirp: "A+ draft, McDavid, and a three-game losing streak. Living up to the name.", clean: "Second in points, top draft grade and the Hart leader." },
  { slug: "reinhart", name: "Reinhart of the Cards", record: "6-5", pf: "910.20", efficiency: "93.2%", xWins: "6.6", grade: "A", bestPick: "Evan Bouchard (#9)", chirp: "Drafted Bouchard, has mentioned it once or twice. Probably.", clean: "Bouchard leads the Norris race." },
  { slug: "pandas", name: "Toronto Trash Pandas", record: "6-5", pf: "829.95", efficiency: "93.4%", xWins: "4.3", grade: "C+", bestPick: "Alex Laferriere (#100)", chirp: "Four straight wins. Ovechkin at 40 is ranked 238th, but sure, hot streak.", clean: "On a four-game win streak." },
  { slug: "farsta", name: "Farsta Strand Consiglieres", record: "6-5", pf: "794.60", efficiency: "91.6%", xWins: "3.3", grade: "F", bestPick: "Roman Josi (#32)", chirp: "Expected wins: 3.3. Actual wins: 6. Santa came early.", clean: "6-5, with Josi ranked 10th after going 32nd." },
  { slug: "dantastic", name: "DANtastic SENSations", record: "4-7", pf: "869.25", efficiency: "94.8%", xWins: "5.7", grade: "C", bestPick: "Jackson LaCombe (#63)", chirp: "Should have about 5.7 wins. The schedule put coal in your stocking.", clean: "Unluckiest so far, and second in lineup efficiency." },
  { slug: "randys", name: "Randy's 18-Wheelers", record: "3-8", pf: "862.50", efficiency: "93.4%", xWins: "4.4", grade: "B", bestPick: "Cole Hutson (#116)", chirp: "Five straight losses. The trucks are in the ditch, but Hutson rules.", clean: "A rough stretch, but owns the draft's best pick." },
  { slug: "hagel", name: "Hagel and Cream Cheese", record: "3-8", pf: "782.80", efficiency: "92.3%", xWins: "3.0", grade: "C-", bestPick: "Ryan O'Reilly (#127)", chirp: "Last in points. The goalies combined for 48.00, so mostly cream cheese.", clean: "Room to climb in the second half, starting in net." },
];
