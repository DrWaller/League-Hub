// Holiday Wrapped 2026: a frozen snapshot of the season as of Dec 24, so the chirps always match the numbers
// and nothing is recomputed from ESPN. Edit the text here.

export interface Item { kicker: string; title: string; naughty: string; nice: string }
export interface WrappedTeam {
  slug: string; name: string; record: string; pf: string; efficiency: string; xWins: string; grade: string; bestPick: string; naughty: string; nice: string;
}

export const AS_OF = "Season so far · Dec 24, 2026";

export const SECTIONS: { key: string; title: string; items: Item[] }[] = [
  { key: "league", title: "League highlights", items: [
    { kicker: "Biggest night", title: "Sam Bennett · 8.70", naughty: "Three goals and an assist on Nov 21. Sandy Suns will be bringing this up until spring.", nice: "Three goals and an assist on Nov 21. The best single night so far, take a bow." },
    { kicker: "Biggest team week", title: "Carter's Club · 123.00", naughty: "Week 4. Randy's 18-Wheelers put up a respectable 85.30 and lost by 37.70.", nice: "Week 4, the highest weekly score of the season. A monster effort." },
    { kicker: "Best pickup", title: "Seth Jones · 62.95 pts", naughty: "Added by the Mighty Quinns on Oct 11. Nine of you watched him sit there.", nice: "A sharp Oct 11 add by the Mighty Quinns, with 28 starts since." },
    { kicker: "Hart watch", title: "McDavid · +76.32 VOR", naughty: "McDavid is leading. Shocking. Truly nobody saw this coming.", nice: "Connor McDavid is putting on a show for the Pylons and leads the Hart race." },
    { kicker: "Steal of the draft", title: "Cole Hutson · pick 116", naughty: "Now ranked #17. Randy's 18-Wheelers ask that we discuss this and nothing else.", nice: "Now ranked #17. Brilliant late pick by Randy's 18-Wheelers." },
  ] },
  { key: "awards", title: "Award races", items: [
    { kicker: "Norris", title: "Evan Bouchard · +63.59 VOR", naughty: "Up 17.46 VOR. Every other defenseman is now playing for second.", nice: "Way out front among defensemen, up 17.46 VOR for Reinhart of the Cards." },
    { kicker: "Vezina", title: "Joel Hofer · +44.19 VOR", naughty: "Oettinger trails by 1.03 VOR. One bad night and this joke is about someone else.", nice: "A great start in net for Carter's Club, 1.03 ahead of Jake Oettinger." },
    { kicker: "Art Ross", title: "McDavid · 122.50 pts", naughty: "All Draisaitl wants for Christmas is 6.20 points. McDavid is not feeling generous.", nice: "Another brilliant run, 6.20 points ahead of Leon Draisaitl." },
    { kicker: "Presidents' Trophy", title: "Mighty Quinns · 7-4", naughty: "Three teams are 7-4. The Quinns would like you to check points for.", nice: "First on points for with 1,000.70. A superb first half." },
    { kicker: "Fantasy Monster", title: "Adrian Kempe · 2 nights", naughty: "Gauthier and Schaefer have two as well. The Pylons own both and still don't lead.", nice: "Two monster nights, leading on the best-night tiebreak. Nicely done." },
  ] },
  { key: "extras", title: "Luck, bench & draft", items: [
    { kicker: "Unluckiest", title: "DANtastic SENSations", naughty: "4 wins, 5.7 expected. The schedule put coal in your stocking.", nice: "4 wins but played like 5.7. Better bounces are coming." },
    { kicker: "Luckiest", title: "Farsta Strand Consiglieres", naughty: "6 wins, 3.3 expected. Santa came early.", nice: "6 wins and finding ways to get it done. Clutch." },
    { kicker: "Bench watch", title: "Sandy Suns · 91.2%", naughty: "78.70 points left on the bench. That bench had a great season.", nice: "Still 7-4, with even more points waiting on the bench." },
    { kicker: "Draft report card", title: "Pylons A+ · Farsta F", naughty: "One room did its homework. One room copied the wrong sheet.", nice: "The Pylons nailed it, and Farsta has a whole half to prove the grade wrong." },
    { kicker: "Toughest pick", title: "Jesper Bratt · pick 13", naughty: "Currently ranked 206th. Sandy Suns are accepting thoughts and prayers.", nice: "Plenty of season left for a bounce back." },
  ] },
];

export const TEAMS: WrappedTeam[] = [
  { slug: "quinns", name: "Mighty Quinns", record: "7-4", pf: "1,000.70", efficiency: "97.4%", xWins: "7.7", grade: "D", bestPick: "Luke Hughes (#95)", naughty: "First past 1,000 and setting 97.4% of a perfect lineup. Please get a hobby.", nice: "First in points and in lineup efficiency. Outstanding." },
  { slug: "carters", name: "Carter's Club", record: "7-4", pf: "915.60", efficiency: "94.0%", xWins: "6.1", grade: "A", bestPick: "Leon Draisaitl (#7)", naughty: "Draisaitl at 7: genius. Slafkovsky at 24: we don't talk about it.", nice: "Tied for the best record, and the Draisaitl pick has been a gem." },
  { slug: "suns", name: "Sandy Suns", record: "7-4", pf: "892.90", efficiency: "91.2%", xWins: "6.2", grade: "B-", bestPick: "Will Cuylle (#93)", naughty: "Outscored on the season and somehow 7-4. Don't ask questions.", nice: "Tied for the best record with the league's top goalie tandem." },
  { slug: "pylons", name: "Ottawa Angry Pylons", record: "6-5", pf: "970.35", efficiency: "93.8%", xWins: "7.6", grade: "A+", bestPick: "Bo Horvat (#90)", naughty: "A+ draft, McDavid, and a three-game losing streak. Living up to the name.", nice: "Second in points, top draft grade and the Hart leader. Loaded." },
  { slug: "reinhart", name: "Reinhart of the Cards", record: "6-5", pf: "910.20", efficiency: "93.2%", xWins: "6.6", grade: "A", bestPick: "Evan Bouchard (#9)", naughty: "Drafted Bouchard, has mentioned it once or twice. Probably.", nice: "A strong draft and the league's top defenseman in Bouchard." },
  { slug: "pandas", name: "Toronto Trash Pandas", record: "6-5", pf: "829.95", efficiency: "93.4%", xWins: "4.3", grade: "C+", bestPick: "Alex Laferriere (#100)", naughty: "Four straight wins with pick 40, Ovechkin, ranked 238th. Imagine if he helped.", nice: "Four straight wins. The hottest team in the league." },
  { slug: "farsta", name: "Farsta Strand Consiglieres", record: "6-5", pf: "794.60", efficiency: "91.6%", xWins: "3.3", grade: "F", bestPick: "Roman Josi (#32)", naughty: "Second-fewest points, six wins. The Consiglieres know a guy.", nice: "In the hunt at 6-5, and the Josi pick was excellent." },
  { slug: "dantastic", name: "DANtastic SENSations", record: "4-7", pf: "869.25", efficiency: "94.8%", xWins: "5.7", grade: "C", bestPick: "Jackson LaCombe (#63)", naughty: "Sets a 94.8% lineup and is still 4-7. Painful.", nice: "Second-best lineup setting in the league. Wins are on the way." },
  { slug: "randys", name: "Randy's 18-Wheelers", record: "3-8", pf: "862.50", efficiency: "93.4%", xWins: "4.4", grade: "B", bestPick: "Cole Hutson (#116)", naughty: "Five straight losses. Someone check the brakes on all 18 wheels.", nice: "Found the steal of the draft in Cole Hutson. Great eye." },
  { slug: "hagel", name: "Hagel and Cream Cheese", record: "3-8", pf: "782.80", efficiency: "92.3%", xWins: "3.0", grade: "C-", bestPick: "Ryan O'Reilly (#127)", naughty: "Last in points, 48.00 from the top two goalies. That's a lot of hole for one bagel.", nice: "Ryan O'Reilly at 127 was a smart pick, with lots of room to climb." },
];
