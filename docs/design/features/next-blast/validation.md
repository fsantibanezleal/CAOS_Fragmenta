# Validation: the next blast of a mine

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted or refuted and the gate that must fail on it. The fit on screen (NX-008) is measured by the browser gate, which needs node, the built site and a Playwright browser.

| requirement | adversarial check | gate |
|---|---|---|
| NX-001 | A prior whose scatter table is moved by one part in a thousand: the port leaves the fixtures. | `frontend/test/mineHypotheses.test.ts::adversarial: a planted prior moves the port away from the fixtures` |
| NX-002 | A negative number, a word and an empty cell typed into a blast: it is not used, and each is named. | `frontend/test/mineHypotheses.test.ts::adversarial: a negative number, a word or an empty cell is refused and named` |
| NX-003 | Nine rows pasted, with commas for points and semicolons between cells: eight are taken and read. | `frontend/test/mineHypotheses.test.ts::adversarial: nine rows with decimal commas and semicolons give eight blasts` |
| NX-004 | Three sizes that differ in place of three that agree: the interval widens and the gap between like blasts grows. | `frontend/test/mineHypotheses.test.ts::adversarial: sizes that differ widen the interval and the gap between like blasts` |
| NX-005 | Each outcome of the test turned in a throwaway report: the sentence turns with it, in both languages. | `frontend/test/mineHypotheses.test.ts::adversarial: a planted outcome turns the sentence in both languages` |
| NX-006 | A case with no pattern, and a site the report does not know: neither loads. | `frontend/test/mineHypotheses.test.ts::adversarial: a case without a pattern or a known site does not load` |
| NX-007 | One cell of an example edited: the numbers are still called invented. | `frontend/test/mineHypotheses.test.ts::an example stays invented until its rows are replaced` |
| NX-008 | The rail opened at 1280 by 800 on the longest state, eight blasts (local-only: the fit needs a browser). | `frontend/scripts/browser-gate.mjs` |
| NX-009 | The part looked for in both languages with its equations and sources. | `frontend/test/methodology.test.ts::the mine hypotheses part states the covariance, the weights and the mixture, in both languages` |
| NX-010 | A question's outcome turned and the object removed in a throwaway artifact: the section follows, or says it has none. | `frontend/test/benchmark.test.ts::adversarial: a planted outcome turns every sentence of the mine section, and without the report it claims nothing` |
| NX-011 | A tier word and a typed figure looked for in the new sources and renderings. | `frontend/test/benchmark.test.ts::adversarial: a planted outcome turns every sentence of the mine section, and without the report it claims nothing` |
