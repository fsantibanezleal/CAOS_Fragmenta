# Gaussian process

Arm `gaussian-process`, a published method (Gao et al. 2018) added with engine `blastfrag` 0.5.0 so that the pooled rock factor is compared with a published way of putting an interval on a fragmentation prediction, on the same protocols and under the same coverage statistic.

---

## 1. The model

The arm fits a Gaussian process on the seven standardised ratios with a log target. The kernel is chosen among the five that the source compares: radial basis, Matern 3/2, Matern 5/2, rational quadratic, and a dot product with white noise. With kernel $`k = c\,k_0+\sigma_n^2\delta`$ and a normalised target,

```math
\boldsymbol\alpha=(K+\sigma_n^2 I)^{-1}\mathbf y,\qquad \mu(\mathbf x)=\mathbf k_*^\top\boldsymbol\alpha,\qquad
\sigma^2(\mathbf x)=k(\mathbf x,\mathbf x)-\mathbf k_*^\top (K+\sigma_n^2 I)^{-1}\mathbf k_*,
```

where $`K`$ is the kernel matrix of the training blasts and $`\mathbf k_*`$ its vector against the new blast. The mean and the standard deviation are rescaled by the standard deviation of the target. The predictive variance includes the noise, so the interval is for a new blast, not for the mean function. The point is the median $`\exp(\mu)`$ and the 90 percent interval is the exponential of the 5th and 95th percentiles of the predictive Gaussian on $`\ln x_{50}`$.

## 2. Choosing the kernel without the held-out site

The kernel is chosen by cross-validation grouped by site inside the training rows, scored by the held-out mean log predictive density, so a held-out site never takes part in the choice. The chosen kernel per outer fold is written into the benchmark.

The split that the source used is not stated on the pages held for this work; this arm does not claim to reproduce the source's numbers.

## 3. Measured on the shipped benchmark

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

<!-- facts:arm-gaussian-process -->
Evidence for **Gaussian process** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.626, 5th to 95th percentile 0.19 to 0.84;
- deduplicated, 100 draws: median 0.691;
- held out by site, every blast: -0.026 (site-resampled 95 percent interval -0.87 to 0.17);
- held out by site, the 91 blasts with geometry: -0.075 (-1.01 to 0.14);
- error by held-out campaign: lowest at Murgul (0.028 m RMSE), highest at Reocin-UG (0.353 m).
<!-- /facts -->

## 4. Where it breaks

- The seven ratios include the Young modulus, which takes one value per site; with ten sites a smooth kernel in that direction interpolates between ten points, and held out by site it extrapolates.
- The interval is calibrated by the model's own variance, with nothing that guarantees coverage for a site it has not seen; the table above reports the coverage actually reached on each protocol.
- The cost grows with the cube of the number of blasts, which is immaterial at 97 blasts and not a general property.

## 5. Using it on your own blasts

```python
import blastfrag as bf

arm = bf.GaussianProcess().fit(bf.load_training_corpus())
prediction = arm.predict_one(blast)   # x50_m, interval_90_m and a distribution on ln x50
```

## Sources

- Gao, W. et al. (2018). Gaussian process kernels compared on blast fragmentation. [doi:10.1007/s00366-017-0544-8](https://doi.org/10.1007/s00366-017-0544-8)
- Engine description: [blastfrag docs/methods/12_interval-arms.md](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/12_interval-arms.md)
- Results: [results/07](../results/07_proposed-methods.md)
