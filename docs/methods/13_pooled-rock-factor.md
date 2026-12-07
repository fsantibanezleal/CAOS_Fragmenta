# The partially pooled rock factor

Arm `pooled-rock-factor`, a method of this product (its engine is `blastfrag` 0.5.0). It keeps the Kuznetsov mean-size equation and changes what is
done with its one free constant, the rock factor $`A`$. The transfer arm of [the rock factor](03_rock-factor.md) draws one line through the site factors;
this arm treats the sites as a sample from a population, shrinks each site toward a line in the Young modulus by as much as the data justify, and returns
a predictive distribution, not a number. It also answers a question no other arm can: how many measured blasts at a new mine are worth having.

It was declared with its kill criterion before its first scored run, and the criterion refutes it. The page states the method, then what the shipped
benchmark measured, then where it breaks.

---

## 1. The model

Write $`k_{ij} = \ln x_{50}^{\mathrm{Kuz}}(\text{design}_{ij};\,A = 1)`$ for the Kuznetsov size of blast $`i`$ at site $`j`$ with the rock factor set to one, computed from
the reconstructed pattern (Hudaverdi, Kulatilake and Kuzu 2010, Eq. 1). The size is proportional to $`A`$, so the measured size gives a signal that carries only the rock:

```math
d_{ij} \;=\; \ln x_{50,ij} - k_{ij}.
```

The hierarchy is

```math
d_{ij} = \theta_j + \varepsilon_{ij},\quad \varepsilon_{ij}\sim\mathcal N(0,\sigma^2),\qquad
\theta_j = a + b\ln E_j + \eta_j,\quad \eta_j\sim\mathcal N(0,\tau^2),
```

with $`E_j`$ the site's Young modulus in GPa, $`\theta_j = \ln A_j`$, $`\tau`$ the spread between sites that the modulus does not explain and $`\sigma`$ the scatter inside a site. The
priors are declared and fixed:

| quantity | prior | why |
|---|---|---|
| $`a`$, $`b`$ | $`\mathcal N(0, 10^2)`$ | vague on the scale of a log factor, which is of order one |
| $`\tau`$ | half-normal, scale 1.0 | a weakly informative prior for a spread between groups when there are few groups (Gelman 2006) |
| $`\sigma`$ | half-normal, scale 0.5 | the scatter of $`d`$ inside a site is far below one on this corpus |

A site with one resolvable blast still enters. Sites with fewer than two resolvable blasts are listed as thin. The arm needs at least three sites with
resolvable geometry. The six Miami blasts publish no hole diameter, so the rock volume and the charge mass cannot be resolved, and the arm abstains on them with the
same reason as the other Kuznetsov arms, in English and in Spanish.

## 2. Exact quadrature, not sampling

Once $`(\tau,\sigma)`$ is fixed every conditional of the model is Gaussian, so only those two numbers are integrated numerically. Each site contributes its mean $`\bar d_j`$
and its sum of squares $`\mathrm{SS}_j`$, and the marginal likelihood of $`(\tau,\sigma)`$, with the line and every site effect integrated out, is

```math
\log p(\mathbf d\mid\tau,\sigma)=\sum_j\Big[-\tfrac{n_j-1}{2}\ln(2\pi\sigma^2)-\tfrac12\ln n_j-\tfrac{\mathrm{SS}_j}{2\sigma^2}\Big]
-\tfrac12\ln|C|-\tfrac12\,\bar{\mathbf d}^\top C^{-1}\bar{\mathbf d}-\tfrac J2\ln 2\pi,
```

where the site means are jointly Gaussian with covariance $`C=\mathrm{diag}(v_j)+10^2XX^\top`$, $`v_j=\tau^2+\sigma^2/n_j`$ and $`X_j=(1,\ln E_j)^\top`$. The determinant lemma and
the Woodbury identity reduce $`C`$ to a $`2\times2`$ matrix $`M = I + 10^2\sum_j X_jX_j^\top/v_j`$:

```math
\ln|C| = \sum_j\ln v_j + \ln|M|,\qquad
\bar{\mathbf d}^\top C^{-1}\bar{\mathbf d}=\sum_j\frac{\bar d_j^2}{v_j} - 10^2\,g^\top M^{-1} g,\quad g=\sum_j\frac{X_j\bar d_j}{v_j}.
```

The log posterior of $`(\tau,\sigma)`$ is that marginal plus the two half-normal log densities and the Jacobian of the log spacing, on an $`81\times81`$ grid, log-spaced over
$`[0.005, 3]`$ in both. The cells are normalised and the cells of smallest mass are dropped while their cumulative mass stays at or below $`10^{-8}`$. For each cell the line $`(a,b)`$ is
Gaussian, and so are the site effects with the line integrated out. The predictive distribution of a blast at a site with modulus $`E`$ that the arm has not seen is therefore a
weighted sum of Gaussians, one per cell:

```math
d_{\mathrm{new}}\;\sim\;\sum_{c} w_c\,\mathcal N\!\big(x^\top m_c,\; x^\top S_c x+\tau_c^2+\sigma_c^2\big),\qquad x=(1,\ln E)^\top.
```

The predicted size is $`\exp(k+\operatorname{median})`$ and its 90 percent interval is the 5th and 95th percentiles of the mixture, found by bisection on its distribution function. The
continuous ranked probability score of a mixture of Gaussians has a closed form (Gneiting and Raftery 2007), so the arm is scored on its whole distribution. A site with $`k`$ revealed
blasts is just a data site, so the same machinery gives the distribution after $`k`$ shots.

**Why not a sampler.** A sampler would add a toolchain, a seed, a warm-up and a convergence diagnostic to answer a question that has two unknowns after the conditionals are integrated.
The grid is deterministic, bounded in time and testable against a closed form: the engine checks it against brute force on a small case, against a refined grid and against a direct integral,
and two benchmarks of this release are byte-identical. The tradeoff is recorded in the SDD (`docs/design/SDD.md`, Tradeoffs).

## 3. The k-shot curve, the prior sweep and the predictive check

`k_shot_curve` reveals $`k\in\{0,1,2,3,5\}`$ blasts of each held-out site and scores the rest; the comparator is the same equation with the rock factor back-solved from the revealed
blasts alone, with no pooling and no line, and at $`k=0`$ it is the transfer arm. A site with fewer than $`k+1`$ resolvable blasts is skipped for that $`k`$ and the artifact lists it.
`prior_sensitivity` repeats the zero-shot score and the three-shot error at four scales of the prior on $`\tau`$, so a reader sees how much of a result is the prior.
`posterior_predictive_check` places the observed mean of each site in the predictive mixture fitted on the other sites.

## 4. Measured on the shipped benchmark

<!-- facts:pooled-fit -->
<!-- /facts -->

### The verdict on its declared criterion

The criterion, declared as data before the first scored run: the method is refuted if, held out by site, at zero revealed blasts its score is more than 0.02 below the
transfer arm's, or the coverage of its 90 percent intervals is below 0.80, or three revealed blasts do not lower the median site absolute log error by at least 0.05 against the
transfer arm with none. Failing only the third is reported as partial.

<!-- facts:verdict-pooled -->
<!-- /facts -->

### The k-shot curve

<!-- facts:k-shot -->
<!-- /facts -->

The 5th percentile of the pooled score over the draws, against the comparator's, at each k:

<!-- facts:k-shot-tail -->
<!-- /facts -->

Pooling mostly removes the bad draws: with one blast revealed, a factor back-solved from that blast alone sometimes lands far from the site's rock.

### The prior sweep

<!-- facts:prior-sweep -->
<!-- /facts -->

### The predictive check

Each site's observed mean rock signal against the predictive mixture fitted without it:

<!-- facts:ppc -->
<!-- /facts -->

### Every protocol

<!-- facts:arm-pooled-rock-factor -->
<!-- /facts -->

### With the twin of the held-out site removed

<!-- facts:twin -->
<!-- /facts -->

## 5. Where it breaks

- With nine sites the spread between sites $`\tau`$ is weakly identified; the prior sweep shows how far the answer moves with it.
- The transfer arm's line runs through rock factors recovered from the source paper's published predictions; this arm infers each site's factor from the measured sizes, and those
  factors follow $`\ln E`$ less closely, so its line transfers worse to a site it has not seen. That is why the zero-shot score is below the floor while the calibration holds.
- The line in $`\ln E`$ is a calibration of this product; a rock property the corpus does not record does not enter it, and a site whose factor is off the line is absorbed in $`\tau`$,
  which widens every interval.
- The Miami blasts carry no hole diameter and are abstained on, not imputed.
- The intervals are for the site's rock factor and the blast scatter; they are not for an error in the reconstructed geometry.

## 6. Using it on your own blasts

```python
import blastfrag as bf

arm = bf.PooledRockFactor().fit(bf.load_training_corpus())
prediction = arm.predict_one(blast)   # x50_m, interval_90_m and a distribution on ln x50
```

A blast needs the seven inputs and resolvable absolute geometry (a hole diameter). Passing the blasts already measured at the new site together with the corpus gives that site its own
posterior, which is how the k-shot curve is computed.

## Sources

- Hudaverdi, T., Kulatilake, P. H. S. W. and Kuzu, C. (2010). Prediction of blast fragmentation using multivariate analysis procedures. *Int. J. Numer. Anal. Meth. Geomech.* [doi:10.1002/nag.957](https://doi.org/10.1002/nag.957)
- Gelman, A. (2006). Prior distributions for variance parameters in hierarchical models. *Bayesian Analysis* 1:515-534. [doi:10.1214/06-BA117A](https://doi.org/10.1214/06-BA117A)
- Gneiting, T. and Raftery, A. E. (2007). Strictly proper scoring rules, prediction and estimation. *J. Am. Stat. Assoc.* 102:359-378. [doi:10.1198/016214506000001437](https://doi.org/10.1198/016214506000001437)
- Engine derivation: [blastfrag docs/methods/09_pooled-rock-factor.md](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/09_pooled-rock-factor.md)
- Results: [results/07](../results/07_proposed-methods.md)
