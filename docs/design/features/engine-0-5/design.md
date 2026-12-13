# Design: the product on blastfrag 0.5.0

- **Pins.** `requirements-precompute.txt` and `notebooks/requirements.txt` move to `blastfrag==0.5.1`; the technology table of the SDD
  follows (`scripts/check_tech_matrix.py`). The bake is unchanged in shape: `data-pipeline/run.py` pins BLAS to one thread, bakes the cases, the
  models files and the benchmark.
- **Arms.** `stages/train.py` builds the four added arms under their engine names (`pooled-rock-factor`, `site-centred-residual`, `gaussian-process`,
  `quantile-boosting`); `stages/infer.py` predicts with them (the residual learner on all the blasts of a site together, because it centres the inputs on the
  site's mean design); `stages/export.py` writes `interval_90_m` beside the point where an arm returns an interval.
- **Portable models.** `stages/models.py` exports the four arms through the engine's `export_arm`. The pooled rock factor and the residual learner are
  exported as a rock factor (the browser multiplies it by its own Kuznetsov size at a factor of one), so their fixtures are not sizes; the residual learner
  also needs the site's mean design, which the models file carries as `fixtures.site_means`. A fixture of an interval arm carries its expected interval.
- **Benchmark.** `stages/benchmark.py` builds the artifact from the engine's document (`BenchmarkResult.to_document`, schema `blastfrag.benchmark/v3.2`, v3.1 before engine 0.8.0):
  every arm in every protocol with the fields of its kind, `extensions`, `verdict.proposed_methods` and, in `site_meta`, each site's pooled rock factor
  (fit on every site). The product's schema id stays `fragmenta.benchmark/v3`; every new field is optional in the schema, so contract 2.1.0 is a minor
  bump that `scripts/check_contract_versions.py --base v0.10.001` accepts.
- **Texts.** `pipeline/verdict_texts.py` renders the sentences of the two verdicts in English and Spanish from the structured fields the engine returns, and
  the English equals the engine's own text (EF-011). Abstention reasons go through the reason catalogue (`pipeline/reasons.py`), which gained the unfitted and
  too-few-sites texts of the two proposed arms; an engine text the catalogue does not know stops the bake (EF-012).
- **Units gate.** `pipeline/core/units_gate.py` (GUIDE R-B3, CAOS_MANAGE `conventions/units-gate.md`): every predicted size and interval bound is finite,
  positive and inside the observed range of x50 widened by one range on the log scale (0.02 to 0.96 m observed, 0.000417 to 46.08 m admitted). It runs
  before a case, the benchmark or a models file is written, and over every shipped artifact in the release gate (`stages/validate.py`). The gate is loose
  on purpose: it is about units, and an arm that is badly wrong is reported as badly wrong, not stopped (the refitted regression predicts 2.004 m for
  blasts that measured at most 0.96 m, held out by site). The rock-factor arms are judged in metres in the case artifacts, not in their portable fixtures.
- **Comparison.** `scripts/compare_committed_numbers.py OLD NEW` flattens `data/derived/**` at two git revisions, classes every difference (added, stamp,
  expected, moved, removed) and exits 1 on a moved or removed path; the patterns it allows are the verdict fields the two added interval methods change.
- **Product record.** `product.json` declares the technical report and the manuscript on the two proposed methods (`covers` BS-1, BS-2, NC-1; the concept
  DOIs stay empty until the records are published) and the new engine entry points.
