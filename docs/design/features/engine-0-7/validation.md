# Validation: the product on blastfrag 0.7.0

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted in a throwaway copy of the committed tree (or of the pipeline's source) and the gate that must fail on it.

| requirement | adversarial check | gate |
|---|---|---|
| SF-001 | The scale-free arm removed from the deduplicated protocol of the benchmark: the gate fails naming the protocol. | `tests/adversarial/test_adv_engine_0_7.py::test_sf_001_a_protocol_without_the_scale_free_arm_is_found` |
| SF-002 | The criterion digest of the scale-free verdict replaced by zeros: the gate fails naming the digest. | `tests/adversarial/test_adv_engine_0_7.py::test_sf_002_a_scale_free_verdict_with_another_criterion_digest_is_found` |
| SF-003 | (source plant) one phrase of the English template changed in `verdict_texts.py`: the gate fails showing both texts. | `tests/adversarial/test_adv_engine_0_7.py::test_sf_003_an_english_scale_free_sentence_that_drifted_from_the_engines_text_is_found` |
| SF-004 | (source plant) the comparator written into the template instead of read from the verdict: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_7.py::test_sf_004_a_comparator_fixed_in_the_text_instead_of_read_from_the_verdict_is_found` |
| SF-005 | The scale-free arm made to abstain in the Miami case: the gate fails because it abstained at Miami. | `tests/adversarial/test_adv_engine_0_7.py::test_sf_005_a_scale_free_arm_that_abstains_at_miami_is_found` |
| SF-006 | A fixture value of the arm in the Murgul models file moved by one part in a million: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_7.py::test_sf_006_a_fixture_that_drifted_from_the_reader_is_found` |
| SF-007 | (source plant) the withholding of the measured size removed in `models.py`: the gate fails because a measured size reached the arm. | `tests/adversarial/test_adv_engine_0_7.py::test_sf_007_a_measured_size_that_reaches_the_scale_free_arm_is_found` |
| SF-008 | A planted site mean moves the answer, and a design changed in place moves the site mean: the browser gates see the four site means. | `frontend/test/learned.test.ts::adversarial: a planted site mean moves the scale-free answer, and the interval brackets the point` `frontend/test/surface.test.ts::adversarial: a changed design moves the scale-free site mean with the changed blast in place, and a planted site mean moves the answer` |
| SF-009 | The comparator of the verdict replaced by an arm the comparison does not carry: the gate fails because the verdict names a comparator the comparison does not. | `tests/adversarial/test_adv_engine_0_7.py::test_sf_009_a_verdict_naming_a_comparator_the_comparison_does_not_is_found` |
| SF-010 | A value of the Granite-NE case planted in a throwaway benchmark: the confirmation of the page moves with it, so the gate sees that it is read from the artifact. | `frontend/test/benchmark.test.ts::adversarial: the sealed confirmation on Granite-NE is re-derived from the baked case, fails as declared, and a planted prediction flips it` |
