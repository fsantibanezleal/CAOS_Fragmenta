# Quantile boosting

Arm `quantile-boosting`, a published method (Wang et al. 2026) added with engine `blastfrag` 0.5.0, the second published way of putting an interval on a fragmentation prediction that the pooled rock factor is compared with.

---

## 1. The model

Wang et al. build prediction intervals for fragmentation with quantile LightGBM. The engine uses scikit-learn's gradient boosting with the quantile loss instead, so no dependency is added. The loss at level $`\tau`$ is the pinball loss of Koenker and Bassett (1978):

```math
\rho_\tau(u)=u\,(\tau-\mathbb 1[u<0]),\qquad \hat q_\tau=\arg\min_f\sum_i\rho_\tau\big(\ln x_{50,i}-f(\mathbf x_i)\big).
```

Three models are fitted, at $`\tau=0.05,\,0.5,\,0.95`$, each a fixed small ensemble of 150 trees of depth 2 with learning rate 0.05, on the seven ratios. The median is the point estimate; the outer levels, put in order if they cross, are the 90 percent interval.

Three quantiles are not a distribution function, so this arm carries an interval and no distribution, and it has no continuous ranked probability score.

## 2. Measured on the shipped benchmark

<!-- facts:interval-arms -->
| arm | held out by site: score, every blast | covered by the 90 percent interval | mean log width | CRPS on ln x50 | score, blasts with geometry | covered | random 80/20: median coverage |
|---|---|---|---|---|---|---|---|
| Kuznetsov mean size, partially pooled rock factor | 0.177 | 0.912 | 2.15 | 0.311 | 0.177 | 0.912 | 0.943 |
| pooled rock factor with a site-centred residual | 0.200 | 0.923 | 2.15 | 0.316 | 0.200 | 0.923 | 0.944 |
| Gaussian process | -0.026 | 0.825 | 1.56 | 0.354 | -0.075 | 0.868 | 0.895 |
| quantile boosting | 0.049 | 0.711 | 1.31 | n/a | 0.028 | 0.758 | 0.842 |
| scale-free Kuznetsov anchor, no hole diameter | 0.236 | 0.845 | 1.65 | n/a | 0.159 | 0.835 | 0.895 |
| shrunk Kuznetsov anchor, site rock factor | 0.481 | 0.912 | 1.70 | 0.259 | 0.481 | 0.912 | 0.947 |
| shrunk Kuznetsov anchor, transferred rock factor | 0.361 | 0.879 | 1.65 | 0.256 | 0.361 | 0.879 | 0.941 |
| shrunk Kuznetsov anchor, imputed hole diameter | 0.420 | 0.887 | 1.61 | 0.247 | 0.361 | 0.879 | 0.947 |
<!-- /facts -->

### Every protocol

<!-- facts:arm-quantile-boosting -->
Evidence for **quantile boosting** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.728, 5th to 95th percentile 0.51 to 0.87;
- deduplicated, 100 draws: median 0.729;
- held out by site, every blast: 0.049 (site-resampled 95 percent interval -1.45 to 0.49);
- held out by site, the 91 blasts with geometry: 0.028 (-1.43 to 0.51);
- error by held-out campaign: lowest at Akdaglar (0.035 m RMSE), highest at Dongri-Buzurg (0.292 m).
<!-- /facts -->

## 3. Where it breaks

- Each quantile is fitted separately, so the interval can be narrow on training-like blasts and wrong on a new mine; the table reports the coverage reached on each protocol.
- With 97 blasts in ten sites the 5th and 95th percentiles are estimated from very few points per leaf; the depth-2 trees limit the damage and cap the flexibility.
- The model carries the Young modulus as an input, so held out by site it extrapolates in a variable that takes ten values.

## 4. Using it on your own blasts

```python
import blastfrag as bf

arm = bf.QuantileBoosting().fit(bf.load_training_corpus())
prediction = arm.predict_one(blast)   # x50_m and interval_90_m
```

## Sources

- Koenker, R. and Bassett, G. (1978). Regression quantiles. *Econometrica* 46:33-50. [doi:10.2307/1913643](https://doi.org/10.2307/1913643)
- Wang et al. (2026). Prediction intervals for blast fragmentation with quantile LightGBM. *China Safety Science Journal* 36(2):163-171. No DOI located; the title is as cited by the engine's page.
- Engine description: [blastfrag docs/methods/12_interval-arms.md](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/12_interval-arms.md)
- Results: [results/07](../results/07_proposed-methods.md)
