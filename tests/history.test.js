import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "../src/index.js";

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test("tail functions against printed values", () => {
  near(T.chiSquaredTail(3.8415, 1), 0.05, 1e-5);
  near(T.chiSquaredTail(18.307, 10), 0.05, 1e-5);
  near(T.chiSquaredTail(2.138868, 7), 0.95176, 1e-5);
  near(T.studentTail(2.1448, 14), 0.05, 1e-5);
  near(T.studentTail(12.7062, 1), 0.05, 1e-5);
  near(T.normalCdf(1.959964), 0.975, 1e-6);
  near(T.normalCdf(-1), 0.158655, 1e-6);
});

test("the tea: one chance in seventy", () => {
  near(T.teaChance(4, 4), 1 / 70, 1e-15);
  let s = 0;
  for (let k = 0; k <= 4; k++) s += T.teaChance(4, k);
  near(s, 1, 1e-12);
  const g = T.teaTest("fixed", 8, 0.5);
  assert.equal(g.need, 4); // only a perfect answer convinces at 5 %
  near(g.power, 1 / 70, 0.004); // a guesser succeeds as often as the table says
  assert.equal(T.teaTest("pairs", 8, 0.99).power, 0); // four pairs can never convince
  assert.ok(T.teaTest("fixed", 12, 0.9).power > T.teaTest("fixed", 8, 0.9).power);
});

test("sign flips: Fisher's exact result for Darwin's maize", () => {
  // Darwin (1876), differences of 15 pairs in eighths of an inch; Fisher (1935), chapter 3
  const d = [49, -67, 8, 16, 6, 23, 28, 41, 14, 29, 56, 24, 75, 60, -48];
  near(T.signFlipTest(d), 1726 / 32768, 1e-12);
  // and by listing all patterns for a small case
  const e = [3, 1, -2, 5];
  let n = 0;
  for (let m = 0; m < 16; m++) {
    const s = e.reduce((a, x, i) => a + Math.abs(x) * (m & (1 << i) ? 1 : -1), 0);
    n += Math.abs(s) >= 7;
  }
  near(T.signFlipTest(e), n / 16, 1e-12);
});

test("barley data and analysis", () => {
  assert.equal(T.BARLEY.length, 51);
  const b = T.barley();
  near(b.difference, 13.3725, 1e-3);
  near(b.t, 3.932, 1e-3);
  assert.ok(b.pExact < 0.001);
  assert.ok(b.farmsForOnePair > 4 && b.farmsForOnePair < 4.5);
});

test("the wheat field is complete", () => {
  assert.equal(T.WHEAT_GRAIN.length, 20);
  assert.ok(T.WHEAT_GRAIN.every((r) => r.length === 25));
  near(T.mean(T.WHEAT_GRAIN.flat()), 3.949, 0.001); // Mercer and Hall: 3.95 lb
  near(Math.sqrt(T.variance(T.WHEAT_GRAIN.flat())), 0.458, 0.001);
});

test("random layouts have the error that the analysis of variance predicts", () => {
  for (const Y of [T.WHEAT_GRAIN, T.WHEAT_STRAW]) {
    const F = T.combine(Y, 4, 5);
    for (const k of ["strips", "random", "blocks", "latin"])
      near(T.layoutError(F, k, 6000) / T.layoutErrorExact(F, k), 1, 0.03);
  }
});

test("layouts are what they claim to be", () => {
  const u = T.random(4);
  const each = (r) => new Set(r).size === 5;
  const col = (L) => L[0].map((_, j) => L.map((r) => r[j]));
  for (const k of ["latin", "diagonal"]) {
    const L = T.LAYOUTS[k].make(5, u);
    assert.ok(L.every(each) && col(L).every(each), k);
  }
  assert.ok(T.LAYOUTS.blocks.make(5, u).every(each));
  assert.ok(col(T.LAYOUTS.strips.make(5, u)).every((c) => new Set(c).size === 1));
  const n = [0, 0, 0, 0, 0];
  T.LAYOUTS.random
    .make(5, u)
    .flat()
    .forEach((t) => n[t]++);
  assert.deepEqual(n, [5, 5, 5, 5, 5]);
});

test("the neighbour analysis does not change real differences", () => {
  // generalised least squares must return the plain difference on a field without any trend
  const Y = T.combine(T.WHEAT_GRAIN, 4, 5);
  const flat = Y.map((r) => r.map(() => 7));
  const near_ = T.neighbourhood(Y);
  near(T.gridError(flat, 5, { analysis: "neighbours", near: near_, draws: 20 }), 0, 1e-9);
  const a = T.gridError(Y, 5, { analysis: "neighbours", near: near_, draws: 400 });
  assert.ok(a < 0.8 * T.gridError(Y, 5, { draws: 400 }));
});

test("peas", () => {
  const p = T.peas();
  near(p.total, 2.1389, 1e-4);
  near(p.closer, 0.0482, 1e-4);
  const q = T.peasTested();
  assert.equal(q.pure + q.mixed, 600);
  near(q.expected, 0.37088, 1e-5);
  near(q.chiSimple, 0.0075, 1e-9);
  near(T.looksPure(10), 0.0563, 1e-4);
});

test("Broadbalk has 74 years for each plot", () => {
  for (const y of Object.values(T.BROADBALK)) assert.equal(y.length, 74);
  assert.ok(T.mean(T.BROADBALK.P08) > 2.5 * T.mean(T.BROADBALK.P03));
});

test("tables contain all data and can be read back", () => {
  const read = (name) => {
    const cells = (l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1]);
    const [head, ...rows] = T.csv(name).trim().split("\n");
    const k = head.split(",");
    return rows.map((r) =>
      Object.fromEntries(k.map((c, i) => [c, cells(r)[i].replace(/^"|"$/g, "")])),
    );
  };
  const wheat = read("wheat");
  assert.equal(wheat.length, 500);
  assert.equal(+wheat[27].grain, T.WHEAT_GRAIN[1][2]);
  assert.equal(+wheat[499].straw, T.WHEAT_STRAW[19][24]);
  const barley = read("barley");
  assert.equal(barley.length, 102);
  const mean = (v) => T.mean(barley.filter((r) => r.variety === v).map((r) => +r.yield));
  const D = T.mean(T.BARLEY.map((r) => r[3] - r[4]));
  assert.ok(Math.abs(mean("Archer") - mean("Goldthorpe") - D) < 1e-9);
  const broad = read("broadbalk");
  assert.equal(broad.length, 8 * 74);
  assert.deepEqual([broad[0].year, broad[73].year], ["1852", "1925"]);
  assert.ok(broad.some((r) => r.treatment === "minerals, no nitrogen")); // a comma inside
  assert.equal(read("peas").length, 7);
  assert.equal(read("peas-tested").length, 6);
  assert.throws(() => T.csv("rice"), /try barley/);
});
