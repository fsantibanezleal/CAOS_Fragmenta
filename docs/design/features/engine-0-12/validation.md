# Validation: the product on blastfrag 0.12.0

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted in a throwaway copy of the committed tree and the gate that must fail on it.

| requirement | adversarial check | gate |
|---|---|---|
| MH-001 | The pin changed back to 0.11.0 in a throwaway copy: the gate fails naming the file. | `tests/adversarial/test_adv_engine_0_12.py::test_mh_001_an_engine_pin_that_is_not_0_12_0_is_found` |
| MH-002 | A refuted question of the test turned into a supported one, and one weight of the prior moved by one part in a million: the gate fails naming each. | `tests/adversarial/test_adv_engine_0_12.py::test_mh_002_an_outcome_that_is_not_the_engines_is_found` `tests/adversarial/test_adv_engine_0_12.py::test_mh_002_a_weight_that_drifted_from_the_engine_is_found` |
| MH-003 | An answer moved by one part in a million, and the fixture of the unseen country removed: the gate fails naming each. | `tests/adversarial/test_adv_engine_0_12.py::test_mh_003_an_answer_that_drifted_from_the_engine_is_found` `tests/adversarial/test_adv_engine_0_12.py::test_mh_003_a_branch_without_a_fixture_is_found` |
| MH-004 | The facts of one site removed: the gate fails naming the site. | `tests/adversarial/test_adv_engine_0_12.py::test_mh_004_a_site_without_its_facts_is_found` |
| MH-005 | One leave-one-site-out score moved by one part in a thousand: the gate fails naming the arm. | `tests/adversarial/test_adv_engine_0_12.py::test_mh_005_a_moved_score_is_found` |
| MH-006 | The `mine_hypotheses` property removed from the schema copy: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_12.py::test_mh_006_a_schema_without_mine_hypotheses_is_found` |
