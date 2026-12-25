# Methods

Twenty predictors of the mean fragment size run in the benchmark beside two controls. Two published
models fitted on sieved blasts and one method for a new mine, learned from many others, run outside it. The published ones are transcribed from their primary source
with every symbol defined and with what this product sets where the source is silent; each page says where
its predictor fails on this corpus. Read in order; each page ends with its evidence, rendered from the committed
benchmark, and its sources.

| | Page | Predictors (arm ids) |
|---|---|---|
| 1 | [The problem](methods/01_the-problem.md) | what is predicted, from what, and why grouped rows change the question |
| 2 | [Classical mean size](methods/02_classical-mean-size.md) | `kuznetsov`, and its transfer route `kuznetsov-transfer` |
| 3 | [The rock factor](methods/03_rock-factor.md) | the five routes to A, the recovery from published predictions, the transfer line |
| 4 | [Distribution shapes](methods/04_distribution-shapes.md) | Rosin-Rammler with Cunningham's index, Swebrec, the crush-zone composition |
| 5 | [Router and regressions](methods/05_router-and-regressions.md) | `group-discriminant`, `published-regression`, `refitted-regression` |
| 6 | [The published network](methods/06_neural-network.md) | `published-neural-net` |
| 7 | [Kernels, forests, boosting, stacking](methods/07_kernels-and-ensembles.md) | `svr-rbf`, `svr-poly`, `random-forest`, `xgboost`, `stacking` |
| 13 | [The partially pooled rock factor](methods/13_pooled-rock-factor.md) | `pooled-rock-factor`, its k-shot curve, prior sweep and predictive check |
| 14 | [The site-centred residual learner](methods/14_site-centred-residual.md) | `site-centred-residual` |
| 15 | [Gaussian process](methods/15_gaussian-process.md) | `gaussian-process` |
| 16 | [Quantile boosting](methods/16_quantile-boosting.md) | `quantile-boosting` |
| 17 | [The shrunk Kuznetsov anchor and its calibration by a new mine's first blasts](methods/17_shrunk-anchor.md) | `shrunk-anchor`, `shrunk-anchor-transfer` |
| 18 | [The scale-free Kuznetsov anchor](methods/18_scale-free-anchor.md) | `scale-free-anchor` |
| 19 | [The shrunk anchor with an imputed diameter](methods/19_imputed-anchor.md) | `shrunk-anchor-imputed` |
| 20 | [The censored predictive of the shrunk anchor](methods/20_anchor-predictive.md) | the interval of `shrunk-anchor`, `shrunk-anchor-transfer`, `shrunk-anchor-imputed` |
| 21 | [The two published models fitted on sieved blasts](methods/21_published-sieved-models.md) | `fan-energy-2023` (three parameter sets), `xp-frag-2017`, outside the benchmark's protocols |
| 22 | [The product's predictors at five quarries whose fines were counted](methods/22_external-quarries.md) | every predictor above, outside the benchmark's protocols |
| 23 | [The mine hypotheses](methods/23_mine-hypotheses.md) | the next blast of a mine that is in no table, from a few measured blasts or none; a declared test of its own |
| 24 | [The percent under one size](methods/24_share-passing-one-size.md) | the next blast of a mine that measures only the percent of its pile under its crusher's or its loader's size; a declared test of its own |
| 25 | [The whole size curve](methods/25_whole-size-curve.md) | the next blast of a mine that photographs its piles and keeps the size curve of each one: the size every percent will pass, with its interval; a declared test of its own |

The two controls, `null` (predict the training mean) and `oracle` (return the measurement), are
defined with the protocols in [protocols/02](protocols/02_three-protocols.md), because they measure
the protocol rather than the blast.

## The four families at a glance

![The obstacle, and how it was closed](assets/arch-04-the-science.svg)

| Family | What it uses | Fitted on | Live in the browser |
|---|---|---|---|
| Classical | the absolute pattern (V, Q), the explosive strength, a rock factor | nothing (closed form); the transfer line on training sites | TypeScript closed form, parity-tested |
| Statistical | the seven ratios | by its source, on these 97 blasts (router and published regression); per split (refit) | closed forms; the refit from its exported exponents |
| Learned | the seven ratios, standardised | per split, on its training rows only | walked from the exported model, exact |
| Controls | the training mean, or the measurement | per split | not shown as predictors |

## The engine

Every model here is implemented in [blastfrag](https://github.com/fsantibanezleal/CAOS_BlastFrag),
whose `docs/methods/` derives each one in more detail. These pages describe the methods as this
product applies them, including the settings it chooses where a source is silent.
