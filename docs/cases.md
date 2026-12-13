# Cases

Sixteen cases in six categories. Each carries, in both languages and on the artifact itself, the reason
it is in the matrix, eight design variants, and the controls that can fire on it. The App shows one case
at a time; Experiments and Benchmark are the pages that summarise across them.

1. [The matrix](cases/01_the-matrix.md): what each case tests and what it shows.
2. [The controls](cases/02_the-controls.md): the four cases where the product must refuse, stamp or
   recover, and what each one checks.

<!-- facts:cases -->
| case | category | blasts | learned arms fitted without | answered | abstained | controls |
|---|---|---|---|---|---|---|
| `ctrl-degenerate` | negative-control | 6 | nothing (not in the corpus) | 0 | 132 | degenerate negative control: passed |
| `ctrl-oracle` | positive-control | 8 | nothing (not in the corpus) | 160 | 16 | positive control: passed |
| `real-akdaglar` | real-campaign | 22 | Akdaglar | 461 | 23 | - |
| `real-dongri-buzurg` | real-campaign | 9 | Dongri-Buzurg | 189 | 9 | - |
| `real-enusa` | real-campaign | 12 | Enusa | 252 | 12 | - |
| `real-granite-ne` | extrapolation-control | 5 | nothing (not in the corpus) | 75 | 35 | extrapolation control: passed |
| `real-miami` | negative-control | 6 | Miami | 66 | 66 | geometry negative control: passed |
| `real-mrica` | real-campaign | 11 | Mrica | 231 | 11 | - |
| `real-murgul` | real-campaign | 7 | Murgul | 143 | 11 | - |
| `real-ozmert` | real-campaign | 7 | Ozmert | 147 | 7 | - |
| `real-reocin` | real-campaign | 10 | Reocin | 210 | 10 | - |
| `real-reocin-ug` | real-campaign | 6 | Reocin-UG | 126 | 6 | - |
| `real-soma` | real-campaign | 7 | Soma | 147 | 7 | - |
| `synth-ibsd-capped` | structural-control | 12 | nothing (not in the corpus) | 230 | 34 | - |
| `synth-sweep-burden` | parameter-sweep | 12 | nothing (not in the corpus) | 240 | 24 | - |
| `synth-sweep-powder` | parameter-sweep | 12 | nothing (not in the corpus) | 235 | 29 | - |
<!-- /facts -->
