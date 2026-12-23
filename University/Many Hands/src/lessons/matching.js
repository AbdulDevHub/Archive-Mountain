import { now, together } from "../lab.js";
import { intoPiles } from "../tasks.js";
import { $, bars, choose, lesson, ms, times, whole } from "./ui.js";

const CREW = 4;
const SETS = { few: { members: 20000, sales: 3000000 }, many: { members: 800000, sales: 1500000 } };

const fillWays = bars($("match-ways"), {
  compare: { name: "Compare Everything", note: "Go through the members again for every sale." },
  sort: { name: "Sort Both, Then Walk", note: "Two sorted lists can be read side by side." },
  lookup: { name: "Look Them Up", note: "Put the members in a table that says where each one is." },
});
const fillShare = bars($("match-share"), {
  alone: { name: "One Worker" },
  copy: { name: "Everyone Gets All Members", note: "Only the sales are divided." },
  piles: { name: "Both Lists Cut By Number", note: "Worker 1 gets the lowest member numbers, and so on." },
});
const set = choose($("match-set"), "match-set", { few: "Few Members", many: "Many Members" }, () => go());

/** Members get every second number, so half the sales are by people without a membership. */
function makeLists({ members, sales }) {
  const ids = Int32Array.from({ length: members }, (_, i) => i * 2);
  for (let i = members - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return {
    members: ids.map((id) => id * 2 + (Math.random() < 0.25 ? 1 : 0)),
    sales: Int32Array.from({ length: sales }, () => Math.floor(Math.random() * members * 2)),
  };
}

let small;

const go = lesson("matching", async () => {
  if (!small) {
    const lists = makeLists({ members: 5000, sales: 24000 });
    const found = {};
    for (const method of ["compare", "sort", "lookup"]) {
      for (let round = 0; round < (method === "compare" ? 1 : 3); round++) {
        const [{ start, end }] = await together([{ task: "match", ...lists, method }]);
        found[method] = Math.min(end - start, found[method] ?? Infinity);
      }
    }
    fillWays(Object.fromEntries(Object.entries(found).map(([key, t]) => [key, { parts: [t], text: ms(t) }])));
    small = lists;
    $("match-note").textContent = `Looking members up was ${times(found.compare / found.lookup)} faster than comparing everything, before anyone shared any work. A better method often beats more workers.`;
  }

  const { members, sales } = makeLists(SETS[set()]);
  const ids = members.length * 2;
  const cut = (list, w, n) => list.slice((list.length * w) / n, (list.length * (w + 1)) / n);
  const each = (n, make) => Array.from({ length: n }, (_, w) => ({ task: "match", method: "lookup", ...make(w) }));
  const ways = {
    alone: () => each(1, () => ({ members, sales })),
    copy: () => each(CREW, (w) => ({ members, sales: cut(sales, w, CREW) })),
    piles: () => {
      const m = intoPiles(members, (v) => v >> 1, ids, CREW);
      const s = intoPiles(sales, (v) => v, ids, CREW);
      return each(CREW, (w) => ({ members: m[w], sales: s[w] }));
    },
  };
  await together(each(CREW, () => small)); // wake everyone up first
  const best = {};
  let gold;
  for (let round = 0; round < 2; round++) {
    for (const [way, jobs] of Object.entries(ways)) {
      const zero = now();
      const team = await together(jobs());
      const matching = Math.max(...team.map((r) => r.end - r.start));
      const total = Math.max(...team.map((r) => r.end)) - zero;
      gold = team.reduce((sum, r) => sum + r.gold, 0);
      if (total < (best[way]?.total ?? Infinity)) best[way] = { total, matching };
    }
  }
  fillShare(Object.fromEntries(Object.entries(best).map(([way, b]) => [way, { parts: [b.total - b.matching, b.matching], text: ms(b.total) }])));
  const quickest = Object.keys(best).reduce((a, b) => (best[b].total < best[a].total ? b : a));
  $("share-note").textContent =
    `${whole(sales.length)} sales, ${whole(members.length)} members, and ${whole(gold)} sales with a gold card. ` +
    {
      alone: "One worker won. Handing the lists out took longer than the matching it saved.",
      copy: "Copying the members to everyone won, because the time it takes to cut both lists into piles never pays off here.",
      piles: "Cutting both lists won, because nobody has to build a table of all the members.",
    }[quickest];
});
