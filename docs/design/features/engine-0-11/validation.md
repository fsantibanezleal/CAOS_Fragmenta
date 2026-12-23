# Validation: the product on blastfrag 0.11.0

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted in a throwaway copy of the committed tree and the gate that must fail on it.

| requirement | adversarial check | gate |
|---|---|---|
| XR-001 | The pin changed back to 0.10.0 in a throwaway copy: the gate fails naming 0.10.0. | `tests/adversarial/test_adv_engine_0_11.py::test_xr_001_an_engine_pin_that_is_not_0_11_0_is_found` |
| XR-002 | One predicted size moved by one part in a million: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_11.py::test_xr_002_a_number_that_drifted_from_the_engine_is_found` |
| XR-003 | A reason planted as a plain English string, and a Spanish reason that lost the site name: each gate fails naming what was planted. | `tests/adversarial/test_adv_engine_0_11.py::test_xr_003_a_reason_that_is_a_plain_english_string_is_found` `tests/adversarial/test_adv_engine_0_11.py::test_xr_003_a_spanish_reason_that_lost_the_site_is_found` |
| XR-004 | One leave-one-site-out score moved by one part in a thousand: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_11.py::test_xr_004_a_moved_score_is_found` |
| XR-005 | The `external_methods` property removed from the schema copy: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_11.py::test_xr_005_a_schema_without_external_methods_is_found` |
| XR-006 | The two cases swapped in a throwaway copy: the gate fails naming them. | `tests/adversarial/test_adv_engine_0_11.py::test_xr_006_swapped_cases_are_found` |
| XR-007 | One null score of `external_methods` moved: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_11.py::test_xr_007_a_null_that_differs_from_published_sieved_is_found` |
