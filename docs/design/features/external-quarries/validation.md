# Validation: the product's own methods at five quarries whose fines were counted

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted or refuted and the gate that must fail on it. The fit on screen (EQ-011) is measured by the browser gate and the shell gate, which need node, the built site and a Playwright browser.

| requirement | adversarial check | gate |
|---|---|---|
| EQ-001 | A sign, a coverage and a calibration row planted in a throwaway artifact: the summary moves with each, and an absent report or arm gives no summary. | `frontend/test/external.test.ts::adversarial: a planted sign, coverage or calibration moves the summary, and an absent report gives none` |
| EQ-002 | A quarry removed from a throwaway artifact: the counts of the paragraph and the columns of the tables follow it. | `frontend/test/benchmark.test.ts::adversarial: a planted quarry count moves the counts of the external section` |
| EQ-003 | An arm's answers removed and another's reduced in a throwaway artifact: the cell abstains, the count is written and the silent arm moves to the sentence under the table. | `frontend/test/benchmark.test.ts::adversarial: a planted abstention and a planted part answer are written as such` |
| EQ-004 | Every mean log error of the arm negated in a throwaway artifact: the sentence turns to too fine and drops the coarse count. | `frontend/test/benchmark.test.ts::adversarial: planted signs turn the reading of the external scores around` |
| EQ-005 | A mean log error and a coverage of one quarry planted: its two cells move and the others do not. | `frontend/test/benchmark.test.ts::adversarial: a planted coverage and factor move their cells in the anchor table` |
| EQ-006 | A calibration planted in which the mean is farther and every quarry's share is high: each sentence takes its other branch. | `frontend/test/benchmark.test.ts::adversarial: a planted calibration takes the other branch of every sentence` |
| EQ-007 | The withheld errors made equal or smaller than the printed ones in a throwaway artifact: the counts follow, and without the report the paragraph claims nothing about the quarries. | `frontend/test/benchmark.test.ts::adversarial: planted errors move the counts of the imputation and no report leaves no claim` |
| EQ-008 | Without the report, both pages keep a true sentence and no number or claim about the quarries. | `frontend/test/benchmark.test.ts::adversarial: without external_methods every surface says so or leaves its sentence out` |
| EQ-009 | A coverage, a count of coarse quarries, a factor and a calibration planted: each clause of the sentence changes, and an absent report leaves no sentence while the link stays. | `frontend/test/external.test.ts::adversarial: planted coverage, direction and calibration change each clause of the sentence` |
| EQ-010 | The object removed from a throwaway artifact: the note appears and no table or number is drawn. | `frontend/test/benchmark.test.ts::adversarial: without external_methods every surface says so or leaves its sentence out` |
| EQ-011 | The score table's declared counts compared with its rows (local-only: the fit needs a browser; the counts are checked in every checkout). | `frontend/test/benchmark.test.ts::adversarial: the score table declares as many arms as it has rows` |
| EQ-012 | A tier word and a typed score looked for in the new sources and renderings. | `frontend/test/benchmark.test.ts::adversarial: no score of the report is typed and no tier word reaches the new surfaces` |
