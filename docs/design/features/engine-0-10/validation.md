# Validation: the product on blastfrag 0.10.0

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted in a throwaway copy of the committed tree (or of the pipeline's source) and the gate that must fail on it.

| requirement | adversarial check | gate |
|---|---|---|
| PS-001 | The pin changed back to 0.8.0 in a throwaway copy: the gate fails naming 0.8.0. | `tests/adversarial/test_adv_engine_0_10.py::test_ps_001_an_engine_pin_that_is_not_0_10_0_is_found` |
| PS-002 | One number of an arm block moved by one part in a million: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_10.py::test_ps_002_a_number_of_the_sieved_report_that_drifted_from_the_engine_is_found` |
| PS-003 | A reason planted back as an English string, and a Spanish reason that lost a key of the English: each gate fails naming what was planted. | `tests/adversarial/test_adv_engine_0_10.py::test_ps_003_a_reason_that_is_a_plain_english_string_is_found` `tests/adversarial/test_adv_engine_0_10.py::test_ps_003_a_spanish_reason_that_lost_a_key_of_the_english_is_found` |
| PS-004 | One of the two published models planted as an arm of a protocol of the benchmark: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_10.py::test_ps_004_a_published_model_scored_as_an_arm_of_a_protocol_is_found` |
| PS-005 | The `published_sieved` property removed from the schema copy: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_10.py::test_ps_005_a_schema_without_the_published_sieved_object_is_found` |
| PS-006 | A corpus coverage planted as 3 predicted and an in-fit flag flipped: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_10.py::test_ps_006_a_corpus_coverage_or_an_in_fit_flag_that_drifted_is_found` |
