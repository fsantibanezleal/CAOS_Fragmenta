# Design: legible drawings

## Two kinds of drawing

A chart of data is one-dimensional along its width: it is redrawn at the measured width (`useDrawnWidth` in `frontend/src/viz/drawing.tsx`, as `RankingChart` already did with the shell's stage size), so its text keeps its size. Before a width is known it draws at a declared default (900) and draws once more when the box reports one; the box takes its width from the page (`min-width: 0`), never from the drawing, so there is no loop. A drawing of boxes and arrows is two-dimensional, so it is not re-stacked: it keeps its design width (900 units, 944 px minimum, 10.5 units are then 11 px) and scrolls in `ScrollFigure`. ADR-0071 rule 3 allows a wide drawing to scroll in its own box; a layout container may not.

## Names

`ArmMeta.short` is declared beside `label`. `armLabelLines` (`frontend/src/lib/armNames.ts`) chooses full on one line, full on two balanced lines, or short; it never shortens with an ellipsis. `splitLines` is the same balanced split for any other row label. `nameArms` replaces ids at print time only: the artifact's statements stay word for word the engine's.

## Readout

`FittedReadout` stacks every content in one grid cell and hides all but the active one with `visibility: hidden`, so the browser computes the tallest content for any language, width and font. The workbench readout keeps its fixed line above 900 px.

## Missing data

A chart with no rows, an artifact not loaded and an arm with no value keep what they showed (unavailable note, abstention). An id with no declared label prints the id at run time and fails the test.
