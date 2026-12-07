# The site-centred residual learner

Arm `site-centred-residual`, a method of this product (engine `blastfrag` 0.5.0). Every learned arm of [the kernels and ensembles page](07_kernels-and-ensembles.md) loses its score at a new
mine, and the reason is visible in its inputs: the Young modulus takes one value per site, so a tree that splits on it holds a site label, not a rock law. This arm asks a narrower
question: if the learner is only allowed to see what varies inside a mine, does it still add anything to a pooled rock factor?

It was declared with its kill criterion before its first scored run, and the criterion refutes it.

---

## 1. The model

```math
\ln x_{50} \;=\; \underbrace{\hat\theta_j}_{\text{pooled anchor}} \;+\; \underbrace{k(\text{design})}_{\text{Kuznetsov term, }A=1} \;+\; g(\mathbf z),
```

- $`\hat\theta_j`$ is the posterior median of the site's $`\ln A`$ from [the pooled rock factor](13_pooled-rock-factor.md) for a training site, and its zero-shot median, fitted without the site, for a held-out one.
- $`k`$ is the design term of the pooled arm.
- $`g`$ is a histogram gradient-boosted regressor (Friedman 2001) on $`\mathbf z`$, the six inputs other than the modulus, each centred on its own site's mean design: $`z_{ij}=u_{ij}-\bar u_j`$ for $`u=(S/B,\,H/B,\,B/D,\,T/B,\,P_f,\,X_B)`$.

The held-out site's mean design is its planned design and is known before it is blasted, so centring uses nothing about its outcomes. A centred input carries no site identifier, because every site is
centred to zero. A single blast of an unseen site is centred on itself, and its correction is $`g(\mathbf 0)`$.

## 2. Monotone signs, derived

At a fixed hole diameter, constant inside a site, the Kuznetsov equation in the ratios of the corpus reads

```math
x_{50}\;\propto\;P_f^{-19/30}\,(B/D)^{1/2}\,(S/B)^{1/6}\,(H/B)^{1/6}.
```

The exponents follow from the burden $`B`$, the rock volume per hole $`V=BSH`$ and the charge $`Q`$ per hole at fixed diameter $`D`$: $`x_{50}\propto A\,(V/Q)^{0.8}Q^{1/6}\,\mathrm{RWS}^{-19/30}`$, the powder factor
is $`P_f=Q/V`$, and $`Q\propto D^2H`$ at fixed linear charge density. The sign of each ratio in $`\ln x_{50}`$ is passed to the learner as a monotone constraint, so the correction never reverses the equation's direction:

| Input | Sign in `ln x50` | Constraint |
|---|---|---|
| $`S/B`$ | positive | +1 |
| $`H/B`$ | positive | +1 |
| $`B/D`$ | positive | +1 |
| $`T/B`$ | none in the equation | 0 |
| $`P_f`$ | negative | -1 |
| $`X_B`$ | none in the equation | 0 |

## 3. Choosing the hyperparameters without the held-out site

A grid of 12 settings (depth 2 or 3, l2 regularisation 1, 10 or 100, and two pairs of learning rate and iterations) is searched by nested leave-one-site-out inside the training sites: for each training site the pooled
model and the correction are refitted on the other training sites and the site is predicted as a held-out one would be. The search table and the error of the correction-free anchor are written into the benchmark, so a reader sees
whether the correction beat doing nothing inside the training sites.

## 4. Measured on the shipped benchmark

<!-- facts:residual-fit -->
On the whole corpus the nested search chose max_depth=3, l2_regularization=100.0, learning_rate=0.1, max_iter=30; its error is 0.2914 against 0.2964 for the anchor alone. The correction along each input, the others at their site mean:

| input | sign the equation gives | smallest correction | largest correction |
|---|---|---|---|
| B_over_D | +1 | 0.004 | 0.004 |
| H_over_B | +1 | -0.020 | 0.004 |
| Pf_kg_m3 | -1 | 0.004 | 0.004 |
| S_over_B | +1 | 0.004 | 0.016 |
| T_over_B | +0 | 0.004 | 0.028 |
| XB_m | +0 | -0.080 | 0.024 |
<!-- /facts -->

### The verdict on its declared criterion

The criterion, declared as data before the first scored run: the method is refuted if, held out by site, its score is not at least 0.05 above the best arm of the Kuznetsov family on the same blasts, or the site-resampled 95 percent interval of the difference includes zero.

<!-- facts:verdict-residual -->
> The site-centred residual learner is refuted by its declared criterion. On the all row set it scores 0.200 against 0.352 for kuznetsov-capped, a difference of -0.152 (95 percent interval -0.675 to 0.134): the within-site response is not learnable from ten sites: the interval of the difference includes zero. On the geometry row set it scores 0.200 against 0.352 for kuznetsov-capped, a difference of -0.152 (95 percent interval -0.675 to 0.134): the within-site response is not learnable from ten sites: the interval of the difference includes zero. Finding: the within-site response is not learnable from ten sites.

| row set | score | best arm of the Kuznetsov family | its score | difference | site-resampled 95 percent interval | reading |
|---|---|---|---|---|---|---|
| all | 0.200 | Kuznetsov mean size, capped at the in-situ block (declared) | 0.352 | -0.152 | -0.675 to 0.134 | the within-site response is not learnable from ten sites: the interval of the difference includes zero |
| geometry | 0.200 | Kuznetsov mean size, capped at the in-situ block (declared) | 0.352 | -0.152 | -0.675 to 0.134 | the within-site response is not learnable from ten sites: the interval of the difference includes zero |

The criterion has the SHA-256 digest `bd8c58ad1809a3deb118fb0da92e4ade752b55cf3e6dc4373a69807fb7b9fca1`.
<!-- /facts -->

### The setting chosen in each outer fold

<!-- facts:residual-selection -->
max_depth=2, l2_regularization=100.0, learning_rate=0.1, max_iter=30: 5 folds; max_depth=3, l2_regularization=100.0, learning_rate=0.1, max_iter=30: 4 folds; max_depth=3, l2_regularization=1.0, learning_rate=0.1, max_iter=90: 1 folds
<!-- /facts -->

### Every protocol

<!-- facts:arm-site-centred-residual -->
Evidence for **pooled rock factor with a site-centred residual** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.648, 5th to 95th percentile 0.26 to 0.85;
- deduplicated, 100 draws: median 0.673;
- held out by site, every blast: 0.200 (site-resampled 95 percent interval -1.14 to 0.58, 6 blasts abstained);
- held out by site, the 91 blasts with geometry: 0.200 (-1.19 to 0.57);
- error by held-out campaign: lowest at Murgul (0.038 m RMSE), highest at Dongri-Buzurg (0.312 m).
<!-- /facts -->

## 5. Where it breaks

- Ten sites give a few dozen centred design points per site; a correction that stays near zero is a legitimate outcome and the grid includes the settings that produce it.
- Centring removes the site level but not a site-specific slope: if the design effect differs between mines the pooled correction averages them.
- The anchor error of a held-out site passes straight into the prediction; the learner cannot repair it.
- The monotone signs hold at a fixed hole diameter; a site that changes diameter between blasts is outside the derivation.

## 6. Using it on your own blasts

```python
import blastfrag as bf

arm = bf.SiteCentredResidual().fit(bf.load_training_corpus())
predictions = arm.predict(planned_blasts_of_one_site)   # all of the site's planned blasts together
```

Call `predict` on all the planned blasts of a site together so the site's mean design is taken from them; `predict_one` centres a single blast on itself.

## Sources

- Friedman, J. H. (2001). Greedy function approximation: a gradient boosting machine. *Annals of Statistics* 29:1189-1232. [doi:10.1214/aos/1013203451](https://doi.org/10.1214/aos/1013203451)
- Hudaverdi, T., Kulatilake, P. H. S. W. and Kuzu, C. (2010). Prediction of blast fragmentation using multivariate analysis procedures. *Int. J. Numer. Anal. Meth. Geomech.* [doi:10.1002/nag.957](https://doi.org/10.1002/nag.957)
- Engine derivation: [blastfrag docs/methods/10_site-centred-residual.md](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/10_site-centred-residual.md)
- Results: [results/07](../results/07_proposed-methods.md)
