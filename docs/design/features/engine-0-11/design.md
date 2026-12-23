# Design: the product on blastfrag 0.11.0

- **Pins.** `requirements-precompute.txt` and `notebooks/requirements.txt` move to `blastfrag==0.11.0`; the engine stamp of every artifact is 0.11.000. The bake still builds the benchmark from `bf.default_arms()` and engine 0.11.0 reads a printed hole diameter only where the site registry has none, so no corpus number moves.
- **The report.** `stages/benchmark.py` writes `external_methods = bf.external_report()` after `published_sieved`: every benchmark arm, fitted on the corpus alone, on the 32 blasts of five external quarries, with the diameter printed and withheld, and the calibration by one to three revealed blasts. The product computes no score itself; it copies the document. A bake whose engine lacks `external_report` fails.
- **Repeated blocks.** `sites`, `excluded` and `null` repeat those of `published_sieved`, so that the object stands alone; a test holds the two equal.
- **Reasons.** Every `reason` is replaced by `reasons.from_engine(...)`; null stays null. The four kinds that occur (no rock factor, a group instead of a size, a value outside the plausible range, no hole diameter) and the excluded site already have entries; a text with no entry stops the bake.
- **Contract.** benchmark 2.7.0 (minor): `external_methods` is optional at the top level; every 2.6.0 field keeps its place. The models-file contract does not change.
- **Out of this unit.** The Benchmark section and the sentence in Design are unit P2; documents and notebooks are unit P3.
