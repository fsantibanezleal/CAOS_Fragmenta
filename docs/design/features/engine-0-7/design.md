# Design: the product on blastfrag 0.7.0

- **Pins.** `requirements-precompute.txt` and `notebooks/requirements.txt` move to `blastfrag==0.7.0`.
- **Arm.** `stages/train.py` builds `scale-free-anchor` under its engine name; `stages/infer.py` lists it in `GROUPED_ARMS` (it predicts a site's blasts together). It is not a factor arm: its answer is a
  size in metres with a 90 percent interval, and it joins the interval arms.
- **Portable models.** `stages/models.py` exports it through `bf.export_arm` (kind `scale-free-anchor`). The reader needs four site means over ALL the blasts of a site (the mean of the scale-free term,
  of ln E, of ln XB and of ln H/B; `fixtures.scale_free_site_means`) and no hole diameter and no site. Fixture values come from the fitted arm predicting each site's blasts together with the measured size withheld.
- **Benchmark.** The arm is in every protocol; its verdict is in `verdict.proposed_methods["scale-free-anchor"]` and its full-corpus fit and comparison in `extensions.scale_free_anchor`, every sentence in
  English and Spanish (`verdict_texts.render_scale_free`, whose English equals the engine's `_scale_free_statement`; the comparator is read from the verdict). The reason catalogue knows the engine's unfitted and
  too-few-sites texts.
- **Browser.** `engine/learned.ts` mirrors the engine reader (`PredictOptions.scaleFreeSiteMean`, value and interval); `engine/design.ts` computes the four site means from the site's planned designs with the changed blast
  in place and answers Miami. The sealed confirmation on Granite-NE is computed in the browser from the baked case (`lib/fieldConfirmation.ts`), and the Miami cap count from the baked Miami case.
- **Pages.** Catalogue entry, intervals table, proposed-methods page (`ScaleFreeVerdict`), the Introduction block, the story, and a methodology topic (`ScaleFreeAnchor`) in both languages.
- **Contracts.** models-file 1.3.0 and benchmark 2.3.0, each a minor bump with its History row.
