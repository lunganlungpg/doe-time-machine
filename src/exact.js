// Distributions and exact tests.

export const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
export const variance = (x) => {
  const m = mean(x);
  return x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1);
};

export function random(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const normal = (u) => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
export function shuffled(list, u) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(u() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function choose(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

const logGamma = (x) => {
  const c = [
    76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155,
    0.1208650973866179e-2, -0.5395239384953e-5,
  ];
  const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  return (
    -t +
    Math.log(
      (2.5066282746310005 * c.reduce((s, a, i) => s + a / (x + 1 + i), 1.000000000190015)) / x,
    )
  );
};

/** Chance that a chi-squared value with df degrees of freedom is larger than x. */
export function chiSquaredTail(x, df) {
  if (x <= 0) return 1;
  const [a, z] = [df / 2, x / 2];
  const front = Math.exp(-z + a * Math.log(z) - logGamma(a));
  if (z < a + 1) {
    let [sum, term] = [1 / a, 1 / a];
    for (let n = 1; n < 1000 && term > sum * 1e-15; n++) sum += term *= z / (a + n);
    return 1 - front * sum;
  }
  let [b, c] = [z + 1 - a, 1e300];
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 1000; i++) {
    const q = -i * (i - a);
    b += 2;
    d = 1 / (q * d + b);
    c = b + q / c;
    h *= d * c;
    if (Math.abs(d * c - 1) < 1e-14) break;
  }
  return front * h;
}

/** Two-sided tail of Student's t distribution, by integration. */
export function studentTail(t, df) {
  // with t = sqrt(df) tan(a) the density becomes cos(a)^(df - 1)
  const from = Math.atan(Math.abs(t) / Math.sqrt(df));
  const n = 4000;
  const area = (a, b) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Math.cos(a + ((i + 0.5) * (b - a)) / n) ** (df - 1);
    return (s * (b - a)) / n;
  };
  return area(from, Math.PI / 2) / area(0, Math.PI / 2);
}

/** Distribution function of the normal curve. */
export const normalCdf = (x) =>
  x < 0 ? chiSquaredTail(x * x, 1) / 2 : 1 - chiSquaredTail(x * x, 1) / 2;

/**
 * Exact test for paired differences: under the null hypothesis every sign was a coin toss.
 * Counts all 2^n sign patterns without listing them. The differences must be multiples of `unit`.
 */
export function signFlipTest(d, unit = 1) {
  const w = d.map((x) => Math.round(Math.abs(x) / unit));
  const total = w.reduce((a, b) => a + b, 0);
  let ways = new Float64Array(total + 1); // chance of each sum of the differences that are positive
  ways[0] = 1;
  let top = 0;
  for (const x of w) {
    const next = new Float64Array(total + 1);
    for (let s = 0; s <= top; s++) {
      next[s] += ways[s] / 2;
      next[s + x] += ways[s] / 2;
    }
    ways = next;
    top += x;
  }
  const seen = Math.abs(Math.round(d.reduce((a, b) => a + b, 0) / unit));
  let p = 0;
  for (let s = 0; s <= total; s++) if (Math.abs(2 * s - total) >= seen) p += ways[s];
  return p;
}
