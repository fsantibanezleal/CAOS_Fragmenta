# Requirements: the product on blastfrag 0.12.0

Specified 2026-12-24 (issue #125), after the stage and the contract were written and before their tests and the bake was committed, from the engine's feature and its method page 21, the mine hypotheses, and from the declared test the engine ships as data; this is what the product bakes, ships and checks of them (ADR-0075). EARS.

| ID | Requirement | Gate |
|---|---|---|
| MH-001 | THE product SHALL pin `blastfrag==0.12.0` in `requirements-precompute.txt` and `notebooks/requirements.txt`, and every baked artifact SHALL carry the engine stamp 0.12.000. | `tests/test_engine_0_5.py::test_the_engine_is_pinned_to_0_12_0_in_the_precompute_and_notebook_requirements` `tests/test_engine_0_12.py::test_every_artifact_carries_the_engine_stamp_0_12_000` |
| MH-002 | THE benchmark SHALL carry the object `mine_hypotheses` (schema `fragmenta.mine-hypotheses/v1`) whose `prior` and `test` equal the engine's `load_mine_prior()` and `load_mine_hypotheses_test()` in every key, text and number. | `tests/test_engine_0_12.py::test_the_prior_and_the_test_are_the_engines_documents` |
| MH-003 | EVERY fixture of the object SHALL be the engine's answer to its inputs (size, interval, distribution function and beliefs, to 1e-9), and the fixtures SHALL reach no measured blast, one, several and eight, both classes of size, a country the prior has not seen and a mine of no family. | `tests/test_engine_0_12.py::test_every_fixture_is_the_engines_answer_and_every_branch_has_one` |
| MH-004 | EVERY real site with a case SHALL have its two facts in the object, each one a family or a country of the prior, or null where the source names none. | `tests/test_engine_0_12.py::test_every_real_site_has_its_facts_and_the_prior_knows_them` |
| MH-005 | NO score or prediction of any other field SHALL move beyond a relative 1e-10. | `tests/test_engine_0_11.py::test_no_score_of_any_protocol_and_no_model_point_moved_from_release_0_14_000` |
| MH-006 | THE benchmark contract SHALL be 2.8.0 with `mine_hypotheses` an optional top-level object whose every field is typed and described, and the generated TypeScript types SHALL carry it. | `tests/test_engine_0_12.py::test_the_benchmark_contract_is_2_8_0_with_mine_hypotheses_typed_optional_and_in_the_generated_types` `tests/contracts/test_documents.py::test_benchmark_validates` |
