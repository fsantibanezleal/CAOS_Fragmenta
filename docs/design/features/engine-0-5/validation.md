# Validation: the product on blastfrag 0.5.0

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted in a throwaway copy of the committed tree (or, where the check says source plant, of the pipeline's source), which gate finds it, and the adversarial test that plants it (ADR-0075, the template's design guard check 4). The test runs the requirement's own gate on the planted copy and asserts that it fails with a message naming the plant; the same gates pass on the clean copy (`test_every_engine_0_5_gate_passes_on_the_clean_copy`). The plants never write into the real tree and never bake (ADR-0074).

| requirement | adversarial check | gate |
|---|---|---|
| E5-001 | A pin moved back to 0.4.0 in `requirements-precompute.txt`, and a benchmark stamped with the old engine: the pin test fails naming the file. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_001_an_engine_pin_that_moved_back_is_found` |
| E5-002 | The Gaussian process removed from the deduplicated protocol: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_002_a_protocol_without_one_of_the_four_arms_is_found` |
| E5-003 | One blast removed from the intervals of quantile boosting: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_003_an_interval_arm_with_a_blast_missing_its_interval_is_found` |
| E5-004 | The interval of the residual learner in one blast moved above its point: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_004_an_interval_that_does_not_hold_its_point_is_found` |
| E5-005 | The quantile-boosting document removed from the models file of Murgul: the gate fails naming the scope. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_005_a_models_file_without_one_of_the_four_arms_is_found` |
| E5-006 | The digest of the pooled criterion replaced by zeros: the gate fails naming the digest. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_006_a_proposed_verdict_with_another_criterion_digest_is_found` |
| E5-007 | The Spanish statement of the residual verdict emptied: the gate fails naming the statement. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_007_a_proposed_verdict_sentence_without_its_spanish_is_found` |
| E5-008 | The k-shot curve deleted from the pooled extension: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_008_an_extension_block_that_lost_the_k_shot_curve_is_found` |
| E5-009 | The median of Murgul moved below its interval: the gate fails naming the site. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_009_a_site_factor_whose_median_left_its_interval_is_found` |
| E5-010 | The Spanish reason of the pooled arm emptied in the Miami case: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_010_an_abstention_that_lost_its_spanish_reason_is_found` |
| E5-011 | (source plant) one word of the English template changed in `verdict_texts.py`: the gate fails showing both texts. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_011_an_english_sentence_that_drifted_from_the_engines_text_is_found` |
| E5-012 | (source plant) the membership test of the readings disabled: the gate fails because no error was raised. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_012_a_reading_the_catalogue_does_not_know_that_no_longer_stops_the_bake_is_found` |
| E5-013 | (source plant) the Spanish reason emptied: the gate fails naming the reason. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_013_a_not_evaluated_verdict_without_its_spanish_reason_is_found` |
| E5-014 | A prediction of Soma multiplied by 1000: the gate fails naming the case and the arm. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_014_a_millimetre_prediction_in_a_shipped_case_is_found` |
| E5-015 | (source plant) the stop of `assert_clean` removed: the gate fails because nothing was raised. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_015_a_units_gate_that_no_longer_stops_the_bake_is_found` |
| E5-016 | (source plant) the interval check made to return nothing: the gate fails on the planted bounds. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_016_an_interval_check_that_stopped_looking_is_found` |
| E5-017 | A skipped site removed from the list of the largest k: the gate fails naming the list. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_017_a_skipped_site_the_k_shot_curve_no_longer_lists_is_found` |
| E5-018 | The RMSE of the random forest in a copy of the committed benchmark moved by one millimetre between two commits: the comparison exits 1 naming the path. | `tests/adversarial/test_adv_engine_0_5.py::test_e5_018_a_moved_number_of_the_previous_release_is_found_by_the_comparison` |
