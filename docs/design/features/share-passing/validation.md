# Validation: the next blast of a mine that measures only the percent under one size

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted or refuted and the gate that must fail on it. The fit on screen (SH-011) is measured by the browser gate, which needs node, the built site and a Playwright browser.

| requirement | adversarial check | gate |
|---|---|---|
| SH-001 | The pin changed back to 0.12.0 in a throwaway copy: the gate fails naming the file. | `tests/adversarial/test_adv_engine_0_13.py::test_sh_001_an_engine_pin_that_is_not_0_13_0_is_found` |
| SH-002 | The refuted question of the test turned into a supported one, and the spread of the line moved by one part in a million: the gate fails naming each. | `tests/adversarial/test_adv_engine_0_13.py::test_sh_002_an_outcome_that_is_not_the_engines_is_found` `tests/adversarial/test_adv_engine_0_13.py::test_sh_002_a_spread_that_drifted_from_the_engine_is_found` |
| SH-003 | An answer moved by one part in a million, and the fixture of the pile without blocks removed: the gate fails naming each. | `tests/adversarial/test_adv_engine_0_13.py::test_sh_003_an_answer_that_drifted_from_the_engine_is_found` `tests/adversarial/test_adv_engine_0_13.py::test_sh_003_a_branch_without_a_fixture_is_found` |
| SH-004 | One weight of the prior in `mine_hypotheses` moved by one part in a million: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_13.py::test_sh_004_a_moved_mine_hypotheses_object_is_found` |
| SH-005 | The `share_passing` property removed from the schema copy: the gate fails naming it. | `tests/adversarial/test_adv_engine_0_13.py::test_sh_005_a_schema_without_share_passing_is_found` |
| SH-006 | A line whose spread is moved by one part in a thousand, and one without the added variance: the port leaves the fixtures. | `frontend/test/sharePassing.test.ts::adversarial: a planted line moves the port away from the fixtures` |
| SH-007 | A percent of 101, a negative one, a word and no size typed: the blast is not used, or nothing is answered, and each is named; 0 and 100 are taken. | `frontend/test/sharePassing.test.ts::adversarial: a percent over 100, a negative one, a word or a missing size is refused and named` |
| SH-008 | The choice moved to the percent and back on a mine the reader typed: every cell is as it was. | `frontend/test/sharePassing.test.ts::adversarial: the choice moved there and back leaves every cell as it was` |
| SH-009 | Three percents that differ in place of three that agree: the interval widens. | `frontend/test/sharePassing.test.ts::adversarial: percents that differ widen the interval` |
| SH-010 | Each outcome of the test turned in a throwaway report: the sentence turns with it, in both languages. | `frontend/test/sharePassing.test.ts::adversarial: a planted outcome turns the sentence of the share test in both languages` |
| SH-011 | Nine rows pasted leave eight, the longest rail there can be; the browser gate opens this mode with eight blasts at every viewport. | `frontend/test/sharePassing.test.ts::adversarial: nine pasted rows of percents give eight blasts` `frontend/scripts/browser-gate.mjs` |
| SH-012 | A planted spread and a planted answer in a throwaway benchmark: the part states them; with the report removed it claims nothing. | `frontend/test/methodology.test.ts::adversarial: a planted line turns the share part, and without the report it claims nothing` |
| SH-013 | Both outcomes turned and the object removed in a throwaway artifact: the section follows, or says it has none. | `frontend/test/benchmark.test.ts::adversarial: a planted outcome turns every sentence of the share section, and without the report it claims nothing` |
| SH-014 | A tier word and a typed figure looked for in the new sources and renderings. | `frontend/test/benchmark.test.ts::adversarial: a planted outcome turns every sentence of the share section, and without the report it claims nothing` |
