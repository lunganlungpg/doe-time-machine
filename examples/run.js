// Rebuild results/ and assets/: node examples/run.js [--quick]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as T from "../src/index.js";
import { BLUE, GREY, ORANGE, QUICK, ROOT, panel, save, table, text } from "./figs.js";

const range = (n) => Array.from({ length: n }, (_, i) => i);
const DRAWS = QUICK ? 200 : 20000;
const PER_HECTARE = 0.45359237 / (4046.8564224 / 500) / 0.1; // lb per plot -> tonnes per hectare

// 1. Tea
table(
  "tea",
  ["fixed", "coin", "pairs"].flatMap((way) =>
    [8, 12, 16, 20].map((cups) => {
      const t = [0.7, 0.8, 0.9].map((s) => T.teaTest(way, cups, s, { draws: DRAWS }));
      return {
        served: way,
        cups,
        right_needed: t[0].need > t[0].best ? "never" : t[0].need,
        level: t[0].level,
        power_70: t[0].power,
        power_80: t[1].power,
        power_90: t[2].power,
      };
    }),
  ),
  3,
);

// 2. Barley
{
  const b = T.barley();
  table("barley", [
    {
      pairs: b.n,
      difference: b.difference,
      se_pairs: b.sePaired,
      se_without_pairs: b.seApart,
      t: b.t,
      p_student: b.p,
      p_exact: b.pExact,
      farms_replaced_by_one_pair: b.farmsForOnePair,
    },
  ]);
  const u = T.random(3);
  table(
    "barley_farms",
    [5, 10, 15, 20, 30, 40, 50, 100, 200].map((n) => {
      // new sets of farms, drawn from the 51 with replacement
      const farm = () => T.BARLEY[Math.floor(u() * T.BARLEY.length)];
      const N = QUICK ? 100 : 4000;
      let [a, c] = [0, 0];
      for (let k = 0; k < N; k++) {
        const s = range(n).map(farm);
        const r = T.barley(s);
        a += r.difference > 0 && r.p < 0.05;
        // without pairs: Archer on some farms, Goldthorpe on others
        const [x, y] = [s.map((f) => f[3]), range(n).map(() => farm()[4])];
        const t = (T.mean(x) - T.mean(y)) / Math.sqrt((T.variance(x) + T.variance(y)) / n);
        c += t > 0 && T.studentTail(t, 2 * n - 2) < 0.05;
      }
      return { plots_of_each_variety: n, found_with_pairs: a / N, found_without_pairs: c / N };
    }),
    3,
  );
}

// 3. Rothamsted
const strip = T.stripError() * PER_HECTARE;
{
  const b = T.BROADBALK;
  const pair = (p, q) => {
    const d = b[p].map((x, i) => x - b[q][i]);
    return {
      comparison: `${p} - ${q}`,
      difference: T.mean(d),
      error_from_years: Math.sqrt(T.variance(d) / d.length),
      error_from_place: strip,
    };
  };
  table(
    "broadbalk",
    [pair("P02", "P03"), pair("P07", "P10"), pair("P08", "P07"), pair("P07", "P13")],
    3,
  );
}
const designs = [];
for (const [name, Y] of [
  ["grain", T.WHEAT_GRAIN],
  ["straw", T.WHEAT_STRAW],
]) {
  const F = T.combine(Y, 4, 5);
  const row = (design, plots, e) =>
    designs.push({ crop: name, design, plots, error_t_ha: e * PER_HECTARE });
  for (const k of ["strips", "diagonal", "random", "blocks", "latin"])
    row(T.LAYOUTS[k].name, k === "strips" ? 5 : 25, T.layoutError(F, k, DRAWS));
  for (const [h, w] of QUICK
    ? [[4, 5]]
    : [
        [4, 5],
        [2, 5],
        [4, 1],
      ]) {
    const G = T.combine(Y, h, w);
    const plots = G.length * G[0].length;
    if (plots > 25) row("random blocks, smaller plots", plots, T.gridError(G, 5, { draws: DRAWS }));
    row(
      "random blocks, neighbours in the analysis",
      plots,
      T.gridError(G, 5, { analysis: "neighbours", draws: QUICK ? 50 : 1000 }),
    );
  }
}
for (const r of designs) {
  const ref = designs.find((q) => q.crop === r.crop && q.design === "random blocks");
  r.land_saved = 1 - (r.error_t_ha / ref.error_t_ha) ** 2;
}
table("rothamsted", designs, 3);

// 4. Peas
table(
  "peas",
  T.peas().list.map((r) => ({ trait: r.trait, plants: r.n, ratio: r.ratio, chi_squared: r.chi })),
  4,
);
{
  const p = T.peas();
  const q = T.peasTested();
  table("peas_total", [
    {
      test: "seven crosses against 3:1",
      chi_squared: p.total,
      df: p.df,
      chance_of_a_better_fit: p.closer,
      p: 1 - p.closer,
    },
    {
      test: "600 plants against 1:2",
      chi_squared: q.chiSimple,
      df: 1,
      chance_of_a_better_fit: 1 - q.pSimple,
      p: q.pSimple,
    },
    {
      test: "600 plants with mixed plants that look pure",
      chi_squared: q.chiCorrect,
      df: 1,
      chance_of_a_better_fit: 1 - q.pCorrect,
      p: q.pCorrect,
    },
  ]);
  table(
    "offspring",
    [2, 4, 6, 8, 10, 12, 15, 20].map((k) => ({
      offspring: k,
      mixed_plants_that_look_pure: T.looksPure(k),
      error: T.offspringError(k),
    })),
    3,
  );
}

if (!QUICK) {
  // comparison with R
  const b = T.barley();
  const p = T.peas();
  const q = T.peasTested();
  mkdirSync(join(ROOT, "r"), { recursive: true });
  writeFileSync(
    join(ROOT, "r", "barley.csv"),
    "year,farmer,place,archer,goldthorpe\n" + T.BARLEY.map((r) => r.join(",")).join("\n") + "\n",
  );
  writeFileSync(
    join(ROOT, "r", "wheat.csv"),
    T.WHEAT_GRAIN.map((r) => r.join(",")).join("\n") + "\n",
  );
  const F = T.combine(T.WHEAT_GRAIN, 4, 5);
  writeFileSync(
    join(ROOT, "r", "expected.csv"),
    "name,value\n" +
      Object.entries({
        tea: T.teaChance(4, 4),
        barley_t: b.t,
        barley_p: b.p,
        peas_chi: p.total,
        peas_closer: p.closer,
        tested_chi: q.chiCorrect,
        tested_p: q.pCorrect,
        random: T.layoutErrorExact(F, "random"),
        blocks: T.layoutErrorExact(F, "blocks"),
        latin: T.layoutErrorExact(F, "latin"),
      })
        .map(([k, v]) => `${k},${v}`)
        .join("\n") +
      "\n",
  );

  // figure
  const lo = 2.7;
  const hi = 5.2;
  const mix = (t) => {
    const c = [
      [236, 235, 230],
      [37, 125, 224],
    ];
    return `rgb(${[0, 1, 2].map((k) => Math.round(c[0][k] + (c[1][k] - c[0][k]) * Math.min(1, Math.max(0, t)))).join(",")})`;
  };
  let map = text(160, 18, "Wheat without treatments, 1910", { size: 14, anchor: "middle" });
  T.WHEAT_GRAIN.forEach((r, i) =>
    r.forEach(
      (y, j) =>
        (map += `<rect x="${10 + 12 * j}" y="${34 + 12 * i}" width="11.4" height="11.4" fill="${mix((y - lo) / (hi - lo))}"/>`),
    ),
  );
  map += text(160, 292, "one square: 8 ft × 10.8 ft, dark: more grain", {
    size: 11,
    anchor: "middle",
    fill: "#5f5f5f",
  });
  const u = T.random(1);
  const signs = range(40000).map(() =>
    T.mean(T.BARLEY.map((r) => (r[3] - r[4]) * (u() < 0.5 ? 1 : -1))),
  );
  const bins = range(33).map((i) => -16.5 + i + 0.5);
  const flip = panel({
    w: 380,
    title: "Barley: 51 coin tosses instead of names",
    x: [-17, 17],
    y: [0, 0.13],
    yt: [],
    xl: "mean difference, stones per acre",
    series: [
      {
        bar: 1,
        color: GREY,
        pts: bins.map((m) => [
          m,
          signs.filter((s) => Math.abs(s - m) <= 0.5).length / signs.length,
        ]),
      },
    ],
    marks: [{ x: 13.37, label: "Archer won by 13.4", left: true }],
  });
  const g = designs.filter((r) => r.crop === "grain");
  const pick = [
    ["one strip each (1843)", "one long strip each", 5],
    ["random blocks, 25 plots", "random blocks", 25],
    ["Latin square, 25 plots", "Latin square", 25],
    ["blocks, 50 plots", "random blocks, smaller plots", 50],
    ["the same, neighbours used", "random blocks, neighbours in the analysis", 50],
  ].map(([label, d, n]) => [label, g.find((r) => r.design === d && r.plots === n).error_t_ha]);
  let bars = text(210, 18, "The same field with five treatments", { size: 14, anchor: "middle" });
  pick.forEach(([label, e], i) => {
    const y = 48 + 40 * i;
    bars +=
      text(178, y + 14, label, { anchor: "end", size: 11.5 }) +
      `<rect x="186" y="${y}" width="${(e * 1150).toFixed(1)}" height="20" rx="3" fill="${i < 1 ? ORANGE : BLUE}"/>` +
      text((192 + e * 1150).toFixed(1), y + 14, e.toFixed(3), { size: 11.5 });
  });
  bars += text(210, 268, "error of a difference, tonnes per hectare", {
    size: 12,
    anchor: "middle",
  });
  save("history", [{ svg: map, w: 320, h: 300 }, flip, { svg: bars, w: 420, h: 300 }]);
}
