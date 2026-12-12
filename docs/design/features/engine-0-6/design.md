# Design: the product on blastfrag 0.6.0

- **Pins.** `requirements-precompute.txt` and `notebooks/requirements.txt` move to `blastfrag==0.6.0`.
- **Arms.** `stages/train.py` builds `shrunk-anchor` and `shrunk-anchor-transfer` under their engine names; `stages/infer.py` lists both in `GROUPED_ARMS`, because the anchor and the within-site
  term centre on the mean design of the site's blasts, so the engine reader takes a site's blasts as one set.
- **Portable models.** `stages/models.py` exports both through `bf.export_arm` (kind `shrunk-anchor`, a size in metres, not a factor). The reader needs the three site means of ln k1, ln XB and
  ln H/B (`fixtures.anchor_site_means`) and, for the published form, the site. Fixture values come from the fitted arm predicting each site's blasts together with the measured size withheld.
- **Benchmark.** The two arms are in every protocol; their verdicts are in `verdict.proposed_methods` and their comparison and fit in `extensions.shrunk_anchor`, every sentence in English and Spanish
  (`verdict_texts.render_anchor`, whose English equals the engine's `_anchor_statement`). The reason catalogue knows the engine's unfitted and too-few-sites texts.
- **Browser.** `engine/learned.ts` mirrors the engine reader (`PredictOptions.anchorSiteMean`, `site`); `engine/design.ts` computes the site means from the site's planned designs with the changed blast in
  place and passes the site; the arms carry no interval.
- **Contracts.** models-file 1.2.0 and benchmark 2.2.0, each a minor bump with its History row.
