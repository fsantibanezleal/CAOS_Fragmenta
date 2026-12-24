# The two published models fitted on sieved blasts

The fragment size-energy fan model of Sanchidrian and Ouchterlony (2023) and xP-frag of the same authors (2017) predict
the size $`x_P`$ of a blast at any passing $`P`$ from the absolute pattern, the rock, the delay and the energy, with
parameters fitted on sieved full-scale blasts and used here as printed. The engine `blastfrag` implements them as the arms
`fan-energy-2023` and `xp-frag-2017` (the engine's method pages on
[the fan model](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/17_fan-energy-model.md) and on
[xP-frag](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/18_xp-frag-model.md)). They are published models, not methods of this
product, they are not refitted, and they are not arms of the three protocols of this benchmark: neither answers a single
corpus blast, so they are scored on five external sites whose fines were counted.

---

## 1. The fan size-energy model

The paper observes that the size-energy lines of different percentages passing of one rock converge to a common point,
like the ribs of a fan. For $`P`$ in percent (Eq. 20 of the paper):

```math
x_P \;=\; L_c\, J_S^{\xi}\, J_O^{\omega}\, x_0^{*}\left(\frac{E^{*}}{E_0^{*}}\right)^{-\alpha(P)},
\qquad L_c=\sqrt{HS},\quad J_S=\min(S_J,B),\qquad
E^{*}=\frac{E\,f_C(\Pi)\,L_c^{\lambda}}{\sigma^{\beta}},\quad \sigma=\frac{\sigma_c^{2}}{2Y}\quad\text{(Eq. 19c)}.
```

The cooperation function between neighbouring holes (Eq. 17) multiplies the energy:

```math
f_C(\Pi)=\frac{1}{d_1+(1-d_1-d_2\Pi)\,e^{-d_3\Pi}},\qquad \Pi=\frac{c_P\,\Delta t}{S}.
```

It is exactly 1 with no delay, when all holes fire together, rises to about 2.1 at a dimensionless delay near 35 and falls
back beyond it. Cooperation therefore raises the reduced energy and makes the fragments finer; the rock strength
$`\sigma`$ lowers the reduced energy and makes them coarser.

The exponent of the energy depends on the passing, in three printed forms (Eq. 4, Eq. 24, Eqs. 25 and 26):

```math
\begin{aligned}
\text{par-12:}\quad &\alpha(P)=a_{100}+(a_{50}-a_{100})\left(\tfrac{100}{P}-1\right)^{1/b}\\
\text{par-13:}\quad &\alpha(P)=a_{100}+(a_P^{*}-a_{100})\left[\left(\tfrac{100}{P}\right)^{\mu}-1\right]^{1/b}\\
\text{par-14:}\quad &\text{as par-13 with}\quad b=b_0\left(\tfrac{E^{*}}{E_0^{*}}\right)^{\zeta}
\end{aligned}
```

Parameters of Table 3 of the paper, as printed:

| | par-12 | par-13 | par-14 |
|---|---|---|---|
| $`\xi`$ | 0.4194 | 0.4182 | 0.4175 |
| $`\omega`$ | 0.4988 | 0.5021 | 0.4982 |
| $`x_0^{*}`$ | 3434 | 4281 | 1773 |
| $`E_0^{*}`$ | 9.38e-07 | 6.54e-07 | 1.29e-06 |
| $`\lambda`$ | 1.5207 | 1.5270 | 1.5161 |
| $`d_1`$ | 0.7590 | 0.7575 | 0.7561 |
| $`d_2`$ | 0.0346 | 0.0342 | 0.0342 |
| $`d_3`$ | 0.0354 | 0.0353 | 0.0352 |
| $`\beta`$ | 0.5952 | 0.5874 | 0.5863 |
| $`a_{100}`$ | 0.5784 | 0.6067 | 0.5780 |
| $`a_{50}`$ (par-12), $`a_P^{*}`$ (13, 14) | 0.6992 | 0.8405 | 0.8430 |
| $`b`$ (12, 13), $`b_0`$ (14) | 3.0309 | 1.6078 | 1.0781 |
| $`\zeta`$ | - | - | 0.0230 |
| $`\mu`$ | - | 0.2775 | 0.2508 |

$`H`$ is the bench height, $`S`$ the spacing and $`B`$ the burden (m), $`S_J`$ the mean joint spacing (m), $`J_O`$ Lilly's
joint orientation index from 10 to 40, $`E`$ the powder factor above grade times the explosive energy (MJ/m3), $`c_P`$
the P-wave velocity (m/s), $`\Delta t`$ the in-row delay, $`\sigma_c`$ the uniaxial compressive strength (MPa) and $`Y`$
Young's modulus. The paper fits 3 to 100 percent and reports, in sample on its 186 sieved blasts, a median absolute
relative error of $`x_P`$ of 0.1855, 0.1853 and 0.1833 for the three sets.

## 2. xP-frag

xP-frag (2017) works by dimensional analysis. Here $`P`$ is a **fraction** from 0.05 to 1 (Eq. 42, with $`k_2`$ of Eq. 44):

```math
\frac{x_P}{L_c}=k\left[\min\!\left(\tfrac{s_j}{B},a_s\right)+a_o j_o\right]k_2^{\,h}
\left(\frac{\bar\sigma}{q\,e}\right)^{\kappa}L_c^{-\lambda\kappa}f_t(\Pi_t),
\qquad k_2=\frac{B}{\sqrt{HS}\cos\theta},\quad\bar\sigma=\frac{\sigma_c^{2}}{2E},\quad j_o=\frac{J_O}{40}.
```

The delay function (Eq. 43) multiplies the size:

```math
f_t(\Pi_t)=d_1+(1-d_1-d_2\Pi_t)\,e^{-d_3\Pi_t},\qquad \Pi_t=\frac{c_P\,\Delta t}{S}.
```

It is 1 with no delay and lowest, 0.432 at the median size, near a dimensionless delay of 36.

The P-functions of Table 8 (Eqs. 45 to 53):

```math
\begin{aligned}
k&=4.873\,P^{1.280}\\
a_s&=0.4539+0.1557\,P^{-1.123}(1-P)^{0.1}\\
a_o&=0.05431+0.1737\,P^{-1.012}\\
\kappa&=0.161+0.373\,(1/P-1)^{0.3648}\\
h&=1.207\,(P-0.04744)^{0.3152(1-P)^{1.25}}\\
\lambda&=0.8201+2.773P-22.33P^2+59.62P^3-65.06P^4+25.79P^5\\
d_1&=0.7811-0.06989\,P\\
d_2d_3&=0.000836+0.003832P-0.0137P^2+0.0217P^3-0.012P^4\\
d_2/d_3&=P^{-0.09161}(1.01-P)^{0.2062}e^{0.3034P}
\end{aligned}
```

$`q`$ is the **total** powder factor (kg/m3), $`e`$ the explosive energy (MJ/kg), $`E`$ Young's modulus and $`\theta`$ the
hole inclination from the vertical; the other symbols are those of section 1.

## 3. Inputs, and why the corpus gets no answer

Both arms read their inputs from the blast's metadata and abstain, naming every missing one, rather than impute it. The
fan model reads the powder factor **above grade** and never takes the total factor in its place; xP-frag reads the total
factor and also the hole inclination. A delay of zero and vertical holes are valid inputs for xP-frag.

The fan model answers 0 of the 97 corpus blasts and xP-frag 0. The corpus prints its geometry only as ratios, so
burden, spacing and bench height in metres count as missing, and apart from Young's modulus it prints none of the joint,
wave-velocity, strength, delay or explosive-energy inputs. Missing from every corpus blast:

- fan model: `burden_m`, `spacing_m`, `bench_height_m`, `joint_spacing_m`, `joint_orientation_index`, `powder_factor_above_grade_kg_m3`, `explosive_energy_MJ_kg`, `p_wave_velocity_m_s`, `in_row_delay_ms`, `ucs_MPa`;
- xP-frag: `burden_m`, `spacing_m`, `bench_height_m`, `joint_spacing_m`, `joint_orientation_index`, `total_powder_factor_kg_m3`, `explosive_energy_MJ_kg`, `p_wave_velocity_m_s`, `in_row_delay_ms`, `ucs_MPa`, `hole_inclination_deg`.

## 4. The five sites whose fines were counted

The engine ships 32 blasts of five external sites (`load_fines_counted_sites()`), where the whole muckpile or part of it
was sieved, or a sieved or mass-balanced fraction below 120 mm was combined with image analysis above it. El Aljibe is a
quarry, in Spain, with two series of blasts (2018 and 2022).

| Site | Blasts | How the fragments were sized | Source and licence |
|---|---|---|---|
| Barap | 7 | whole muckpile sieved | https://doi.org/10.1007/s00603-016-1094-x, CC BY 4.0 |
| Vandle | 4 | a quarter of each pile sieved | https://doi.org/10.1007/s00603-016-1094-x, CC BY 4.0 |
| Langasen | 4 | in-pit sorting with laboratory sieving of the fines | https://doi.org/10.1007/s00603-016-1094-x, CC BY 4.0 |
| El Aljibe 2018 | 6 | belt-scale mass balance below 120 mm with image analysis above | https://doi.org/10.1007/s00603-018-1470-9, CC BY 4.0 |
| El Aljibe 2022 | 11 | mobile screen and laboratory sieving below 120 mm with image analysis above | https://doi.org/10.1007/s00603-022-02856-1, CC BY 4.0 |

A sixth site, Zhenjiang, is left out because its source prints no licence line (https://doi.org/10.11660/slfdxb.20200110).

How the predictors of this product, fitted on the corpus, did on these 32 blasts is on
[its own page](22_external-quarries.md).

## 5. Scores

Mean absolute log error of $`x_{50}`$ (in brackets the mean log error, $`\ln(\hat x_{50}/x_{50})`$, positive when too
coarse), from `published_sieved` in `data/derived/benchmark.json`. The null predicts the corpus mean size, 0.2516 m.

| Site | fan model `par-12` | fan model `par-13` | fan model `par-14` | xP-frag | null |
|---|---|---|---|---|---|
| Barap | abstains | abstains | abstains | abstains | 0.671 (-0.671) |
| Vandle | abstains | abstains | abstains | 0.259 (+0.259), in fit | 0.402 (+0.402) |
| Langasen | abstains | abstains | abstains | abstains | 0.581 (+0.581) |
| El Aljibe 2018 | 0.177 (+0.177), in fit | 0.223 (+0.223), in fit | 0.204 (+0.204), in fit | 0.118 (-0.115), out of fit | 0.307 (+0.307) |
| El Aljibe 2022 | 0.293 (+0.273), in fit | 0.326 (+0.320), in fit | 0.313 (+0.301), in fit | 0.432 (+0.420), out of fit | 0.541 (+0.520) |

Where a model abstains on every blast of a site, its sources do not print what it reads. The fan model lacks, at Barap,
`explosive_energy_MJ_kg`, `powder_factor_above_grade_kg_m3`; at Vandle, `powder_factor_above_grade_kg_m3`; at Langasen, `in_row_delay_ms`, `powder_factor_above_grade_kg_m3`. xP-frag lacks, at Barap, `explosive_energy_MJ_kg`, `hole_inclination_deg`, and at Langasen, `hole_inclination_deg`, `in_row_delay_ms`.

## 6. Reading the table honestly

- The fan model was fitted on all five sites (in fit), but it answers only El Aljibe 2018 and 2022, because the sources of
  Barap, Vandle and Langasen do not print every input it reads. Its errors there show that the engine reproduces the
  published model on blasts its authors had, not that it transfers to another site.
- xP-frag was fitted on 169 sieved blasts that include Barap, Vandle and Langasen and do not include El Aljibe. Its El
  Aljibe scores are the only out-of-fit test of a published sieve-fitted model in the product: 0.118 in 2018 and 0.432 in
  2022, against 0.307 and 0.541 for the null. The margin over the null is wide in 2018 and narrow in 2022.
- Its Vandle score, 0.259, is in fit.
- Thirty-two blasts at five sites, two of them with no prediction from either model, show how the two models behave and
  where they abstain. They do not measure the accuracy of either model at a new site.
- The rock values of the 2018 El Aljibe blasts are those measured for the 2022 blasts, so the two series share one rock
  description.

## 7. Where the reader meets them

- **Benchmark**, topic Published reproductions, section "Two published models fitted on sieved blasts": the corpus inputs
  each model lacks, the five sites, the score table and predicted against measured $`x_{50}`$ per variant.
- **Methodology**, the topic on the Kuz-Ram mean size and the sieve-fitted models: one headed part for each model.
- **App**, Design group, sub-tab Sieve-fitted models: both models run in the browser on the reader's inputs, opening with
  El Aljibe 2018 B1 loaded; the port is held to the engine's fixtures to a relative $`10^{-9}`$.
- **Notebooks**: one of the twenty-seven, [two published models fitted on sieved blasts](../../notebooks/en/05-learned-arms/05-two-published-models-fitted-on-sieved-blasts.ipynb)
  (level 3), runs both on the corpus and on the five external sites, shows where they break and compares them with two
  predictors fitted on the corpus.

## Sources

- Sanchidrian, J.A. and Ouchterlony, F. (2023). Blast-fragmentation prediction derived from the fragment size-energy fan
  concept. Rock Mechanics and Rock Engineering 56:8869-8889, https://doi.org/10.1007/s00603-023-03496-9, CC BY 4.0.
- Sanchidrian, J.A. and Ouchterlony, F. (2017). A distribution-free description of fragmentation by blasting based on
  dimensional analysis. Rock Mechanics and Rock Engineering 50:781-806, https://doi.org/10.1007/s00603-016-1131-9,
  CC BY 4.0.
- The site sources are listed in section 4.
