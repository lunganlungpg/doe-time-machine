![doe-time-machine](assets/banner.svg)

[![tests](https://github.com/lunganlungpg/doe-time-machine/actions/workflows/tests.yml/badge.svg)](https://github.com/lunganlungpg/doe-time-machine/actions/workflows/tests.yml)

The lady tasting tea, barley for Guinness, wheat at Rothamsted, Mendel's peas: four famous experiments with their original numbers. Take part in the first one, toss the coins of the second, lay your own trial on the third field, and breed a thousand gardens for the fourth. Then change the design and see what history would have needed.

**[Travel back in the browser](https://lunganlungpg.github.io/doe-time-machine/)** · [Maths](docs/methods.md) · [Sources](data/SOURCES.md)

![The wheat field of 1910, the barley test, and five designs on the same field](assets/history.svg)

## Quick start

No dependencies. Node 20 or later, or a browser.

```bash
git clone https://github.com/lunganlungpg/doe-time-machine
cd doe-time-machine
npm install && npm test
node examples/run.js      # rebuilds results/ and assets/, about a minute
Rscript r/check.R         # ten numbers against base R
```

```js
import * as history from "./src/index.js";

console.log("tea:", history.teaChance(4, 4)); // 1/70
console.log("barley, exact:", history.barley().pExact);

const field = history.combine(history.WHEAT_GRAIN, 4, 5); // 5 x 5 plots on the field of 1910
for (const layout of ["strips", "random", "blocks", "latin"])
  console.log(layout, history.layoutErrorExact(field, layout).toFixed(3), "lb per small plot");
```

## Would history change?

**1. Tea (Fisher, 1920s).** With eight cups only a perfect answer convinces. A lady who is right about a single cup in 80 % of the cases passes with a chance of 36 %. Twelve cups give her 71 %, and one mistake is then allowed. More cups do not always help: sixteen are worse than twelve, because the limit of 5 % falls between two results.

**2. Barley (Student, 1901–1906).** Archer beat Goldthorpe by 13.4 stones per acre. All $2^{51}$ coin tosses give p = 0.00029, Student's t test 0.00026. The real invention is the pair: without it, 4.3 times as many plots would have been needed. With 50 plots of each variety, pairs find the difference in 98 % of the cases, separate farms in 47 %.

**3. Wheat (Rothamsted, 1843 and 1910).** Five equal treatments on the same field, error of a difference in tonnes per hectare:

| Layout | Plots | Grain | Land saved | Straw | Land saved |
| --- | ---: | ---: | ---: | ---: | ---: |
| One long strip each (1843) | 5 | 0.147 | – | 0.415 | – |
| Random blocks | 25 | 0.087 | 0 | 0.202 | 0 |
| Completely random | 25 | 0.081 | 14 % | 0.201 | 1 % |
| Systematic diagonal | 25 | 0.060 | 54 % | 0.087 | 82 % |
| Latin square | 25 | 0.064 | 46 % | 0.089 | 81 % |
| Random blocks, neighbours in the analysis | 25 | 0.056 | 58 % | 0.102 | 74 % |
| Random blocks, smaller plots | 50 | 0.065 | 45 % | 0.147 | 47 % |
| The same, neighbours in the analysis | 50 | 0.034 | 85 % | 0.056 | 92 % |

- **Blocks in the wrong direction are useless.** The field changes from left to right, and rows as blocks do nothing against that. They were even slightly worse than no blocks.
- **The old systematic layout was as precise as the Latin square.** Student defended such layouts until his last paper (1938). What it lacks is a valid estimate of its own error.
- **Smaller plots and neighbours save most.** For grain, 50 small plots and a modern analysis reach with a seventh of the land what random blocks of large plots reach.
- **Years are not replicates.** On Broadbalk 96 kg of nitrogen with and without sodium and magnesium differ by 0.08 t/ha. The 74 years suggest an error of 0.02, but two equal strips of the 1910 field differed by 0.21.

**4. Peas (Mendel, 1866).** The seven famous ratios fit 3 : 1 better than 95 % of honest repetitions would. That alone is luck. The interesting part is another experiment: with ten offspring for each plant, 5.6 % of the mixed plants look pure, so he should have counted 37 % pure plants, not 33 %. He counted 33.5 %. The correct law gives such a result, or one further away, in 7 % of the cases.

```mermaid
timeline
  1843 : Broadbalk, one strip for each fertiliser
  1866 : Mendel publishes his peas
  1901 : Archer and Goldthorpe side by side in Ireland
  1910 : Mercer and Hall weigh 500 equal plots
  1920s : A lady, eight cups, and randomisation
  1936 : Fisher checks Mendel's numbers
```

## Limits

- One field in one year. Another field may have its trend along the rows, and blocks would shine.
- The neighbour analysis learned the correlation from the same field without treatments. In a real trial it gains a little less.
- "Land saved" assumes that the error variance falls in proportion to the number of plots.
- Fisher's total for all of Mendel's experiments is quoted, not recomputed.

## References

- Fisher, R. A. (1935). *The Design of Experiments*. Oliver and Boyd.
- Fisher, R. A. (1936). Has Mendel's work been rediscovered? *Annals of Science* 1, 115–137.
- Mendel, G. (1866). Versuche über Pflanzen-Hybriden. *Verhandlungen des naturforschenden Vereines in Brünn* 4, 3–47.
- Mercer, W. B. and Hall, A. D. (1911). The experimental error of field trials. *Journal of Agricultural Science* 4, 107–132.
- Student (1923). On testing varieties of cereals. *Biometrika* 15, 271–293.
- Student (1938). Comparison between balanced and random arrangements of field plots. *Biometrika* 29, 363–378.
- Wright, K. *agridat: Agricultural Datasets*. R package.

MIT licence for the code. To cite, see [CITATION.cff](CITATION.cff).
