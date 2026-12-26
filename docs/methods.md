# Methods

Sources of all data: [data/SOURCES.md](../data/SOURCES.md).

## 1. Tea

$2n$ cups, $n$ of each kind, in random order. The lady knows $n$ and names $n$ cups. If she guesses, the chance of $k$ right ones is hypergeometric,

$$P(k) = \binom nk^2 \Big/ \binom{2n}{n}, \qquad P(4) = \tfrac{1}{70} \text{ for } n = 4 .$$

**What if.** Two other ways to serve: a coin for each cup (binomial with $2n$ trials) and $n$ pairs with one cup of each kind (binomial with $n$ trials). The number of right answers needed is the smallest with a chance of at most 5 % under guessing.

*Her skill.* Each cup gives an impression $N(\pm d/2, 1)$. A single cup judged alone is right with probability $\Phi(d/2)$, which is the skill on the slider. With fixed numbers she names the $n$ cups with the strongest impression of milk, in pairs the stronger one of the two. Power is simulated.

## 2. Barley

$d_i$: Archer minus Goldthorpe in pair $i$ of 51. Student's test uses $t = \bar d/(s_d/\sqrt n)$. The exact test regards each sign as a coin toss: under the null hypothesis all $2^{51}$ sign patterns are equally likely. Because the yields are whole numbers, the distribution of the sum is found by adding one pair after the other (a convolution), not by listing the patterns.

**Without pairs** the variance of the difference of means is $(s_A^2 + s_G^2)/n$ instead of $s_d^2/n$. The ratio, 4.26, is the number of unpaired plots that replace one pair. The table of discoveries draws new farms with replacement from the 51.

Some farms appear in several years. Their differences may be alike, so the true uncertainty is somewhat larger than both tests say.

## 3. Wheat

500 plots without treatments. If a trial is laid on such a field, every difference between "treatments" is error. For any random layout the mean square of a difference can be averaged over many draws, and for the classical ones it is known from the analysis of variance of the field alone:

$$\mathrm{E}(\text{difference}^2) = \frac{2}{r}\thinspace  \mathrm{MS}, \qquad \mathrm{MS} = \begin{cases} SS/(n^2 - 1) & \text{completely random} \\ (SS - SS_{rows})/(n(n-1)) & \text{random blocks (rows)} \\ (SS - SS_{rows} - SS_{cols})/(n-1)^2 & \text{Latin square} \end{cases}$$

The tests check that both ways agree. The field is divided into $5 \times 5$ plots (each $4 \times 5$ small ones), into 50 or into 125 plots, always the same land.

**Land saved.** Error variance is taken as proportional to 1/plots of the same size, so a design with the error $e_1$ instead of $e_0$ needs the share $(e_1/e_0)^2$ of the plots.

**Neighbours.** Generalised least squares with the correlation $(1 - \nu)\thinspace  a^{|\Delta row|}\thinspace  b^{|\Delta column|}$, plus $\nu$ for each plot alone. $a, b, \nu$ are chosen by restricted maximum likelihood on this very field without treatments. In a real trial they must be estimated from 25 to 125 plots with treatments, so the gain is somewhat smaller than shown.

**Broadbalk.** One strip per treatment since 1843. *Error from years*: standard deviation of the yearly difference divided by $\sqrt{74}$. *Error from place*: root mean square difference of two single strips (8 ft wide, over the whole length) of the field of 1910. The strips of Broadbalk are wider and longer, so this is only an order of magnitude.

## 4. Peas

$\chi^2 = \sum (\text{observed} - \text{expected})^2/\text{expected}$ for 3 : 1 in seven crosses, 7 degrees of freedom. "Closer" is $P(\chi^2_7 \le 2.14)$.

Fisher (1936) added all experiments of the paper: $\chi^2 = 41.6$ with 84 degrees of freedom. The chance of a smaller value is about $3 \cdot 10^{-5}$ (his table gives $7 \cdot 10^{-5}$). We quote this total and did not recompute it from the paper.

**Pure or mixed.** A mixed plant with $k$ offspring shows no recessive one with probability $0.75^k$. So the expected share of plants *called* pure is $(1 + 2 \cdot 0.75^k)/3$, for $k = 10$ 0.371.

**How many offspring?** With room for $N$ plants, $m = N/(k+1)$ plants can be tested. If $q = 0.75^k$ and $s = \pi + (1 - \pi) q$, the corrected estimate $\hat\pi = (\hat s - q)/(1 - q)$ has standard error $\sqrt{s(1-s)/m}\thinspace /(1 - q)$. For $\pi = 1/3$ the smallest value is at $k = 6$.

## 5. Checks

`r/check.R` recomputes ten numbers with base R (`fisher.test`, `t.test`, `chisq.test`, `lm`). A further test repeats Fisher's exact result for Darwin's maize, 1726 of 32 768.
