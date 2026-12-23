# Requirements: the product on blastfrag 0.11.0

Specified 2026-12-23 from a written brief (CAOS_MANAGE `plans/fragmenta/bl078-external-sites-spec.md` section 4, unit P1), before the code (ADR-0075). The engine's own feature, the report of every benchmark arm on the five external sites whose fines were counted, is designed in its SDD and its method page 20; this is what the product bakes, ships and checks of it. EARS.

| ID | Requirement | Gate |
|---|---|---|
| XR-001 | THE product SHALL pin `blastfrag==0.11.0` in `requirements-precompute.txt` and `notebooks/requirements.txt`, and every baked artifact SHALL carry the engine stamp 0.11.000. | `tests/test_engine_0_5.py::test_the_engine_is_pinned_to_0_11_0_in_the_precompute_and_notebook_requirements` `tests/test_engine_0_11.py::test_every_artifact_carries_the_engine_stamp_0_11_000` |
| XR-002 | THE benchmark SHALL carry the object `external_methods`, equal to the engine's `external_report()` (schema `blastfrag.external/v1`) in every key, text and number (relative 1e-9), apart from the reasons. | `tests/test_engine_0_11.py::test_external_methods_is_the_engines_report_number_by_number` |
| XR-003 | EVERY reason of `external_methods` SHALL be a bilingual text whose Spanish keeps every number and site name of the English, and a reason with no catalogue entry SHALL stop the bake. | `tests/test_engine_0_11.py::test_every_reason_of_external_methods_is_bilingual_and_the_spanish_keeps_every_number_and_name` `tests/test_engine_0_11.py::test_every_reason_the_engine_returns_maps_to_both_languages_and_an_unknown_one_stops_the_bake` |
| XR-004 | NO score or prediction of any other field SHALL move from release 0.14.000 beyond a relative 1e-10. | `tests/test_engine_0_11.py::test_no_score_of_any_protocol_and_no_model_point_moved_from_release_0_14_000` |
| XR-005 | THE benchmark contract SHALL be 2.7.0 with `external_methods` an optional top-level object whose every field is typed and described, and the generated TypeScript types SHALL carry it. | `tests/test_engine_0_11.py::test_the_benchmark_contract_is_2_7_0_with_external_methods_typed_optional_and_in_the_generated_types` `tests/contracts/test_documents.py::test_benchmark_validates` |
| XR-006 | THE object SHALL carry the two cases `printed` and `withheld`, in that order. | `tests/test_engine_0_11.py::test_the_two_cases_are_present_and_in_order` |
| XR-007 | THE `sites`, `excluded` and `null` of `external_methods` SHALL equal those of `published_sieved`. | `tests/test_engine_0_11.py::test_the_sites_the_excluded_site_and_the_null_equal_those_of_published_sieved` |
