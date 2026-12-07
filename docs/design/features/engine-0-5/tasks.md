# Tasks: the product on blastfrag 0.5.0

1. Pin the engine (EF-001).
2. The four arms in the train, infer, export and models stages, and the contracts (EF-002 to EF-005).
3. The benchmark stage: extensions, proposed verdicts in both languages, pooled site factors (EF-006 to EF-013).
4. The units gate in the bake and over the shipped artifacts (EF-014 to EF-016).
5. The k-shot skipped sites and the comparison of committed numbers (EF-017, EF-018).
6. The bake, the artifacts, the results pages, the method pages 13 to 16 and the README block.

## Convergence, 2026-12-06

| Requirement | Gate | Result |
|---|---|---|
| EF-001 to EF-013 | `tests/test_engine_0_5.py` | passed, 17 tests, on the artifacts of the bake of 2026-12-06 |
| EF-014 to EF-016 | `tests/test_units_gate.py` | passed, 26 tests, including a whole case at x1000 and at x100, NaN and a constant learned arm |
| EF-017 | `tests/test_engine_0_5.py` | passed: no site was skipped at any k |
| EF-018 | `scripts/compare_committed_numbers.py v0.10.001 HEAD` | 0 moved, 0 removed, 52 expected, 270 stamps, 218,748 added paths |
| all | `tests/adversarial/test_adv_engine_0_5.py` | passed: each requirement's plant fails the gate that names it |

The release checks of task 6:

- **Against 0.10.001**, path by path: no number of an arm of the previous release moved. The paths that differ and are
  declared are the verdict fields the two added interval methods change (the best learned arm, its interval and its
  margin, the supports, the counts of learned arms, the protocol gap, the outcome sentence), the lists that name arms, the
  engine texts reworded for the new arms, the extrapolation control's count of predictions (40 to 60 on Granite-NE,
  five blasts and twelve arms) and the contract versions of the readiness document.
- **The bake**: 16 cases, 11 models files and the benchmark in 2,790 s on one BLAS thread. The extension numbers of the
  benchmark (1,835 of them) equal, to 1e-12, those of a separate run of the engine's own benchmark.
- **One finding against the engine**: its portable reader of quantile boosting compares float64 inputs where
  scikit-learn compares float32, so 4 of 3,828 fixtures of the four new arms differ by up to 2 percent from the fitted
  arm; on float32-rounded inputs all 1,276 quantile fixtures agree
  (`tests/test_pipeline.py::test_the_portable_models_reproduce_the_fitted_models_at_every_fixture`).
