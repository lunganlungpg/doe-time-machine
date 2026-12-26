// The historical data as tables for R, Python or a spreadsheet: one line for each observation.
import {
  BARLEY,
  BROADBALK,
  BROADBALK_TREATMENTS,
  PEAS,
  PEAS_TESTED,
  WHEAT_GRAIN,
  WHEAT_STRAW,
} from "./data.js";

export const TABLES = {
  barley: {
    title: "Guinness barley, Student (1923), stones per acre",
    head: ["year", "farmer", "place", "variety", "yield"],
    rows: () =>
      BARLEY.flatMap(([year, farmer, place, archer, goldthorpe]) => [
        [year, farmer, place, "Archer", archer],
        [year, farmer, place, "Goldthorpe", goldthorpe],
      ]),
  },
  wheat: {
    title: "Wheat without treatments, Mercer and Hall (1911), pounds per plot",
    head: ["row", "column", "grain", "straw"],
    rows: () =>
      WHEAT_GRAIN.flatMap((r, i) => r.map((g, j) => [i + 1, j + 1, g, WHEAT_STRAW[i][j]])),
  },
  broadbalk: {
    title: "Broadbalk wheat, 1852 to 1925, tonnes of grain per hectare",
    head: ["year", "plot", "treatment", "grain"],
    rows: () =>
      Object.entries(BROADBALK).flatMap(([plot, y]) =>
        y.map((g, i) => [1852 + i, plot, BROADBALK_TREATMENTS[plot], g]),
      ),
  },
  peas: {
    title: "Mendel's crosses (1866), number of plants or seeds",
    head: ["trait", "dominant", "recessive"],
    rows: () => PEAS,
  },
  "peas-tested": {
    title: "Mendel's test of dominant plants (1866), ten offspring each",
    head: ["trait", "pure", "mixed"],
    rows: () => PEAS_TESTED,
  },
};

/** One of the tables as CSV text. */
export function csv(name) {
  const t = TABLES[name];
  if (!t) throw new Error(`there is no table ${name}; try ${Object.keys(TABLES).join(", ")}`);
  const cell = (x) => (/[",\n]/.test(x) ? `"${String(x).replaceAll('"', '""')}"` : String(x));
  return [t.head, ...t.rows()].map((r) => r.map(cell).join(",")).join("\n") + "\n";
}
