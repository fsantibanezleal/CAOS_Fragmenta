# Design: the product on blastfrag 0.8.0

- **Pins.** `requirements-precompute.txt` and `notebooks/requirements.txt` move to `blastfrag==0.8.0`; the engine stamp of every artifact is 0.08.000. No point prediction moves.
- **Predictive.** The log size of a shrunk anchor is a censored Student-t, `Y = min(c + s T, ln XB)`, with `s^2 = v_k + tau2/S + sig2` (plus the imputation variance for a blast with no published hole diameter) and the
  Welch-Satterthwaite degrees of freedom, floored at one. The median is the point; the mass above the block is an atom at the block size.
- **Portable models.** `stages/models.py` exports the `predictive` object of each shrunk anchor (`tau2`, `sig2`, `n_sites`, `n_rows`, `imputed_var`) and builds the interval fixtures through `bf.predict_portable_interval`,
  checking them against the fitted arm's grouped interval to a relative `INTERVAL_PARITY` (1e-9); a mismatch stops the bake. The fixtures are made from inputs alone, a measured size never reaches them.
  models-file 1.5.0.
- **Benchmark.** The three anchors score a distribution in every protocol; the outcome is in `verdict.proposed_methods["anchor-predictive"]` and the full-corpus numbers in `extensions.anchor_predictive`, every sentence in
  English and Spanish (`verdict_texts.render_predictive`, whose English equals the engine's `_predictive_statement`; the comparator is read from the outcome). The reason catalogue knows the not-evaluated texts. benchmark 2.5.0.
- **Cases.** Every case artifact carries the 90 percent interval of the three anchors beside the point.
- **Browser.** `engine/studentT.ts` ports the engine's log-gamma, distribution function, safeguarded quantile and censored interval; `engine/learned.ts` mirrors the portable reader with the interval;
  `engine/design.ts` answers the design page with the interval. `lib/predictive.ts` computes the coverage by site from the baked intervals and the measured sizes, and where the gain sits from the artifact's two row sets.
- **Pages.** The interval arms of the tables list the anchors; `PredictiveVerdict` on the proposed-methods page, the Introduction block and count, the story, and the methodology topic `AnchorPredictive` in both languages.
