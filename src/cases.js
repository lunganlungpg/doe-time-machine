// Four experiments, each with the calculation of its time and the questions of today.
import {
  choose,
  chiSquaredTail,
  mean,
  normal,
  normalCdf,
  random,
  shuffled,
  signFlipTest,
  studentTail,
  variance,
} from "./exact.js";
import { BARLEY, PEAS, PEAS_TESTED, WHEAT_GRAIN } from "./data.js";

const range = (n) => Array.from({ length: n }, (_, i) => i);

// ---------------------------------------------------------------- 1. The lady tasting tea

/** Chance of k right choices, if n of 2n cups had the milk first and she picks n by guessing. */
export const teaChance = (n, k) => choose(n, k) ** 2 / choose(2 * n, n);

/**
 * Three ways to serve 2n cups.
 * 'fixed': n of each kind, she knows that. 'coin': a coin for each cup. 'pairs': n pairs, one of each.
 * The skill is the chance that she is right about a single cup without further help.
 */
export function teaTest(way, cups, skill, { draws = 20000, seed = 1, alpha = 0.05 } = {}) {
  const n = cups / 2;
  // number of right answers that is needed, from the exact chance of guessing
  const chance =
    way === "fixed"
      ? range(n + 1).map((k) => teaChance(n, k))
      : way === "pairs"
        ? range(n + 1).map((k) => choose(n, k) / 2 ** n)
        : range(cups + 1).map((k) => choose(cups, k) / 2 ** cups);
  let need = chance.length;
  let p = 0;
  while (need > 0 && p + chance[need - 1] <= alpha) p += chance[--need];
  const u = random(seed);
  // each cup gives an impression, milk first is higher by d; skill = normalCdf(d / 2)
  let [lo, hi] = [0, 8];
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (normalCdf(m / 2) < skill) lo = m;
    else hi = m;
  }
  const d = skill <= 0.5 ? 0 : lo;
  let found = 0;
  if (need < chance.length)
    for (let k = 0; k < draws; k++) {
      let right = 0;
      if (way === "coin") for (let i = 0; i < cups; i++) right += normal(u) + d / 2 > 0;
      else if (way === "pairs") for (let i = 0; i < n; i++) right += d + Math.SQRT2 * normal(u) > 0;
      else {
        const milk = range(n).map(() => d + normal(u));
        const all = [...milk, ...range(n).map(() => normal(u))].sort((a, b) => b - a);
        right = milk.filter((x) => x >= all[n - 1]).length;
      }
      found += right >= need;
    }
  return { need, best: chance.length - 1, level: p, power: found / draws, perfect: chance.at(-1) };
}

// ---------------------------------------------------------------- 2. Barley for Guinness

/** Paired differences Archer - Goldthorpe, and what they would be worth without the pairs. */
export function barley(rows = BARLEY) {
  const d = rows.map((r) => r[3] - r[4]);
  const n = d.length;
  const paired = Math.sqrt(variance(d) / n);
  const apart = Math.sqrt((variance(rows.map((r) => r[3])) + variance(rows.map((r) => r[4]))) / n);
  const t = mean(d) / paired;
  return {
    n,
    difference: mean(d),
    sePaired: paired,
    seApart: apart,
    t,
    p: studentTail(t, n - 1),
    pExact: signFlipTest(d),
    /** farms without pairs that give the precision of one farm with a pair */
    farmsForOnePair: (apart / paired) ** 2,
  };
}

// ---------------------------------------------------------------- 3. Rothamsted

/** Sums of h x w neighbouring small plots. */
export const combine = (Y, h, w) =>
  range(Math.floor(Y.length / h)).map((i) =>
    range(Math.floor(Y[0].length / w)).map((j) => {
      let s = 0;
      for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) s += Y[i * h + a][j * w + b];
      return s / (h * w);
    }),
  );

/** Layouts of n treatments on an n x n field. Each call draws a new one. */
export const LAYOUTS = {
  strips: {
    name: "one long strip each",
    year: 1843,
    make: (n, u) => {
      const t = shuffled(range(n), u);
      return range(n).map(() => t.slice());
    },
  },
  diagonal: {
    name: "systematic diagonal",
    year: 1910,
    make: (n, u) => {
      const t = shuffled(range(n), u);
      const step = n % 2 && n % 3 ? 2 : 1; // knight's move where it exists
      return range(n).map((i) => range(n).map((j) => t[(j + step * i) % n]));
    },
  },
  random: {
    name: "completely random",
    year: 1925,
    make: (n, u) => {
      const t = shuffled(
        range(n * n).map((i) => i % n),
        u,
      );
      return range(n).map((i) => t.slice(i * n, i * n + n));
    },
  },
  blocks: {
    name: "random blocks",
    year: 1925,
    make: (n, u) => range(n).map(() => shuffled(range(n), u)),
  },
  latin: {
    name: "Latin square",
    year: 1925,
    make: (n, u) => {
      const [r, c, t] = [0, 1, 2].map(() => shuffled(range(n), u));
      return r.map((i) => c.map((j) => t[(i + j) % n]));
    },
  },
};

/** Treatment means of one layout. No treatment was given, so all differences are error. */
export function apparent(Y, layout) {
  const n = Y.length;
  const s = new Array(n).fill(0);
  layout.forEach((r, i) => r.forEach((t, j) => (s[t] += Y[i][j] / n)));
  return s;
}

/** Root mean square of a difference between two treatments that do not differ, over many draws. */
export function layoutError(Y, kind, draws = 4000, seed = 1) {
  const u = random(seed);
  let s = 0;
  for (let k = 0; k < draws; k++) s += 2 * variance(apparent(Y, LAYOUTS[kind].make(Y.length, u)));
  return Math.sqrt(s / draws);
}

/** The same for random layouts without drawing: from the analysis of variance of the field. */
export function layoutErrorExact(Y, kind) {
  const n = Y.length;
  const all = Y.flat();
  const m = mean(all);
  const ss = all.reduce((a, y) => a + (y - m) ** 2, 0);
  const rows = Y.reduce((a, r) => a + n * (mean(r) - m) ** 2, 0);
  const cols = range(n).reduce((a, j) => a + n * (mean(Y.map((r) => r[j])) - m) ** 2, 0);
  const ms = {
    random: ss / (n * n - 1),
    blocks: (ss - rows) / (n * (n - 1)),
    latin: (ss - rows - cols) / (n - 1) ** 2,
    strips: cols / (n - 1),
  }[kind];
  return ms === undefined ? NaN : Math.sqrt((2 * ms) / n);
}

/** Difference of the means of any two strips of a field, root mean square: one trial, no replicate. */
export function stripError(Y = WHEAT_GRAIN) {
  return Math.sqrt(2 * variance(range(Y[0].length).map((j) => mean(Y.map((r) => r[j])))));
}

function cholesky(V) {
  const n = V.length;
  const L = V.map((r) => new Float64Array(r.length));
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) {
      let s = V[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j];
    }
  return L;
}
/** Solve L z = b for a lower triangular matrix. */
function forward(L, b) {
  const z = new Float64Array(b.length);
  for (let i = 0; i < b.length; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i][k] * z[k];
    z[i] = s / L[i][i];
  }
  return z;
}

/**
 * How alike are neighbouring plots? Correlation a^|rows| b^|columns| plus a part without
 * correlation, chosen by restricted maximum likelihood from a grid of values.
 */
export function neighbourhood(Y) {
  const [R, C] = [Y.length, Y[0].length];
  const y = Y.flat();
  const n = y.length;
  let best = null;
  const matrix = (a, b, own) =>
    range(n).map((i) =>
      range(n).map((j) => {
        if (i === j) return 1;
        const [dr, dc] = [Math.abs(((i / C) | 0) - ((j / C) | 0)), Math.abs((i % C) - (j % C))];
        return (1 - own) * a ** dr * b ** dc;
      }),
    );
  for (const a of [0, 0.3, 0.5, 0.7, 0.8, 0.9, 0.95])
    for (const b of [0, 0.3, 0.5, 0.7, 0.8, 0.9, 0.95])
      for (const own of [0, 0.2, 0.4, 0.6, 0.8]) {
        const L = cholesky(matrix(a, b, own));
        const [o, z] = [forward(L, new Array(n).fill(1)), forward(L, y)];
        const oo = o.reduce((s, x) => s + x * x, 0);
        const m = o.reduce((s, x, i) => s + x * z[i], 0) / oo;
        const s2 = z.reduce((s, x, i) => s + (x - m * o[i]) ** 2, 0) / (n - 1);
        const f =
          2 * L.reduce((s, r, i) => s + Math.log(r[i]), 0) + (n - 1) * Math.log(s2) + Math.log(oo);
        if (!best || f < best.f - 1e-9) best = { f, rows: a, columns: b, own, L };
      }
  return { ...best, size: [R, C] };
}

/** Trials on a grid of plots: rows of n plots are the blocks. */
export const gridBlocks = (R, C, n, u) =>
  range(R).map(() => range(C / n).flatMap(() => shuffled(range(n), u)));
export const gridRandom = (R, C, n, u) => {
  const t = shuffled(
    range(R * C).map((i) => i % n),
    u,
  );
  return range(R).map((i) => t.slice(i * C, i * C + C));
};

/**
 * Error of a treatment difference on a grid of plots, for n treatments that do not differ.
 * analysis: 'means' (block means removed by the design itself) or 'neighbours' (generalised least
 * squares with the correlation found by `neighbourhood`).
 */
export function gridError(
  Y,
  n,
  { make = gridBlocks, analysis = "means", draws = 1000, seed = 1, near } = {},
) {
  const u = random(seed);
  const [R, C] = [Y.length, Y[0].length];
  const y = Y.flat();
  const fit = analysis === "neighbours" ? (near ?? neighbourhood(Y)) : null;
  const z = fit && forward(fit.L, y);
  let total = 0;
  for (let k = 0; k < draws; k++) {
    const t = make(R, C, n, u).flat();
    let effect;
    if (!fit) {
      effect = new Array(n).fill(0);
      t.forEach((a, i) => (effect[a] += (n * y[i]) / y.length));
    } else {
      const X = range(n).map((a) =>
        forward(
          fit.L,
          t.map((b) => +(a === b)),
        ),
      );
      const A = X.map((p) => X.map((q) => p.reduce((s, x, i) => s + x * q[i], 0)));
      const b = X.map((p) => p.reduce((s, x, i) => s + x * z[i], 0));
      // small system: Gaussian elimination
      for (let c = 0; c < n; c++)
        for (let r = c + 1; r < n; r++) {
          const f = A[r][c] / A[c][c];
          for (let j = c; j < n; j++) A[r][j] -= f * A[c][j];
          b[r] -= f * b[c];
        }
      effect = new Array(n);
      for (let r = n - 1; r >= 0; r--) {
        let s = b[r];
        for (let j = r + 1; j < n; j++) s -= A[r][j] * effect[j];
        effect[r] = s / A[r][r];
      }
    }
    total += 2 * variance(effect);
  }
  return Math.sqrt(total / draws);
}

// ---------------------------------------------------------------- 4. Mendel's peas

const chi = (dom, rec, share) => {
  const n = dom + rec;
  return (dom - share * n) ** 2 / (share * n) + (rec - (1 - share) * n) ** 2 / ((1 - share) * n);
};

/** Fit of the seven crosses to 3 : 1. `closer` is the chance of an even better fit by luck. */
export function peas(rows = PEAS) {
  const list = rows.map(([trait, a, b]) => ({
    trait,
    ratio: a / b,
    n: a + b,
    chi: chi(a, b, 0.75),
  }));
  const total = list.reduce((s, r) => s + r.chi, 0);
  return { list, total, df: rows.length, closer: 1 - chiSquaredTail(total, rows.length) };
}

/** Chance that a mixed plant looks pure, because all its k offspring show the dominant trait. */
export const looksPure = (k) => 0.75 ** k;

/** Mendel's test of 600 plants with k = 10: he compared with 1 : 2, but mixed plants slip through. */
export function peasTested(rows = PEAS_TESTED, k = 10) {
  const pure = rows.reduce((s, r) => s + r[1], 0);
  const mixed = rows.reduce((s, r) => s + r[2], 0);
  const n = pure + mixed;
  const expected = (1 + 2 * looksPure(k)) / 3;
  const [a, b] = [chi(pure, mixed, 1 / 3), chi(pure, mixed, expected)];
  return {
    pure,
    mixed,
    expected,
    chiSimple: a,
    chiCorrect: b,
    pSimple: chiSquaredTail(a, 1),
    pCorrect: chiSquaredTail(b, 1),
  };
}

/**
 * How many offspring should each plant have? Standard error of the estimated share of pure plants
 * for a garden with room for `room` plants, each tested plant costing k + 1 places.
 */
export function offspringError(k, room = 6600, share = 1 / 3) {
  const q = looksPure(k);
  const seen = share + (1 - share) * q;
  return Math.sqrt((seen * (1 - seen)) / (room / (k + 1))) / (1 - q);
}
