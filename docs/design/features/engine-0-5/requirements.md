# Requirements: the product on blastfrag 0.5.0

Specified 2026-12-06 from a written brief and the entry review of that day; the requirements were fixed before the code and the gates were written with it
(ADR-0075). The engine's own features (the partially pooled rock factor, the site-centred residual, the interval methods, the declared criteria) are designed in
its SDD; this is what the product bakes, ships and checks of them. EARS.

| ID | Requirement | Gate |
|---|---|---|
| EF-001 | THE precompute and notebook requirements SHALL pin `blastfrag==0.11.0` (0.5.1 when this feature was specified), and EVERY artifact SHALL carry the engine's version and the engine's benchmark schema. | `tests/test_engine_0_5.py::test_the_engine_is_pinned_to_0_11_0_in_the_precompute_and_notebook_requirements` `tests/test_engine_0_5.py::test_every_artifact_carries_the_new_engine_stamp` |
| EF-002 | THE benchmark SHALL carry the pooled rock factor, the site-centred residual, the Gaussian process and quantile boosting in EVERY protocol, with their provenance. | `tests/test_engine_0_5.py::test_the_four_arms_are_in_every_protocol_of_the_benchmark` |
| EF-003 | WHERE an arm returns a 90 percent interval, THE benchmark SHALL carry the interval of EVERY blast it answers, and its coverage and distribution scores on both row sets. | `tests/test_engine_0_5.py::test_the_arms_that_return_an_interval_carry_it_and_its_distribution_scores` |
| EF-004 | EVERY case artifact SHALL carry the prediction of the four arms, and WHERE an arm answers a blast its interval SHALL be a pair of sizes that holds the point. | `tests/test_engine_0_5.py::test_every_case_predicts_with_the_four_arms_and_the_interval_arms_carry_theirs` |
| EF-005 | EVERY models file SHALL carry the four arms in the portable format the browser evaluates. | `tests/test_engine_0_5.py::test_the_models_files_carry_the_arms_the_browser_re_scores` |
| EF-006 | THE benchmark SHALL judge each proposed method by its own declared criterion and carry the digest of the declaration. | `tests/test_engine_0_5.py::test_each_proposed_method_is_judged_by_its_own_criterion_with_the_pinned_digest` |
| EF-007 | EVERY sentence of a proposed method's verdict SHALL exist in English and Spanish, and the English SHALL be the engine's own text. | `tests/test_engine_0_5.py::test_every_sentence_of_a_proposed_verdict_is_in_both_languages` |
| EF-008 | THE benchmark SHALL carry the k-shot curve, the prior sweep, the posterior predictive check, the residual search, partial dependence and comparison, and the twin-excluded run. | `tests/test_engine_0_5.py::test_the_extensions_carry_the_curve_the_sweep_the_check_and_the_twin_run` |
| EF-009 | EVERY site of the benchmark SHALL carry its pooled rock factor, a median inside a 90 percent interval. | `tests/test_engine_0_5.py::test_every_site_has_its_pooled_rock_factor_with_an_interval_around_the_median` |
| EF-010 | WHEN a blast has no resolvable geometry, THE arms that need it SHALL abstain with the engine's reason in English and Spanish and no interval. | `tests/test_engine_0_5.py::test_miami_abstains_in_the_two_proposed_arms_with_the_reason_in_both_languages` |
| EF-011 | THE English sentences the product writes for the verdicts SHALL equal the engine's text, so a change of wording in the engine fails here. | `tests/test_engine_0_5.py::test_the_pooled_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers` |
| EF-012 | IF the engine writes a reading or a reason the catalogue does not know, THEN THE bake SHALL stop with an unknown-reason error. | `tests/test_engine_0_5.py::test_an_engine_reason_or_reading_the_catalogue_does_not_know_stops_the_bake` |
| EF-013 | WHERE the extensions were not run, THE verdicts SHALL say not evaluated with the reason in both languages, never nothing. | `tests/test_engine_0_5.py::test_a_verdict_the_engine_could_not_evaluate_is_named_never_silent` |
| EF-014 | EVERY predicted size of a case artifact, the benchmark and a models file SHALL be finite, positive and inside the observed range of x50 widened by one range on each side, in the bake and in the release gate. | `tests/test_units_gate.py::test_every_committed_case_artifact_is_in_the_observable` |
| EF-015 | THE bake SHALL stop, writing nothing, on a value outside the observable. | `tests/test_units_gate.py::test_the_bake_refuses_to_write_a_document_with_a_violation` |
| EF-016 | THE units gate SHALL find a bound of an interval outside the observable, unordered or not holding its point. | `tests/test_units_gate.py::test_an_interval_bound_in_millimetres_is_found` |
| EF-017 | THE k-shot curve SHALL list, for each k, the sites it skipped because they have fewer than k plus one resolvable blasts. | `tests/test_engine_0_5.py::test_the_k_shot_curve_lists_the_sites_it_skipped_because_they_have_too_few_blasts` |
| EF-018 | THE release SHALL list every difference of the committed numbers against the previous release, and a number of an arm of the previous release that moved SHALL fail the comparison. | `scripts/compare_committed_numbers.py` `tests/test_compare_committed_numbers.py::test_the_script_exits_one_on_a_move_and_zero_on_an_added_path` |
