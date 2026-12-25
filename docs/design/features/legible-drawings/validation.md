# Validation: legible drawings

Each requirement of [`requirements.md`](requirements.md) has one row: what is planted or refuted and the gate that must fail on it. The fit at every viewport is measured by the browser gate, which needs node, the built site and a Playwright browser.

| requirement | adversarial check | gate |
|---|---|---|
| LD-001 | The app before this change draws labels at 4 px on a phone: the gate lists each text under 11 px with its size. | `frontend/test/drawing.test.ts::adversarial: no drawing declares a text under 11 px of drawn size` `frontend/scripts/browser-gate.mjs` |
| LD-002 | Ticks closer than their labels planted in the thinning function; a 340 px box planted in the layout. | `frontend/test/drawing.test.ts::adversarial: axis ticks thin out so that no two tick labels touch` |
| LD-003 | A drawing rendered without its box loses the region name. The gate reports any page that scrolls sideways. | `frontend/test/drawing.test.ts::adversarial: an explanatory drawing sits in a focusable region named after it` |
| LD-004 | A chip of the narrow rule moved over another or past the frame is found. | `frontend/test/drawing.test.ts::adversarial: the narrow rule of each executive scene keeps every chip inside the frame and apart` |
| LD-005 | A width too small for the full name: the short one is returned whole, with no ellipsis. | `frontend/test/arm-names.test.ts::adversarial: a label is the full one, then two lines, then the short one, never an ellipsis` |
| LD-006 | The closed select of a long name is compared with its option text. | `frontend/test/drawing.test.ts::adversarial: the closed model select shows the whole option text of the longest name` `frontend/scripts/browser-gate.mjs` |
| LD-007 | A planted id with no label, a number beside an id, the words null, oracle and stacking, and a file name that starts with an id. | `frontend/test/arm-names.test.ts::adversarial: nameArms keeps numbers, ordinary words and file names` |
| LD-008 | A readout of fixed height (the app before this change) hides values: the gate reads the box of every value. | `frontend/test/drawing.test.ts::adversarial: the fitted readout holds a hidden copy of every content` `frontend/scripts/browser-gate.mjs` |
| LD-009 | The pointer on each value line; on the app before this change the readout keeps the last bar. | `frontend/test/drawing.test.ts::adversarial: every value line of the histogram has a hit area and its own readout` `frontend/scripts/browser-gate.mjs` |
| LD-010 | A score that is not available planted 120 px wider: the case the App opens has none, so only the walk of every case finds it. On 0.15.000 the table passed its card in 20 of the 24 pairs of case and language that draw it. | `tests/adversarial/test_adv_web.py::test_ld010_a_ranking_wider_than_its_card_on_a_phone_in_a_case_the_app_does_not_open_is_found` `frontend/scripts/browser-gate.mjs` `frontend/test/drawing.test.ts::adversarial: on a phone the ranking of a case with scores that are not available gives way` |
