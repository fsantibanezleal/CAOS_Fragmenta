# Changelog

All notable changes to this project. Format follows Keep a Changelog; newest on top.

## [0.18.000] - 2026-12-25

### Added

- The whole size curve of the next blast, for a mine that photographs its piles (#131). In "The next blast" the reader says that each blast reports a size curve, gives the two percents their software prints and three sizes per blast, and gets the size every percent from 10 to 90 of the next pile will pass, with its 90 percent interval, the chance of meeting a size, and the same answer with nothing measured. The chart draws the predicted curve over the measured ones. A length of the pattern that nobody typed is filled from the usual proportions of other mines and named. The answer is computed in the browser by a port held to the engine by six fixtures.
- The benchmark carries what that needs (`size_curve`, contract 2.10.0): the two spreads, the usual proportions, the declared test of 2026-12-25 with its three claims, and the fixtures. On 19 mines the method had not seen, the size at every percent with its uncertainty is supported with mines resampled and not with papers resampled; at 80 and 90 percent of the pile it is supported under both; the size alone in part. The test was scored twice, because its first run had read six mean sizes otherwise than its declaration says, and one outcome changed. A practice that the declaration named for its size alone is level with the method once it is given an uncertainty, and its sizes came closer at four quarries that sieved their fines. Every page says so.
- The method on the Introduction, in the Methodology and on the Benchmark, method page 25 with its figures rendered from the benchmark, and notebook 07-07 in both languages.
- Manuscripts: the whole size curve in the technical report and in the proposed-methods manuscript, with the declared test in tables generated from the benchmark. Nothing is published on Zenodo by this release.
- The browser gate walks the new mode: both examples, eight blasts, a missing length and an empty table, in both languages, themes and font sets.

### Changed

- The engine is `blastfrag` 0.14.0 (stamp 0.14.000). No score or prediction of an earlier field moved. The notebooks were run again on it.

### Fixed

- Notebook 06-03 printed its section on the size of an edit, and the one on your own data, twice. It appears once, and says that the fresh export of the network equals the committed one only on the system that wrote it.
- Notebooks 05-04 and 07-03 said that a reproduction differs by exactly zero. On another system it differs by a rounding of the last digit, and they say so.

## [0.17.000] - 2026-12-25

### Added

- The next blast of a mine that measures only the percent of its pile under one size, its crusher's opening or what its loader takes (#130). In "The next blast" the reader says what each blast reports; with a percent, the view asks for that size once and answers with the percent the next blast will give, its 90 percent interval, the chance of at least the percent the reader needs, the mean of the measured percents and the mean size it implies, beside the same answer with nothing measured. The chart draws the chance of at least each percent. The answer is computed in the browser by a port held to the engine by six fixtures.
- The benchmark carries what that needs (`share_passing`, contract 2.9.0): the line between a percent and a size, the declared test of 2026-12-25 with its two outcomes and what was measured after it, and the fixtures. On 20 mines the method had not seen, 18 of them in Indonesia, the predicted percent is supported (10.7 points of error, 1.6 below the mean of the measured percents and 0.7 below a rock factor solved from them). The interval of that day is refuted: it held 73.5 percent of the blasts. The one that answers is wider and has no declared test, and every page says so.
- The method on the Introduction, in the Methodology and on the Benchmark, method page 24 with its figures rendered from the benchmark, and notebook 07-06 in both languages.
- Manuscripts: the percent under one size in the technical report and in the proposed-methods manuscript, with the declared test in tables generated from the benchmark. Nothing is published on Zenodo by this release.
- The browser gate walks the new mode: both examples, eight blasts, a missing size and an empty table, in both languages, themes and font sets.

### Changed

- The engine is `blastfrag` 0.13.0 (stamp 0.13.000). No score or prediction of an earlier field moved. The notebooks were run again on it.
- Blasts that are left out for the same reason are named in one sentence.

### Fixed

- What a reader types of their mine, or of a sieve-fitted model, is part of the workbench's selection. Until 0.16.000 it was not, so a card left from an earlier mine could not be told from a current one; the shell's gate found it on the new choice of what each blast reports.

## [0.16.000] - 2026-12-24

### Added

- The next blast of a mine, with an uncertainty that comes from other mines and from its own measured blasts (#125). In the Design group a reader gives the mine, up to eight measured blasts and the plan, and reads the mean size, its 90 percent interval, the chance of staying under a target and what the measured blasts said about the mine. The answer is computed in the browser by a port of the engine's mine hypotheses, held to it by eight fixtures.
- The benchmark carries what that needs (`mine_hypotheses`, contract 2.8.0): what 139 other mines and quarries taught the method, without their rows, the declared test of 2026-12-24 with its four outcomes, and the fixtures.
- Method page 23, with the test rendered from the benchmark and an ablation: most of the gain over the usual practices comes from the other mines, and the reweighing by the measured blasts adds a small gain only after five or more of them. Notebook 07-05, in both languages, takes the method apart and shows where three blasts that agree by luck mislead it.
- Manuscripts: the mine hypotheses in the technical report (section 6r) and in the proposed-methods manuscript (section 5f), with the declared test in tables generated from the benchmark, the ablation and the limits; the introductions, abstracts and conclusions name the method. Nothing is published on Zenodo by this release.
- The browser gate walks the next blast: the opening example, blasts that differ, a corpus case, eight blasts and an empty table, in both languages, themes and font sets.

### Changed

- The engine is `blastfrag` 0.12.0 (stamp 0.12.000). No score or prediction of an earlier field moved. The notebooks were run again on it.
- The charts that rank the predictors, on the App and on Every arm, name their axis; the Rock card is titled "The rock factor", without the letter that also names a scheme; the column of refusals is headed by the word (#124).
- The note of a design that was not fired says why it is marked synthetic. The mark stays: the design is one the reader made, also on a mine with measured blasts (#124).
- The lists on the documentation pages are drawn at 14 px or more (#124).

### Fixed

- The Spanish verdict of the residual learner says its finding once and names its sets of blasts; the short description of the shrunk anchors says what the weight shrinks, the prediction of the whole site toward the mean of the others (#124).
- On a phone the ranking of the predictors stays inside its card in every case. In 20 of the 24 pairs of case and language it was up to 46 px too wide with the runner's fonts; the browser gate now walks every case at that width.
- The test of the portable models holds on any platform: a power law agrees with its portable form to 1e-12, not to the last bit, because exp and log differ in it between Windows and Linux.

## [0.15.000] - 2026-12-23

### Added

- The product now states how its own methods did at five quarries whose fines were counted: the benchmark carries the engine's report of every benchmark predictor on their 32 blasts (`external_methods`, contract 2.7.0), with the hole diameter printed and withheld and after one to three of a site's blasts are measured, every abstention reason in English and Spanish.
- The Benchmark page shows, under "Every arm", every predictor at those five quarries: the scores with the hole diameter printed, the anchor with the diameter known and unknown, and the anchor after one to three measured blasts beside the plain mean of the measured sizes. The imputed-diameter and calibration verdicts, the section of the two published models and the Introduction state the same limits, and the view of every arm on the Design group says how the anchor did at quarries outside the corpus, with a link (#111).
- Documents: method page 22 gives every benchmark predictor at the five quarries with the hole diameter printed and withheld and the anchor's calibration on one to three measured blasts; the limits of pages 17 to 20, the README, the SDD and page 21 say the same from the artifact, held by `tests/test_stated_facts.py`.
- Notebook 05-05, in both languages, reads the printed diameter on engine 0.11.0, shows the anchor with the diameter withheld and calibrates it on measured blasts of a quarry.
- Technical report: a subsection on the five quarries with two generated tables and a figure; its sentence that nothing outside the corpus tests the imputed diameter, and the matching passage of the second manuscript, now say what the quarries showed. Nothing is published.

### Changed

- The engine is `blastfrag` 0.11.0 (stamp 0.11.000), which reads the hole diameter a blast prints where the site registry has none. No score or prediction of an earlier field moved.
- The notebooks were run again on engine 0.11.0, and every stated engine version in the framework pages, the guide and the notebooks follows the pin. In notebook 05-05 the imputed anchor now uses the hole diameter the external quarries print.
- Spanish: a blast is "voladura" and a hole is "barreno" everywhere, in the app, the texts of the bake, the drawings and the 26 notebooks. They said "tiro", which is also one charged hole, and in places "tronadura". The Spanish guard refuses both words in every file a reader can reach (#114).
- The deploy runs the browser gate in three parts at the same time.
- A test applies every planted defect of the browser tests to a copy of the sources in under a second, so a redrawn page that leaves one without its text shows at once.

### Fixed

- Every chart label is drawn at 11 px or more at 390, 768, 1024 and 1280 px: the charts of data are laid out at the measured width of their box (on a narrow box the row label sits above its marks), the explanatory drawings keep their design width and scroll inside their own focusable box, and the executive scenes have a phone rule.
- A model name is never cut: each of the 25 arms has a short label, used with the full one as its title where the full one does not fit, and the closed selects of the App, Robustness and By site show the whole name on as many lines as they need.
- No internal arm id is printed: the statements and comparators of the benchmark name the method, in both languages.
- The readouts of the documentation charts show every value without moving the page, and the value lines of the draws histogram can be pointed at.
- The browser gate fails on a chart text under 11 px, a printed arm id, a readout that hides a value and a value line with no readout, and walks every documentation route at four widths in both languages (specification: feature `legible-drawings`, LD-001 to LD-009).

## [0.14.000] - 2026-12-23

The engine `blastfrag` 0.10.0 and its report of the two published models fitted on sieved blasts (the fan size-energy model of Sanchidrian and Ouchterlony 2023 in three variants, and xP-frag of 2017), scored on five external sites whose fines were counted. The benchmark carries the engine's document with every abstention reason in both languages; no score or point prediction of any other arm moved (relative 1e-10), and the bake differs from 0.13.001 only in its stamps, its digests and the new object.

### Published models for sieved blasts

- Pinned `blastfrag==0.10.0` in `requirements-precompute.txt` and `notebooks/requirements.txt`; every artifact is re-baked on it (engine stamp 0.10.000). The bake still scores `default_arms()`, which engines 0.9.0 and 0.10.0 leave unchanged: the two published models are not arms of the protocols.
- Benchmark: the optional top-level object `published_sieved` is `bf.sieved_report()` (schema `blastfrag.sieved/v1`): the five sites with their source and licence, the site left out and why, the four arm blocks (corpus coverage of 0 of 97 blasts with the keys the corpus lacks, per-site and per-blast scores, in-fit flags), the corpus-mean null on the same sites and the fixtures a browser port reproduces. The product computes no score of these models itself.
- Reasons: the catalogue gains the abstentions of the two models (the missing inputs of each, the joint orientation index outside Lilly's range, a curve that is not strictly increasing) and the reason a site is left out, in both languages, the input keys kept verbatim as code; a reason with no entry stops the bake.
- Contract benchmark 2.6.0 (minor, `published_sieved` optional, every 2.5 field keeps its place), its catalog and history rows, the contract fixture and the generated types.
- Specification: feature `engine-0-10` (requirements PS-001 to PS-006 with their gates, design, tasks, validation); the pin gate is now `test_the_engine_is_pinned_to_0_10_0_in_the_precompute_and_notebook_requirements`.
- App, Design group: a third sub-tab, Sieve-fitted models (ES Modelos de tamizado), offered for every case and every blast, runs the two published models in the browser on the reader's inputs: the fan size-energy model (par-12, par-13, par-14) and xP-frag. The rail holds one number field per input of the two models (13), the sub-tab opens with El Aljibe 2018 B1 loaded from the benchmark's fixtures (and a case change goes back to it), a button fills it again, one starts from empty and fills only burden, spacing, bench height and Young's modulus from the selected corpus blast, and Clear empties every field; the inputs are workbench state, kept across groups and sub-tabs. A sentence says while the preset is loaded that the inputs are El Aljibe's, not the open case's. A build with no report opens empty with an unavailable note. The view draws the passing curves of every model whose inputs are all given, the measured sieved x50 of El Aljibe 2018 B1 as a marked point while the preset is untouched, and a table with each model's x50 or the inputs it still lacks, named, and whether it was fitted on El Aljibe 2018 (read from `published_sieved`; the fan model yes, xP-frag no), followed by each answering model's size at 10 to 90 percent passing. A model with an input missing, not finite, not positive or out of range, or whose mean size leaves the engine's plausible range of 0.001 to 3 m, draws nothing and never imputes; the table says why.
- Port: `frontend/src/engine/sieved.ts` transcribes `fan_size`, `fan_curve`, `cooperation_function`, `alpha` and the parameter table of the engine's `fanmodel.py` and `xp_frag_size`, `xp_frag_curve`, `delay_function` and `xp_frag_parameters` of `xpfrag.py`, with the engine's input keys, optional energy factors, range checks and abstentions, the plausible-size guard of every arm included; `frontend/test/sieved.test.ts` holds it to the ten fixtures of the committed benchmark, every x50 and curve point to a relative 1e-9. No artifact, contract or number of the corpus benchmark changed.
- Specification: feature `published-sieved-models` (requirements PM-001 to PM-007 with their gates, design, tasks, validation), listed in the SDD; the browser gate walks the sub-tab, requires four curves and the measured point before any click, an edit that removes the point, a refusal for size, inputs that survive a change of group, From the selected blast and Clear drawing nothing, the preset button and a change of case drawing four again, and the view's fit with the rail, in both languages and both font sets.
- Benchmark, Published reproductions: a third section, Two published models fitted on sieved blasts: the corpus inputs each model lacks and on how many blasts (it answers none of them), the five sites with how their fragments were sized and their source, the mean absolute log error of x50 of the four variants and the corpus-mean null on the five sites (in fit marked, abstentions with the inputs the site's source lacks, in the reader's language), the reading of that table (the fan model was fitted on all five sites, so its errors are not transfer results; xP-frag was not fitted on El Aljibe) and predicted against measured x50, one panel per variant. Every number is read from `published_sieved`.
- Methodology: the topic Kuz-Ram mean size is now Kuz-Ram mean size and the sieve-fitted models, one method section with three headed parts; the two new ones give each model's equations with their numbers in the papers, its inputs, the corpus coverage read from the benchmark and where the reader meets it.
- Five sources cited with their DOIs (the two model papers and the three site papers); the browser gate requires the five-site table to declare 5 sites and 4 models. Requirements PM-101 to PM-107 of the feature `published-sieved-models`.

- Documents: method page `docs/methods/21_published-sieved-models.md`, the rows of the two models in the SDD's method ladder and their entry points in `product.json`, a level 3 notebook of their own, 05-05 (both languages), with why the two models refuse the corpus, the five sites, their failure at short delays, their use on a design of your own and their scores beside the Gaussian process and the imputed anchor on the same external blasts (notebook 05-02 points to it), the technical report's subsection with its score table and figure, and README lines.

### Base

- Template 0.15.018 and 0.15.019 adopted (`.template-version`), by `template_adopt.py`. `scripts/ci_local.py` runs every `run:` step of `.github/workflows/ci.yml` before a push (`scripts/hooks/pre-push` is opt-in). `check_version_coherence.py` admits an `## [Unreleased]` entry between releases and refuses it on main. The notebook bar refuses a placeholder (NB-094), the notebook check copy keeps the root `requirements*.txt` inputs (NB-095), and the content guard treats typed numerical buffers as binary. The SDD checker reuses its Python parse trees. `check_live.py`, `check_deploy_place.py` and the other base guards are taken verbatim.
- CI and deploy follow the 0.15.019 model: the `web` job is folded into `checks`, which builds on main with `VITE_BASE=/` (the own-domain `frontend/public/CNAME`), runs the product's browser gate on main only, and uploads that validated build; `deploy-pages.yml` is a reusable workflow (`deploy` and `live` jobs) called by the `deploy` job of `ci.yml` after `checks` and `guards`. The workflow keeps Python 3.13, the engine and numpy pin install before the artifact check, the product's guards and ruff 0.17.1; the `checks` timeout is 30 minutes on main (the browser gate) and 10 on develop.
- Contract types: `frontend/scripts/gen-contract-types.mjs` uses the template's bounded normalizer (`normalize-contract-document.mjs`) and its strict codegen adapter (`codegen-compatibility.mjs`, minimatch 11.0.10 by an npm override, `@redocly/openapi-core` 1.34.22), with the product's own parts kept: the renaming of a definition that files define differently, pairs-only array lengths and the TypeScript 5 hook (`openapi-typescript-ts5.mjs`). `contract.gen.ts` is byte-identical to 0.13.001's.
- The shared copier `frontend/scripts/copy-data.mjs` (with `declared.mjs`) replaces the product's own `frontend/copy-data.mjs`; the benchmark and the models files, which the index declares beyond its cases, are copied by the product hook `frontend/scripts/copy-data.product.mjs`, with the same declared files, the same models-missing stop and the same declared-partial tolerance. The `npm test` command runs the two codegen Node tests serially first.
- Shell `@fasl-work/caos-app-shell` 0.26.4 to 0.26.7 (pinned exactly, lock regenerated): the shell retains the requested keyboard record when observations share a plotted coordinate; npm publishing configuration corrected. No number, method or page text changed.

### Fixed

- Shrunk anchor, calibration by a mine's first blasts: the app, the method page, notebook 07-04 (both languages) and the manuscript source said that one blast moves the level a little and five move it most of the way. The fit says otherwise: the variance between sites is several times the variance of a blast around its site's mean, so the weight on the revealed error is already 0.78 with one blast and 0.95 with five (0.69 to 0.81 and 0.92 to 0.96 over the held-out fits). Each place now states the weight, the app and the manuscript from the benchmark, the notebook from the engine in its run (#102). No method and no measured number changed.
- README: the notebooks are twenty-six in seven topics; it said nineteen in six (#102).
- Controls page and technical report: the degenerate control is 22 arms refusing 6 designs (132 of 132 cells) and the extrapolation control 75 predictions; both places still said 13 arms, 78 cells and, on the page, 40 predictions. The report now reads its numbers from the case artifact and a test holds the page to the artifacts.
- Notebooks 01-03, 04-04, 05-01 and 05-02 (both languages): each says how many predictors of the earlier ladder it runs, but its list of the ones it leaves out was never extended with the four anchors, so the tables of 01-03 and 05-02 held four more predictors than their text (05-02 said seven predictors refuse 131 times of 679 over an output of nine and 143 of 873). The lists are complete, the notebooks are run again, and tests hold the lists to the arms of the benchmark, the engine version that every notebook cites to the pinned one (they said 0.5.0), and the count of predictors in the methods index to the benchmark (it said fourteen; there are twenty beside the two controls).
- Frameworks pages, guides and notebook indexes: the stated versions are the pinned ones again; the install commands asked for `blastfrag` 0.3.0 and the version table was several releases behind (#103).
- App, case tab: the licence line of every case and the note on the withheld site were in English on the Spanish page; both are now in the reader's language, with the citation and the licence identifier kept as they are (#108).
- `tests/test_stated_facts.py` holds these counts, versions and weights to the files they come from.

## [0.13.001] - 2026-12-21

The anchor predictive page states that the degrees of freedom decide the outcome of its criterion, and the verdict tables on Benchmark fit their column again (#85). No method, data source or measured number changed: the bake differs from 0.13.000 only in its version stamps.

### Fixed

- Benchmark: every verdict table cut its last column at the edge of the content column ("interval above zer"; on 0.13.000 two tables cut by 95 and 161 px at 1280 px, five by 13 to 361 px at 1080 px), because the tables compute `display: block` with `max-width: 100%` and their headers could not wrap, so the cells overflowed the table's own box and the scroller around it had nothing to scroll (#85). The headers of any table not declared wide now wrap. The browser gate measured each table's box against its parent, which always fits, and only on the App's tabs; it now measures the cells against the width their container shows, on the documentation sub-tabs too, and only a table declared wide inside a scroller may reach past the visible edge, as far as scrolling goes.

- App, context tab: on a phone in Spanish the case table reached 362 px of the 358 px its slot shows with the fonts of the deploy runner (it fitted with the fonts of the development machine), so the 0.13.001 Pages deploy stopped at the browser gate. The table is now laid out at the slot's width, with wrapping cells and the labels at two fifths of it.

- The release: a full bake (`data-pipeline/run.py`) now ends by rewriting the readiness document and the results pages generated from the benchmark (`refresh_release_documents`); the 0.13.001 bake left both at 0.13.000 and the develop checks failed on them.

### Documentation

- The anchor predictive page (EN and ES) and `docs/methods/20_anchor-predictive.md` state that the degrees of freedom decide the first clause of its criterion: the plain-run interval is -0.2310 to -0.0003 with nu = S - 1 (supported) and -0.2323 to +0.0007 with the Welch-Satterthwaite form chosen after the criterion (refuted, the published outcome), as the report v0.13.000 and the manuscript v0.02 already say.

## [0.13.000] - 2026-12-13

The engine `blastfrag` 0.8.0 and the sixth method this product proposes, the censored Student-t predictive of the three shrunk anchors (`anchor-predictive`): the anchors return a 90 percent interval served live in the browser, and the page states the outcome from the artifact in both languages (refuted: the plain bootstrap interval of the CRPS difference reaches above zero). No point prediction moved (relative 1e-10).

### Anchor predictive (engine 0.8.0)

- Pinned `blastfrag==0.8.0`; every artifact is re-baked on it (engine stamp 0.08.000). The models files carry the `predictive` object of each shrunk anchor and the interval fixtures built by the portable reader, checked against the fitted arm to a relative 1e-9 (a mismatch stops the bake); every case carries the anchor intervals.
- Benchmark: the three anchors score a distribution in every protocol; `verdict.proposed_methods["anchor-predictive"]` and `extensions.anchor_predictive` in both languages. Contracts: models-file 1.5.0 and benchmark 2.5.0 (minor), types regenerated.
- Browser: the engine's Student-t (log-gamma, distribution function, safeguarded quantile, censored interval) ported and held to the engine on a table to 1e-10; the shrunk anchors answer with their interval on the design page.
- Pages: interval tables list the anchors; the proposed-methods page, the Introduction and the story state the outcome and its limits; a methodology topic in both languages. Results pages list the imputed arm and the anchor intervals.
- Docs: SDD BS-6; feature `engine-0-8` (PI-001 to PI-013 with adversarial checks); method page 20; a step 13 in the notebook `07-learning-at-a-new-mine/04` in both languages; every notebook re-executed on 0.8.0.
- Closed from the imputed unit: the adversarial web gate run on a free port; the results builder lists the imputed arm; every notebook re-executed.
- Manuscripts: the scale-free, imputed and predictive anchors in the technical report (sections 6m to 6o) and in the proposed-methods manuscript (sections 5c to 5e, with a per-site table of the predictive); the manuscript title re-derived from the results in `main.tex`, `product.json` and the README.

The engine `blastfrag` 0.7.0 and the fourth method this product proposes, the scale-free Kuznetsov anchor: a mine that publishes no hole diameter is now answered. At fixed pattern ratios the Kuznetsov size scales with the square root of the burden, so the diameter is one constant per mine; the arm learns it across the training mines, adds the in-situ block size as a second level, weights both by a nested leave-one-mine-out, caps the answer at the block and carries a 90 percent interval. Judged by its declared criterion (written after the exploration that found it, which its text says): supported, 0.236 against 0.049 for the best arm that answers every blast, a difference of 0.187 with a 90 percent interval of 0.048 to 0.484, and 0.161 against 1.361 on the six Miami blasts, where the cap does the work (all six predictions are the block size). Where the diameter is known the transfer anchor is better (0.361 against 0.159 on 91 blasts), and a sealed confirmation on a mine outside the corpus failed (0.276 against 0.024 for the Gaussian process); the app states both next to the verdict.

### Engine and data

- Pinned `blastfrag==0.7.0` in `requirements-precompute.txt` and `notebooks/requirements.txt`; the bake adds `scale-free-anchor` to every protocol, every case and every models file (kind `scale-free-anchor`, a size in metres with a 90 percent interval, with the fixture `scale_free_site_means`), and writes its verdict and comparison under `verdict.proposed_methods` and `extensions.scale_free_anchor`, in English and Spanish. The comparator is the one the engine chose by its rule and is read from the artifact.
- The reason catalogue knows the engine texts the arm can add; the arm answers Miami in every artifact.
- Contracts: models-file 1.3.0 and benchmark 2.3.0 (minor), types regenerated.
- The fifth method this product proposes, the shrunk Kuznetsov anchor with an imputed hole diameter (`shrunk-anchor-imputed`, the same engine 0.7.0): the transfer anchor, extended to a blast with no diameter by half the mean log diameter of the training sites that publish one. The bake adds it to every protocol, every case and every models file (the shrunk-anchor kind with `imputed_half_ln_d` and the fixture `imputed_site_means`), and writes its verdict and comparisons. With it in the ladder the unchanged criterion of the scale-free anchor names it as comparator, so that verdict now reads refuted and the pages say the scale-free anchor is superseded, from the artifact. Contracts: models-file 1.4.0 and benchmark 2.4.0 (minor).

### App

- The browser reproduces the fitted arm and its interval at every fixture of every models file, Miami included, to a relative 1e-12 (`frontend/src/engine/learned.ts`); on the design page a changed design recomputes the four site means from the site's planned designs with the changed blast in place, or centres the design on itself when there are none, and the page answers a design with no hole diameter.
- Benchmark: the verdict with its comparator, the Miami comparison, the geometry-rows comparison, the run without the twin and the failed confirmation on Granite-NE (re-derived in the browser from the baked case); the Introduction, the Story, the arm catalogue and the intervals table carry the fourth method; Methodology: a new topic, the scale-free anchor, with its scaling argument, equations and fitted constants read from the corpus models.
- The browser reproduces the imputed arm at every fixture of every models file, Miami included, to a relative 1e-12; the design page builds its site mean from the planned designs (the diameter where a design has geometry, the imputed level where it has none); the proposed-methods page, the Introduction, the Story, the catalogue and a new methodology topic carry the fifth method in both languages, with the supersession of the scale-free anchor and the limit that no mine outside the corpus without a diameter confirms it.

### Docs

- SDD: BS-5 in the three tables and its section, BS-4 corrected to refuted by the unchanged criterion; feature `engine-0-7` gains IM-001 to IM-009 with their adversarial checks; method page 19; a step 12 in the notebook `07-learning-at-a-new-mine/04` in both languages (step 11 compares against the arm its criterion was written for); the plant helper of the adversarial tests is newline-agnostic. Earlier in this release: SDD: BS-4 in the three tables and its section; the feature `engine-0-7` with its adversarial checks; method page 18; a step in the notebook `07-learning-at-a-new-mine/04` in both languages; every notebook re-executed on 0.7.0.

## [0.12.000] - 2026-12-08

The engine `blastfrag` 0.6.0 and the third method this product proposes, the shrunk Kuznetsov anchor, in two forms: the equation keeps the level of each mine from its rock factor, and what happens inside a mine is a two-slope response fitted inside mines and shrunk toward the grand mean by a weight chosen inside the training mines of each fold. Judged by its declared criterion (written after the exploration that found it, which its text says), the form that reads the site's published rock factor is supported (0.481 against 0.352 for the capped Kuznetsov equation, difference 0.129, 90 percent interval 0.030 to 0.332) and the form that predicts the factor from Young's modulus is partial (0.361 against 0.298, difference 0.063, interval -0.094 to 0.466); with the twin of the held-out Reocin site removed from training both keep a gain (0.452 against 0.352; 0.306 against 0.284). Calibrating a new mine with its first blasts, an empirical-Bayes shift of the transfer form's site level by the log errors of the revealed blasts, is judged by its own declared criterion on the k-shot protocol of the pooled rock factor and is supported: with three blasts revealed the median held-out site's error is 0.192 against 0.235 for the rock factor back-solved from those blasts and 0.230 for the pooled rock factor. Every number is read from the baked benchmark.

### Engine and data

- Pinned `blastfrag==0.6.0` in `requirements-precompute.txt` and `notebooks/requirements.txt`; the bake adds `shrunk-anchor` and `shrunk-anchor-transfer` to every protocol, every case and every models file (kind `shrunk-anchor`, a size in metres, with the fixture `anchor_site_means`), and writes their verdicts and comparison under `verdict.proposed_methods` and `extensions.shrunk_anchor`, in English and Spanish.
- The reason catalogue knows the two engine texts the anchors can add; both arms abstain at Miami, which publishes no hole diameter.
- Contracts: models-file 1.2.0 and benchmark 2.2.0 (minor), types regenerated.

### App

- The browser reproduces the fitted anchors at every fixture of every models file to a relative 1e-12 (`frontend/src/engine/learned.ts`); on the design page a changed design recomputes the site means from the site's planned designs with the changed blast in place, or centres the design on itself when there are none.
- Benchmark: the verdict of each form against its comparator, with the interval of the difference and the result of the run without the twin; Introduction and Story: the method count and texts follow; Methodology: the shrunk anchor is a part of the proposed-methods topic.

- "Calibrating a new mine with its first blasts" ("Calibración de una mina nueva con sus primeros tiros"): its verdict, the k-shot table and figure (revealed blasts 0 to 5: the calibrated anchor, the back-solved rock factor, the pooled rock factor) on the Benchmark verdicts topic and in the shrunk-anchor methodology topic, and a block on the Introduction; the contracts carry its verdict and the k-shot curves of the anchors.

### Docs

- SDD: BS-3 in the three tables and its section; the feature `engine-0-6` with its adversarial checks; method page 17; a step in the notebook `07-learning-at-a-new-mine/04` in both languages; every notebook re-executed on 0.6.0.

## [0.11.001] - 2026-12-07

The two methods this product proposes, the partially pooled rock factor and the site-centred residual learner, are now in view wherever a reader starts, not only in the last topic of each page. No method, data source or measured number changed: the bake differs from 0.11.000 only in its version stamps.

### App

- Introduction, technical view: a section on the two proposed methods right after the problem, with what each does, its model equation, the verdict the benchmark artifact writes on its declared criterion, and links to its method topic, its verdicts on Benchmark, the k-shot curve on Experiments and its manuscript on Zenodo.
- Story, last step: the pooled rock factor joins the learned models, and both proposed methods are drawn in their own colour with a key entry; selecting one states its verdict label from the artifact and links to its method and verdict.
- Benchmark: the verdicts of the two proposed methods come right after the limits of the verdict, in the first topic, now labelled "The verdicts, with the two proposed methods".
- Methodology: the topic of the two methods is labelled "Proposed here: pooled rock factor and site-centred residual".
- Methodology, Benchmark and Experiments open on the topic a link names with `?topic=<id>` (`frontend/src/lib/topic.ts`).

## [0.11.000] - 2026-12-07

The engine `blastfrag` 0.5 (0.5.1), with this product's own methods for a mine it has not seen: a partially pooled rock factor and a site-centred residual learner, each judged by the criterion it declared before the bake, and both refuted on it; two published interval methods (a Gaussian process and quantile gradient boosting) beside them. The app on the shared shell 0.26.4 and the product template 0.15.017, with a guided story. The notebooks to the content bar. The technical report and a manuscript on the pooled rock factor, published on Zenodo. No number of an arm of 0.10.001 moved: `scripts/compare_committed_numbers.py v0.10.001` lists only added paths, version stamps and the verdict fields the two interval methods change.

### Base

- Moved the shared shell from 0.18.0 to 0.26.4, pinned exactly, and adapted the app to its API (executive schema 2.1.0, single react-router, build identity from `build.json`, per-route static pages from `materialize-routes`).
- Took the product template to 0.15.017: the guards (SDD, base integrity, content standards, template residue, deploy place, doc paths, CI budget, readiness, manuscripts and manuscript depth), the gate runner, the story-mode check and the static server, verbatim.
- Added a guided story of four steps on the real Murgul campaign (`/story/measure`, `/story/predict`, `/story/distribute`, `/story/decide`): each step has a numeric headline, three sourced callouts anchored on the drawing, a docked panel linked to the scene and one shared cursor with play and pause.
- Added the Visualization catalog (V1 to V6) and the tiered Method ladder (M-1 to M-5 and BS-1 to BS-5) to the SDD, and declared `showcase.story_routes` in `product.json`.
- Added `data-pipeline/requirements.txt`, which includes the root pipeline pins, and `scripts/.template_residue_allow`.
- Removed the product's own 404 page script: the base writes the per-route pages and the 404 page at build time.
- No measured number changed: `data/derived` and `frontend/public/data` are those of v0.10.001.

### Engine and bake

- Moved the engine from blastfrag 0.4.0 to 0.5.1, pinned exactly in `requirements-precompute.txt`, `notebooks/requirements.txt` and every notebook. 0.5.1 fixes the portable reader of quantile boosting, which compared 64-bit inputs where scikit-learn compares 32-bit ones (4 of 3,828 fixtures of the four new arms went the other way at a split, the largest by 2.2 percent); the fixture test now holds every arm, quantile boosting included, to its fixtures exactly.
- Added four arms to the bake, the case artifacts, the models files and the benchmark: `pooled-rock-factor` and `site-centred-residual` (this product's proposed methods, each judged by its own declared criterion, both refuted) and `gaussian-process` and `quantile-boosting` (two published interval methods).
- Added to the benchmark the 90 percent intervals and the distribution scores of the interval arms, the k-shot curve, the prior sweep, the posterior predictive check, the twin-excluded protocol, each site's pooled rock factor and the verdicts of both proposed methods, in English and Spanish. Contracts: benchmark 2.1.0, case artifact 2.1.0 and models file 1.1.0, all additive (every new field is optional and the schema constants are unchanged).
- Added the units gate (`data-pipeline/pipeline/core/units_gate.py`): the bake stops, writing nothing, on a size or a bound of an interval outside the observable range, and the artifact check repeats it over the shipped files.
- Added `scripts/compare_committed_numbers.py`, which lists every path of the committed numbers that differs between two revisions.
- Added the method pages 13 to 16, the results page 07 and the engine 0.5.0 feature folder of the SDD (ladder rows M-6 and M-7, BS-1, BS-2 and NC-1).

### App

- Methodology: six topics, with the Gaussian process, quantile gradient boosting, the partially pooled rock factor and the site-centred residual learner each by name, with equations, algorithms, references and views run by the browser engine on the committed models.
- Experiments: the k-shot curve of the pooled rock factor in "A site it has not seen" (score band per k and the model's own error curve, with the sites absent at a k named), a new "Intervals" topic (coverage, width, prior sweep, posterior predictive check) and the pooled site factors with their intervals in "By site".
- Benchmark: the verdicts of the two proposed methods against their declared criteria, a 90 percent coverage column on the four arms, and live re-scoring of the four new kinds in the browser at a relative 1e-12 for points and intervals.
- Workbench: the four arms answer on a changed design with their 90 percent band; the factor arms map the factor and its interval through the Kuznetsov size, and the residual learner and the two geometry methods say why they abstain.
- Introduction and story read the measured result of the four methods from the artifacts; the verdict sentence follows `depends_on_support` instead of a fixed claim.
- Tests: the consumer parity test names the engine 0.5.0 maps, and every new view is tested on a committed value and on a planted wrong one.
- Introduction: a "Manuscripts" block links the technical report and the pooled rock factor manuscript by title and concept DOI, read from `product.json` at build time without its method ids.

### Notebooks

- Notebooks: every equation is display mathematics with its symbols defined; level 2 and above carry a sensitivity section and an own-data section computed with `blastfrag`, and every notebook reaches the source, word and figure floors (English and Spanish).
- Notebooks: the published-network notebook is retitled as a lesson (how the network behaves) and gains the Marquardt and Cybenko sources.
- Notebooks: a level 3 notebook on the published claims about the curve forms (topic 03), and `caos.methods` on the level 3 notebooks, so that every published method of the ladder is run by one.
- Notebooks: `notebooks/coverage.json` maps every method, contract, stage and package to the notebooks that teach them; the portable-document notebook gains a section on the readiness document and the API routes.
- Docs: the mathematics of 13 pages is written as fenced `math` blocks and backtick inline math, so GitHub renders it as written.
- Moved the notebooks to blastfrag 0.5.0 (the pin in every notebook, `notebooks/README.md` and both tree indexes) and re-executed all of them in place; the numbers are unchanged except the model-file digests and the engine stamp of the portable-model notebook, which follow the re-bake, and floating-point noise of the order of 1e-15 in the reproduction checks.
- Kept the earlier numbers of the notebooks that list the default predictors (01-03, 04-04, 05-01, 05-02) by filtering the four new predictors out of the list they run, since the new predictors have their own notebooks.
- Added the level 3 pair `05-learned-arms/04-two-published-predictors-that-give-an-interval` on the Gaussian process and quantile boosting: kernel choice by grouped cross-validation, the three quantile levels and the coverage of their 90 percent intervals at a campaign they have not seen.
- Added the topic `07-learning-at-a-new-mine` with four pairs: a level 1 campaign level and a new mine, a level 2 step-by-step pooled rock factor, and two level 4 pairs on the pooled rock factor (the declared criterion, the closed-form floor, the k-shot curve, the verdict refuted on its first clause) and on the site-centred residual learner (the verdict refuted, with its interval), each taught as a negative result with the verdict in its own text.
- Re-levelled four notebooks whose method is no longer one of the product's own claims: `01-the-data/03` to level 2, `06-design-response/03` to level 2, `02-kuznetsov-prediction/04` and `04-benchmark-protocol/04` to level 3, with their Evidence sections and beyond metadata removed.
- Updated `notebooks/coverage.json` (M-6 and M-7 to the interval notebook, BS-1 and BS-2 to topic 07, the retired method ids removed) and the two tree indexes (topic 07 with its reason for no level 3, the product's own methods table).

### Manuscripts

- Regenerated the pooled rock factor manuscript from the committed bake of blastfrag 0.5.0 (benchmark digest beginning ca3a4eeac3c0): the evaluation-protocol section now carries the interval metrics, the k-shot sampling scheme and the stored criteria with their clauses, the result numbers are read from the benchmark, and the ablation was rerun on 0.5.0.
- Aligned the pooled manuscript title with `product.json` and removed wording the voice check refuses.
- Extended the technical report to the four new arms: the Gaussian process, quantile boosting and a section presenting the pooled rock factor and the site-centred residual learner with the clause, value and threshold of each outcome (both refuted on their stored criteria).
- Rebuilt the technical report tables and figures from the benchmark for four more arms, with new generated macros for every number that was typed before; claims that the bake could not support (timings, byte counts, fixture counts, per-site rankings) were generated or removed.
- Updated `manuscripts/technical-report/coverage.json` to the ladder ids M-1 to M-7, BS-1, BS-2 and NC-1 and dropped the retired ids.
- Both manuscripts regenerate byte for byte over two runs of `make_tables.py` and `make_figures.py`; the depth, voice and internal-name checks pass.
- Fixed the findings of the independent review of 2026-12-07 in both manuscripts: ranges of the published learned arms generated from the bake, the log-error and interval-coverage statements corrected, the transferred line stated as different from the tau = 0 case, per-site coverage added to the posterior predictive table, the prior-sweep draw count stated, the residual criterion's blind spot for a significant loss disclosed, seven method algorithms added to the technical report, and its bibliography now prints the DOI and URL of every entry.
- Published both on Zenodo: the technical report v0.11.000 (DOI 10.5281/zenodo.24945935, concept 10.5281/zenodo.24945934) and the pooled rock factor manuscript v0.01 (DOI 10.5281/zenodo.24945944, concept 10.5281/zenodo.24945943); each PDF prints its DOI and version; `product.json` and the README carry the concept DOIs.

### Fixed

- `scripts/check_guards.py` lets a PDF figure under `manuscripts/<name>/figures/` through only when that manuscript's `scripts/make_figures.py` generates it; any other tracked PDF still fails.
- The old-schema test of the view guard derives the older version from the installed shell's schema, so it keeps planting a version the shell refuses.

## [0.10.001] - 2026-11-11

The internal method-tier names out of the app, the notebooks and the README; each method by its name; the tier-name gate in CI. No number changed.

### Changed

- The app, its documentation pages, the baked case texts and `content/executive.json` name each method: the Kuznetsov mean size, equation and predictors, the Kuz-Ram distribution, and the group of predictors "Empirical equations" (BL-060). The Distribution view's legend names its curve Kuz-Ram. The stacking blurb says "the most recent published model on this corpus (2025)".
- The notebooks of topic 2 are `02-kuznetsov-prediction/` and `01-the-kuznetsov-equation-on-one-blast.ipynb` in both trees; every notebook, both indexes and the README use the method names.
- Two reader texts that the engine `blastfrag` 0.4.0 bakes into the artifacts (the benchmark verdict outcome and the transfer arm's note) still carry the word "classical"; they change with an engine release.

### Added

- `scripts/check_internal_names.py` (the template's tier-name gate, with `scripts/check_notebook_depth.py`, which it loads) and its CI step.

## [0.10.000] - 2026-10-27

The notebooks rewritten to the bar of CAOS_MANAGE `conventions/product-notebooks.md` section 1 (Felipe, 2026-10-26:
"fix that trash", "state cleat what is the bar"): each notebook is a worked lesson on one question of the problem,
running `blastfrag` step by step on the corpus, with its results as figures read in the prose and its answer in numbers
the notebook computed. The template's 0.12.000 guards adopted, with the notebook bar's gate. The re-bake moved no number: of the 428,171 numbers of the
committed documents none changed, only the version stamps and the digests over them.

### Changed

- The 19 notebooks of each tree rewritten: a question in the first cell and its answer in Results; the method run step
  by step through the engine; figures with titles, labelled axes and units, each read after it; what each does not
  show; one setup cell; the comparisons with committed artifacts moved to the tests (at most one reproduction check per
  notebook, under its own heading). Spanish prose with the decimal comma. Every notebook re-run by the runner; reviewed
  against the ten points by a reader other than its writer (CAOS_MANAGE `wip/fragmenta/notebook-review-2026-10-27.md`).
- The notebook indexes carry each notebook's question and what it teaches, in both languages.
- The template's guards at 0.12.000 (`scripts/check_*.py`, `scripts/notebook_bar.json`); `product.json` declares
  `method_entrypoints`, the 44 calls that run the product's method (loaders and registry lookups excluded), which the
  notebook gate counts. `.template-version` records it; the shell pin stays 0.18.0 until the product adopts shell 0.19.

### Added

- `tests/test_artifact_parity.py`: the five comparisons that left the notebooks (the Enusa artifact against a live run of
  the classical predictor; the transfer line and the leave-one-site-out scores; the published reproduction; the printed
  columns' hold-out scores; the Akdaglar variant curves), each against a live run of the engine, each with a test that
  alters a copy and must fail.

## [0.09.005] - 2026-10-22

A patch on 0.09.004: in Spanish a benchmark arm is a "predictor", never a "brazo", on every surface. 0.09.003 made that
decision for the executive content and the prose of topics 01 and 02; this release carries it to the web app, the
pipeline's reasons, the architecture diagrams and every Spanish notebook. The re-bake moved no
measured number: of the 428,171 numbers of the 52 committed documents, only 52 byte sizes changed (`bytes`,
`trace_bytes`), because the Spanish reasons are longer; the rest of the change is the version stamps and the digests.

### Changed

- "brazo" became "predictor" in 411 places, case and number kept: 166 Spanish strings in 35 files of `frontend/src`, the
  Spanish text of `scripts/build_architecture_svgs.py` (3) and the diagrams it draws, the Spanish reasons of
  `data-pipeline/pipeline/reasons.py` and `data-pipeline/pipeline/cases/fragmenta_cases.py` (5), and 14 of the 19
  notebooks of `notebooks/es/` (237: titles, prose, code comments, printed labels and the title in their metadata).
- Where "predictor" beside "predecir" read redundantly, the phrase was reworded (11 phrases): "los brazos predictores de
  tamaño" became "los predictores de tamaño", "todo brazo que predice un tamaño" became "todo predictor que entrega un
  tamaño", and "predice" became "estima" where a predictor is its subject.
- The eleven Spanish notebooks whose outputs print the word were re-run (01-01, 01-03, 02-01, 02-04, 04-02, 04-03,
  04-04, 05-01, 05-02, 06-02, 06-03), and the English 01-01 for its printed bake version; in their outputs only those
  labels and the version changed.

## [0.09.004] - 2026-10-22

A patch on 0.09.003: in the Spanish notebooks a notebook is "notebook", never "cuaderno" (Felipe, 2026-10-22: "in
spanish never uses "cuaderno", it is always "notebook""). The re-bake changed none of the 428,171 numbers of the 52 committed
documents (against 0.09.003): only the version stamps and the digests over them.

### Changed

- The 19 notebooks of `notebooks/es/`, `notebooks/es/README.md` and the Spanish text of `notebooks/README.md`: "cuaderno"
  became "notebook" in 148 places (prose, the comment of every version cell, one printed label), case and number kept.
  `05-learned-arms/03-reproducing-the-published-network` was re-run for its printed label; its numbers are unchanged.

## [0.09.003] - 2026-10-21

A patch on 0.09.002: the Spanish of the executive view, the tagline, the notebooks README and the seven Spanish
notebooks of topics 01 and 02, revised for a reader in Chile and Latin America. No fact, number, source or structure
changed with it. The re-bake changed none of the 428,171 numbers of the 52
committed documents (against 0.09.002): only the version stamps and the digests over them.

### Changed

- `content/executive.json`: 64 of the Spanish strings rewritten where they were calques of the English, stiff or
  unclear, with every number per field and every English string unchanged. A method or a predictor no longer "sees" a
  mine: the proposal, the hand-off and the acceptance check say a mine that was not used to build the method or to
  train the predictors. The blast is "voladura" throughout ("material tronado" became "material volado").
- `product.json`: the Spanish tagline says "voladura" and states the held-out mine the same way.
- `notebooks/README.md` and `notebooks/es/README.md`: the Spanish revised under the same rules ("tronadura" became
  "voladura"; a learned model is a "predictor", not a "brazo").
- The markdown cells of `notebooks/es/01-the-data/*` and `notebooks/es/02-classical-prediction/*`: the same revision;
  no code cell or output changed, and the notebook titles stand.

## [0.09.002] - 2026-10-21

A patch on 0.09.001: the template 0.11.000 notebook tooling. The re-bake changed none of the 428,171 numbers of the 52
committed documents (against 0.09.001): only the version stamps and the digests over them.

### Changed

- Base: template 0.11.000 (`.template-version`). `scripts/check_notebooks.py` and `scripts/run_notebooks.py` taken verbatim:
  `run_notebooks.py --check` writes its copies under a temp root the caller names (`--tmp` or `CAOS_TEMP_ROOT`) and removes
  them; `check_notebooks.py` fails a notebook cell that defines a function or a class of the product's method packages, and
  `--pypi` confirms each one's pin is published. `product.json` declares `blastfrag` in `method_packages`; the 38 notebooks
  define none of its names and its pin `blastfrag==0.4.0` is on PyPI.
- `notebooks/README.md` states the runner's temp root and the method-package rule, in English and Spanish.

## [0.09.001] - 2026-10-21

A patch on 0.09.000: the dormant API's test client moves to the replacement Starlette asks for, and three pins move to the
releases published since 0.09.000. The re-bake changed none of the 428,171 numbers of the 52 committed documents (against
0.09.000): only the version stamps and the digests over them.

### Changed

- The test client of the dormant API runs on `httpx2` 2.16.0 instead of `httpx` 0.28.1, which Starlette deprecates for its
  `TestClient`; the API contract tests (`tests/contracts`) pass with `httpx` absent and with deprecation warnings raised as
  errors. fastapi 0.156.1 to 0.156.5.
- lucide-react 1.60.0 to 1.61.0 and vite 8.3.4 to 8.3.5, pinned exactly.

## [0.09.000] - 2026-10-20

Fragmenta moves onto the current base, `@fasl-work/caos-app-shell` 0.18.0 and the template 0.10.000, both pinned exactly, and
takes every dependency at its current release. Its charts are drawn by the shell's `UPlotChart` and the product's own uPlot
wrapper is removed with nothing lost: shell 0.17.0 and 0.18.0 were made for it (draggable reference lines, points on their
own x, decade labels, named x ticks, an x range, a key that solos a series, dots on a line, an unlabelled reference line). The
product gains didactic notebooks in English and Spanish and its README is stated by areas. The engine is still
`blastfrag==0.4.0`; the re-bake on the release's pins changed none of the 428,171 numbers of the 52 committed
documents (`data/` and the provider tree, against 0.08.001): only the version stamps, the catalog digest and the digests over them.

### Added

- The product notebooks, `notebooks/en/` and `notebooks/es/` with the same 19 notebooks each, in six topics from the data to the
  live design response (the data, the classical prediction, the size distribution, the benchmark protocol, the learned arms, the
  design response). Every notebook is executed in a fresh kernel on the committed artifacts and on the engine `blastfrag` 0.4.0,
  imports the methods and never re-implements them, and carries its sources, with a level (fundamentals, the method in practice,
  state of the art, beyond the state of the art) and the five beyond-the-state-of-the-art claims (BS-1 to BS-5) covered by a
  level 4 notebook in each language. The SDD gains its "Beyond the state of the art" section (BS-1 to BS-5).
- `notebooks/requirements.txt` (the bake's exact pins plus the plotting library and the notebook runtime), `notebooks/README.md`
  and an index per language that lists every notebook and the reason a topic has no state-of-the-art notebook;
  `scripts/setup.sh --notebooks` and `scripts/setup.ps1 -Notebooks` build the notebook environment, `.venv-notebooks`.
- The README by areas: an `## Areas` section with one row per area (web, API, core pipelines, packages, notebooks, data,
  contracts, documentation, tests and gates, deploy), each with its folder, whether it is active or dormant, and what it holds.

### Changed

- The base: the shell pinned at 0.18.0 (exact, lock file included) and the template at 0.10.000 (`.template-version`);
  `product.json` records the App as a workbench (`"app": "workbench"`). The template's guards taken verbatim from v0.10.000:
  `check_sdd.py`, `check_tech_matrix.py` (it reads npm aliases and `notebooks/requirements.txt`), `check_documents.py`,
  `check_contracts.py`, `check_base_integrity.py`, `check_content_standards.py` and `check_template_residue.py` (both now scan
  the notebooks), `check_notebooks.py` and `check_readme_areas.py` (two new CI steps), `run_notebooks.py` (the local execution
  gate), `scripts/.content_standards_allow` and `frontend/scripts/gate.mjs`; the guards job runs `check_base_integrity.py` beside
  the product's own `check_guards.py`.
- The contract catalog gains the `documents` column (which committed files each row's schema governs); `check_documents.py` no
  longer names a document, and the readiness document and the fixture tree are recomputed for the changed catalog.
- The charts (BL-042): the size distribution, the parity plot and every line chart are drawn by the shell's `UPlotChart` through
  `viz/plots.tsx`, and `viz/Charts.tsx` is removed. The line charts keep what the wrapper gave them: named x ticks (the protocols
  on the protocol sensitivity chart, the hidden-unit widths on the width sweep, the blast ids on the all-models view) with the
  readout naming a tick by its label in the interface language, the x range, a key that solos a series, dots on a line of fewer
  than 40 values, and a zero line with no label.
- The case select shows every case name whole beside the Focus control, which moved to the end of the group tab row (shell
  0.17.0, BL-074): the App and Focus rails cut "Mina de cob" in 0.08.001.
- Web dependencies at their current releases, pinned exactly with no change of behaviour: react and react-dom 19.3.1,
  react-router 8.5.0, vite 8.3.4, @vitejs/plugin-react 6.1.2, typescript 7.0.2, three 0.186.1, @types/three 0.186.0, lucide-react
  1.60.0, playwright 1.64.1, uplot 1.6.32, tsx 4.23.15, wait-on 9.5.1, @types/react and @types/react-dom 19.3.0, @types/node
  24.19.2, katex 0.19.0 (once shell 0.17.0 widened its peer range to 0.16 through 0.19). The contract generator keeps TypeScript
  5.9.3 under the alias `zz-typescript5` (openapi-typescript needs the TypeScript 5 compiler API; TypeScript 7 has none).
- Python dependencies at their current releases: numpy 2.5.4 and scikit-learn 1.9.1 in the bake lane (the re-bake with them is
  byte for byte identical), ruff 0.17.1 (no lint finding), fastapi 0.156.1 for the dormant API (the API contract tests pass
  against `docs/contracts/api.openapi.json` unchanged; Starlette's test client warns that `httpx` is deprecated in favour of
  `httpx2`, and httpx stays at 0.28.1 until a release adopts the replacement).
- Three comments of `.gitignore` carried an em-dash, which the content-standards guard now finds; they read with a colon or a
  comma.

### Fixed

- BL-053: the browser plants' precondition (`browser_available()` in `tests/adversarial/test_adv_web.py`, shared with
  `test_adv_pipeline.py`) requires the Chromium build the installed `playwright-core` declares in its `browsers.json`; a browsers
  folder holding only another revision skips the plants instead of failing them on "Executable doesn't exist".
- The planted-defect suite's copy of the repository carries `notebooks/`, which the README links.

## [0.08.001] - 2026-10-20

A patch on the current base (shell 0.15.0, template 0.08.002): every reason a reader sees is now written in the
language of the page where it is decided, the Predict group shows the refusals when no arm answers a case, and two
defects the template's own guards found on the released 0.08.000 are fixed. No baked number changes; the re-bake
moves only the version stamps and the digests over them.

### Changed

- The reason a design is not a blast is written in English and Spanish where it is decided (`is_degenerate`), word
  for word as baked before; the reason catalogue no longer words it a second time. No baked number or text changes.
- The Predict group lists the refusals of every arm, grouped by reason in the language shown, on a case where no arm
  is ranked (the degenerate-design control shows them now), and says so when no model answers.
- The reasons the live engine composes (`predictModel`) read in the language of the page, with the decimal comma in
  Spanish.
- The source of every model reads in the language of the page in the App's case view (BL-052): a Spanish page showed
  the English source, for example "Eqs. 9 and 10".
- Requirements BR-002 to BR-005 with their adversarial gates in the base-0-08 design area.

### Fixed

- BL-050: the adversarial pipeline suite reads `PLAYWRIGHT_BROWSERS_PATH` with no machine default, and skips its
  browser plants when it is unset; the product's local-path guard follows the template's base-integrity rule (any
  drive; the repos, worktrees or temp root; either slash), with two tests. Found by `tools/git/base_gap.py` on main.
- BL-051: template residue the template's v0.08.002 guard reports: `.vscode/settings.json` (a blueprint file) is
  deleted; the planted SDD research text of `tests/adversarial/test_spec_guards.py` carries Fragmenta's own sources
  instead of the template example's; the template's `check_template_residue.py` runs verbatim in CI.

## [0.08.000] - 2026-10-19

Fragmenta moves onto the current base: `@fasl-work/caos-app-shell` 0.15.0 pinned exactly, on the template 0.08.002. The
product now lands on the Introduction's executive view, a frame of the industry problem around blast fragmentation for a
decision maker, researched at primary sources and reviewed before release; the App moves to `/app` with the shell's
Focus mode. The five documentation pages are rebuilt by the areas the base measures, every committed document has a
contract with its schema, and every reason the bake writes reads in English and in Spanish. The engine is still
`blastfrag==0.4.0`; the re-bake changed none of the 423,793 numbers of the 46 committed documents: only the version stamps and the digests over them. (#33)

### Added

- The executive view (`content/executive.json`, rendered by the shell's `ExecutiveView`): the problem of blast
  fragmentation in hard-rock mining in five sub-tabs (the pain, the context, the current situation, the trends, the
  proposal with the 4 C's), three headline figures and 14 linked sources, in English and Spanish, with three drawn
  scenes of the blast-to-mill chain (the pain animated, with its reduced-motion block; every label readable at 9 px on a
  phone). Researched from primary sources
  (Cochilco, the United States Department of Energy, the International Energy Agency, Chile's mining ministry and
  peer-reviewed and conference papers) and read by a release reviewer against the standard: two figures that
  contradicted their sources were corrected at the source before release (the concentrators' share of Chilean
  copper-mining electricity is 53.2 percent; in the 2025 quarry study the Bond work index fell as the charge rose).
- The contract catalog of ADR-0080 (`docs/contracts/catalog.md`): eight rows (`blast-record`, `case-index`,
  `case-manifest`, `case-artifact`, `models-file`, `benchmark`, `readiness`, `api`), one JSON Schema 2020-12 file per
  document, the versions lock, a provider tree and the examples. Every writer of a catalog document validates it before
  writing; the web's types are generated from the schemas and the build stops when they are not current; producer,
  consumer and swap tests on both sides.
- The readiness document (`data/derived/readiness.json`, written by `python data-pipeline/run.py readiness`): six
  declared states per catalog row, shown by the views and the readiness table on Implementation; a partial build is
  accepted only for what the document declares absent.
- The template's design and contract guards, verbatim (`check_sdd`, `check_tech_matrix`, `check_contracts`,
  `check_contract_versions`, `check_documents`, `check_readiness`, `check_skeleton`, `check_doc_paths`,
  `check_svg_animation`), and the planted-defect suite (`tests/adversarial/`): every guard CI runs rejects a defect
  planted in a temporary copy.
- The design document in the template's sections (the executive brief, the research basis with its sources, sizing and
  contracts, technology and versions, resources) and the feature folder of this release. `check_sdd` passes on 106 live
  requirements, each with a real gate and an adversarial validation row: a test under `tests/adversarial/` that plants the
  defect the requirement forbids in a throwaway copy and shows its own gate fail on it (the ones that need node, a build
  or a browser are local-only, said in their rows).
- `docs/design/measured-resources.md`: the bake (677.5 s, 258 MB peak), the tests, the web install and build, and the
  deploy payload, each with its command and output.

### Changed

- Routes: the shell's standard routes, App first. The root lands on the Introduction's executive view, the App is at
  `/app`, and old links (`/?case=...`, `/focus/<case>`) are forwarded. Focus mode is the shell's (`?focus=1`), in place of
  the product's own focus page; the gate always requires it.
- The documentation pages on the shell's `DocPage` and `DocSection`, each at the areas ADR-0017 section 2.1 measures:
  the Introduction as two views (executive first, the technical view at its five areas); Methodology as six method
  families, two learned; Implementation as twelve topics in four groups; Experiments as eight topics in two groups, with
  the protocols and the forbidden leakage pattern drawn; Benchmark at its six areas, with a live panel.
- Every reason the bake writes (an arm's abstention, a case's score note, a blast's geometry and degenerate-design
  reasons) is an English and Spanish pair through one reason catalogue in the pipeline; an engine reason the catalogue
  does not know stops the bake. `case-artifact` and `benchmark` move to 2.0.0. (BL-039)
- The citations split one file per page; the product browser gate opens every top-level tab and every sub-tab under it;
  the architecture modal describes the 0.08.000 product.

### Fixed

- A line chart's axes read in the interface language when the view passes no format (they followed the browser's
  locale, so an English page on a Spanish machine showed decimal commas).

## [0.07.000] - 2026-10-05

The App moves onto the shared base: one `CaseWorkbench` of `@fasl-work/caos-app-shell`, pinned to 0.10.0
exactly, on the template 0.03.001, measured by the base's own gate. The What if tab becomes the Design group, whose first view is a
response surface over burden and spacing. The engine is still `blastfrag==0.4.0`. The re-bake changed none
of the 423,793 numbers in the 45 artifacts: only their version stamps, the 88 digests over them, and 25
Spanish strings that take the decimal comma (five case reasons, and the expected band of ten real campaigns,
in each case and in its manifest). (#14)

### Added

- The response surface (Design group): the selected model's P80, or mean size x50, on a 41 by 41 grid of
  burden-to-diameter (17.98 to 39.47) and spacing-to-burden (1.0 to 1.75) ratios, the corpus envelope,
  with the other ratios and the hole diameter held at the design in the rail. Iso-lines at the crusher's
  target P80 and the oversize limit (for x50, at the measured size of the blast as fired), traced by
  marching squares. A cell that is not a blast, or whose prediction leaves 0.001 to 3 m, is hatched and
  gives its reason on hover. The design is a marker that moves by pointer or by the arrow keys, and the
  Distribution group's curves and percentiles follow it. Every cell is the same function as the
  every-model view, so a learned model's surface walks the models fitted without the case's campaign.
  The P80 of a cell takes Cunningham's uniformity index of its pattern, a declared choice for the
  learned models, which predict a mean size and no curve.
- The base's measured gate: `npm run gate` runs `caos-shell-gate` on the build at five sizes (390x844 to
  2560x1440), both themes and both languages, and again at 390 and 1280 px in a wider font. On this
  release it measured 890 states and failed none; the smallest share of the viewport drawn was 0.578
  (the floor is 0.5) and the smallest stage fill 0.46 (the floor is 0.3).
- The product gate measures every drawn view of the App as it measures the documentation figures (no
  label outside its drawing, none on another), and runs the App again at 390 and 768 px in both
  languages: no table cut, no text cut without a title, no label fault.
- The template's guards, verbatim, in CI: the web baseline (defined tokens, styled classes, numbers
  through the shell's formatter, no shell component restyled, judged by each rule's subject, no
  animation loop outside the shell's paused loop, the shell pinned exactly), the version guard (VERSION
  the one source; it reads code, not the release history in comments and page prose), and the
  deploy-place guard (one deploy place, GitHub Pages).
- Tests that the shell is pinned to one exact version, that every remaining override names an open
  shell defect, and that VERSION is read by the pipeline, the dormant API and the build, and stamped on
  every committed artifact.

### Changed

- The App is one workbench of six slots named by the question a reader asks: Predict, Distribution
  (the curves, and "Against a target", which was the Decide tab), Design (the response surface, every
  model on the design, which was the What if tab, and the bench), Rock, Compare the variants, and The
  case. The rail holds the case picker, the case's design variants ("Burden -15%"), the model and the
  blast, and only the controls of the open group: a control is shown with the views it moves.
- A group or sub-tab is offered only where it has something to draw. A case without an absolute
  geometry or a rock factor has no Distribution group; "Against a target" needs the selected model's
  size on the blast as fired. A design study, which has no measurement to score against, draws every
  model's prediction design by design; the degenerate control draws why every model refuses.
- Rock is one view: the two rating schemes' factors drawn beside their tables.
- The documentation pages carry at most six sub-tabs (the shell reports more as an error): the rock
  factor joins the classical mean size, geometry joins the data and the gate, the two live lanes share
  one, the metrics join the questions they answer, and the published hold-outs and the network become
  "Published reproductions". Nothing was cut.
- Every number is written in the interface language: in Spanish with the decimal comma, 0,311 where the
  pages printed 0.311, and an absent value as the shell writes it. The Spanish guard now fails a
  decimal point in Spanish text, reads every Spanish field of the committed artifacts (a string the bake
  composes is read as it ships), and no longer excuses a number that ends a sentence.
- The drawn views fit their labels in the font the page renders: a label is measured, broken over two
  lines where it is too long for its column, and shortened with an ellipsis only after that, with its
  whole text as a title. The axes of the model and variant views tick at round values and name their
  quantity. A chart with more series than the palette has colours draws the repeats dashed, in the plot
  and in its key, and a distribution with several curves says which is which before the pointer asks.
- "Against a target" sets the decision beside the curve where the view is wide, so the curve keeps the
  view's height; on a phone the curve and the decision scroll inside the view.
- The shell is pinned to 0.10.0 exactly (it was `^0.6.0`; the release was first built on 0.7.2), with
  its peer `zustand` declared, and its chart stylesheet imported; `.template-version` records the
  template 0.03.001; the architecture
  drawings are inline, and the shell's configuration states the licence, the visibility and the build.
- The views of a row sit in the shell's `ViewsRow` (the Design row split three to two), and the drawn
  views fit their labels and pick their ticks with the shell's text kit (`textWidth`, `fitLabel`,
  `niceTicks`); the product's own copies are gone (see Removed).
- The choice of what the response map shows (P80 or x50) sits in the rail's Model section with the
  surface open, beside the model it maps, instead of among the charge's knobs.
- The parity plot (predicted against measured: the Predict view, the Benchmark, the Experiments and the
  full-screen page) is the shell's `UPlotChart` in its parity form: ticks on both axes in centimetres, a
  grid, the null model as a labelled reference line, the selected blast as a larger point with its own
  key, and the blast under the pointer found in the plane, named with its error and site. It was a
  canvas of the product's own, with two labels on one axis ("0" and "45cm") and none on the other.
  On the documentation pages, where a click selects nothing, the hint no longer offers it.
- The bench's animation runs on the shell's paused loop: paused when the view opens, halted on a hidden
  tab, started by its button.
- The size axis of a distribution labels its decades only, in mm, cm or m.

### Fixed

- The size axis printed "0mm" at every tick it does not label: uPlot passes null there, and each null
  was formatted.
- The dormant API announced 0.04.006, and its FastAPI application 0.01.000; it now reads VERSION.
- Spanish: the parity plot's hover, a rock card and the column of moduli were in English or printed raw.
- Spanish: the expected band of every real campaign ("media, 0.23 a 0.38 m medidos") kept the English
  decimal point, because the bake composes it from the English numbers and the guard read only the
  strings written in the registry; so did one case reason ("recuperado, 3.68.") and five sentences of the
  pages that end on a number, which the guard's pattern excused.
- The label of the in-situ block on the distribution chart ended where it was meant to start: uPlot
  leaves the canvas right-aligned after its y axis, so it sat a label's width left of its line, and the
  percentile labels ran into the axis. Labels on the canvas are now left-aligned, take a row of their
  own when two would touch, and carry a halo where a line crosses them.
- Spanish: the formulas of the documentation drawings, the published and found values of the defects
  table on the Implementation page, and one value in scientific notation ("2.7e-08") kept the decimal
  point; the kill criterion, quoted from the benchmark in English, is marked as English text. A short
  release reference ("0.05") read as a decimal number; every one is written in full ("0.05.000").
- The rows of the arms chart and the axis title of the refusal chart were cut in a wider font; they
  are fitted to their drawing, with the whole text as a title.
- A clipped bar was drawn translucent, so its value label failed the text contrast on it (WCAG AA).

### Removed

- The six-tab workbench and the What if tab (`pages/Tool.tsx`, `pages/WhatIf.tsx`).
- The overrides for shell defects 1, 4 and 14, which the pinned shell carries; the dormant VPS unit and
  nginx site of the old layout.
- The view columns (`.fr-viewcol`, the override for shell defect 23) and the product's text kit
  (`src/viz/text.ts` and its test), which the shell carries since 0.8.0 and 0.9.0.
- The canvas parity chart, its own picking and its layout rules (`.fr-chart-fillbox`), which the
  shell's parity form carries since 0.10.0.

### Known limits

- No shell override remains.
- The abstention reasons written at bake time are in English on the Spanish interface.

## [0.06.000] - 2026-10-05

Baked on `blastfrag==0.4.0`, which adds three things to the benchmark: the classical arm capped at
the in-situ block, every arm's score on the rows every size-predicting arm answers, and a sweep of the
published network's hidden width. Benchmark schema `fragmenta.benchmark/v3`. This is the first release
whose design document came before its code (ADR-0075); the document covers everything earlier
retroactively, and says so. (#14)

### Added

- `kuznetsov-capped`, the classical mean size capped at the in-situ block, `min(x50, XB)`, as its own
  arm. Its provenance says the cap is a declared choice, not a published relation, and which arm it
  caps. It binds on three corpus blasts (Rc1 to Rc3, where the classical prediction exceeds the
  0.68 m block) and moves the classical arm from 0.311 to 0.352 held out by site. It runs live on the
  Distribution tab, which draws the block on the curve, and in What if, and it appears in the
  Benchmark, Methodology and Experiments pages and in the wiki.
- Common support: on every protocol, each arm's score on the rows every size-predicting arm answers
  (79 blasts from nine sites held out by site), beside its own score. It is reported and never
  decides the verdict, because those rows are selected by the arms' own refusals.
- The network width sweep: hidden widths 6 to 15 on the source's protocol, which picks 8 and 11
  where the paper reports 9 and 7, and every width held out by site, where every one scores below
  zero. On the Benchmark's "The published network" sub-tab and in the network's method page.
- The software design document (`docs/design/SDD.md`) and its feature folders, each requirement in
  EARS form naming the test or gate that holds it; `scripts/check_sdd.py` checks that every named
  gate exists, in CI.
- Non-circularity tests: no synthetic design carries a measured size or a score, none enters the
  benchmark, the designs depend on no arm, and the positive control is circular by design and says so.
- Two Spanish guards a word list cannot provide: the verb "está" where a participle, a gerund or a
  preposition follows, and the pronoun "él" before punctuation.
- Three browser-gate checks: one unit per size column, no empty band above the rail's last control,
  and the width sweep drawn on its sub-tab. The first two were run against the live 0.05.001 first,
  where both fail.
- Generated fact blocks for the bake's output (counts and sizes) and the site's payload, in place of
  typed sizes that had gone stale.

### Changed

- Every fragment size is stated in centimetres to one decimal. The unit was picked by magnitude,
  which put "22 mm" above "11.0 cm" in the model comparison's RMSE column, and millimetres beside
  centimetres in a readout whenever its sizes straddled 10 cm.
- The rail's reading pane no longer grows to fill the rail. It pushed the full-screen link to the
  bottom of the screen under an empty band, up to 243 px at 1600x900 on the live site.
- The bake pins BLAS to one thread before numpy loads. A multi-threaded BLAS spun on the network's
  small matrices (one width-15 fit took more than six minutes on a loaded workstation against about
  two seconds on one thread). The full bake took 745 s, against about 18 minutes before, and the pin
  changed no number.

### Fixed

- The cross-environment bake comparison could not pass since 0.05.000: each case carries the digest
  of its models file, a hash that moves with the last bit of any number in the file, and
  `scripts/compare_bakes.py` compared it as a string. Re-measured on Ubuntu 24.04 under WSL2 against
  the Windows bake, every case failed with every number within tolerance. The tool now compares the
  numbers that digest covers, the case's and its models file's, and keeps comparing the corpus digest
  exactly. Every case and its models file reproduces: the worst difference is 2.745e-08 in a case and
  7.0e-07 in a models file, on a near-zero network weight. The re-bake test had the same blind spot
  and could pass only on the machine that baked.
- Spanish: "está" without its accent in three case reasons ("5.6 GPa está bajo el mínimo", "el
  producto está inventando números", "la instalación está rota"), and "sobre él" on the Distribution
  tab.
- The manifest module still declared the retired benchmark schema v1; the constant is gone.

## [0.05.001] - 2026-10-05

0.05.000 was tagged and never published: the deploy's browser gate, on the Linux runner, failed it on
36 checks that never failed on Windows. The shell sets text in the system font stack, which Linux
resolves to DejaVu Sans, wider than Segoe UI. A Linux visitor would have seen the same breaks. The
artifacts were re-baked under 0.05.001 for their version stamps: of 419,184 numbers across 45 files,
none differs from the 0.05.000 bake. (#25)

### Fixed

- The documentation footer wrapped onto two rows at 1600x900 under DejaVu Sans (its ADR-0016 items
  need 1157 px in English and 1243 px in Spanish against 1152 px). Every route now uses the App
  route's compact footer (0.74 rem, tighter gaps), with room to spare in both languages.
- The App's model comparison was 29 px (English) and 47 px (Spanish) wider than its 326 px column at
  1280x800 under DejaVu Sans. Its two variance headers are now the docs' notation, R²id and r², with
  the full names in the tooltip (in both languages, English-only before) and in the note below; and a
  score of magnitude 1000 or more prints as a power of ten (the refitted regression's -117792.670 on
  Murgul, which set the column's width, reads -1.2×10⁵).
- The parity plot's hint was cut by its ellipsis in Spanish at 1280x800 on every platform ("Haga clic
  para selecciona..."). It is shorter in both languages, every readout hint and the focus view's title
  carry their whole text as a title, and the gate fails on any text an ellipsis cuts without one.
- The Implementation page said the footer repeats the bake's application version; it now says what
  holds it there: a re-bake test that requires the same numbers and versions, so every release
  re-bakes its artifacts.

### Added

- `GATE_FONTS=dejavu` runs the browser gate with the runner's fonts on any machine, so a wrap that only
  Linux shows is caught before the deploy.

## [0.05.000] - 2026-10-05

An adversarial review of the implementation, the models, the data, the pipeline and the results. The
headline it replaces ("not one of the six learned models explains any variance with a campaign held
out; the classical equation improves when a site is held out") rested on one random draw per protocol
and on different row sets for the classical and the learned arms. The benchmark now repeats its random
protocols, reports every grouped score on two row sets with site-resampled intervals, and states what
each arm was fitted on. (#25)

### Changed

- Baked on `blastfrag==0.3.0`: 100 random and 100 deduplicated draws per arm (median and 5th to 95th
  percentiles instead of one draw), leave-one-site-out pooled on two row sets (all 97 blasts, and the 91
  with resolvable geometry), site-resampled 95 percent intervals (2000 resamples), arm provenance
  (`in_sample_corpus`, `router_in_sample`, `uses_site_constant`), per-site errors, diagnostics (an
  Isolation Forest screen, native and held-out-site resampling importance), and a 30-seed network sweep.
  Benchmark schema `fragmenta.benchmark/v2`.
- The verdict now depends on the row set and says so: over every blast the learned tier does not meet
  the criterion, over the 91 with geometry it does, by 0.034 against intervals that span zero.
- The stacked ensemble is built as published (meta-learner on in-sample predictions); the earlier
  out-of-fold construction, and its -0.951, are gone.
- A transfer arm, `kuznetsov-transfer`: the classical equation with its rock factor predicted from the
  modulus over the training sites only. It scores within about 0.01 of the site-factor arm, so the
  classical score is not borrowed from the held-out site.
- Every learned arm runs live in the browser: the bake exports each training scope's fitted models
  (`data/derived/models/<scope>.json`, `fragmenta.models/v1`) and `frontend/src/engine/learned.ts`
  walks them, exactly for the tree models and to a relative 1e-12 for the network and the kernel, held
  by fixtures of the original models at 116 blasts. A new App tab, What if, recomputes every arm on a
  changed design; the Benchmark page re-scores the published hold-out in the browser.
- The five documentation pages are rewritten from the artifacts (Introduction, Methodology,
  Implementation, Experiments, Benchmark), every corpus number read from the committed files, with
  Crossref-verified citations scoped per section.
- Every diagram sizes itself from its text, with notes below the drawing; the architecture drawings are
  generated from the artifacts in both languages.
- The footer fits one row at every tested width.

### Fixed

- The release gate never read the benchmark artifact, the file the verdict comes from; it now checks its
  digest against its own and the index's, its corpus digest, and non-finite tokens.
- The deploy workflow described an artifact check that did not exist; it now runs the release gate
  (`scripts/check_artifacts.py`) on the engine and numpy only, before building.
- The kill criterion's history is stated as it happened: written as a margin over the null, its
  positivity half added after the first run declared success for an arm worse than a constant.
- The Methodology page said the two papers disagree on four rows; they disagree on five, and the
  recomputation matches the 2010 figure on four.
- Overlays: a strike-through crossed the protocol figure's text, and an arrow crossed a box in the web
  flow drawing; the browser gate now also tests every drawn line and path against every text.
- The What if tab's variant chart overprinted its labels; variants are drawn as labelled rows.
- Adjacent citations rendered run together, "(Hudaverdi et al. 2010)(Amoako et al. 2022)", in 25 places
  over the five pages, because JSX drops whitespace that holds a newline; the browser gate now fails on
  two citations with nothing between them.
- The footer left a "·" alone before its gap (shared shell defect 14: the shell pushes the version
  right with an auto margin and keeps the separator before it on the left); hidden by an override, and
  the footer check now fails on any separator that is not between two items on its row.
- The browser gate reports why a request failed, not only which one.
- The App's model comparison listed the classical distribution, the three-parameter distribution and
  the two-branch crush zone as rows of their own, with the classical mean size's exact scores: four
  rows that read as four models agreeing. They reuse that mean size and add only a curve shape, so they
  are now one sentence under its row (`sharesMeanSizeWith` in the arm catalogue, as the engine's
  `shares_mean_size_with`); a parity test checks on every committed case that they predict the same
  mean size and score the same, and the browser gate fails on two comparison rows with identical scores.
- The comparison table was 41 px wider than its column at 1600x900 and cut its last column; the tier
  badge now sits under the model name and the headers wrap. The gate fails on any table wider than its
  container outside a declared scroller.
- The App's tab strip was squeezed on the Predict tab (28 of its 32 px shown, the active tab cut):
  the shell's tab list hides vertical overflow, which lets a flex column shrink it under a tall panel.
  It keeps its height now, and the gate fails on any tab strip whose content is cut.
- Lint on the Python 3.11 target (a nested-quote f-string), and the CI step that claimed to install the
  engine.

### Documentation

- The `docs/` wiki rebuilt to ADR-0056: methods (seven pages), protocols (four), data and the data
  contract (four), a relevance page (the role, decision, limits and evidence of every tool), generated
  results (six), architecture (five, including portable models), frameworks (ten nodes, each with
  installation, usage and applying pages, and four runnable Python examples), cases, and five guides.
- Numbers that move with a bake are generated: `scripts/build_docs_results.py` renders the results
  pages and fills `<!-- facts:... -->` blocks in hand-written pages and this README; tests run it, the
  drawing generator and the four examples in check mode.

### Not repeated

- The cross-platform determinism measurement (worst relative difference 2.7e-08 between Windows and
  Linux) was made at 0.04 and has not been repeated for this release.

## [0.04.006] - 2026-10-04

### Fixed

- The published regression's leave-one-site-out score was presented as transfer to an unseen site.
  Hudaverdi et al. fitted its coefficients on these same 97 blasts, so its 0.802 is its in-sample fit
  (0.8018 over all 97); refitted without each site, the same form scores -4.075. The README, the
  Introduction, the Benchmark and two guides now say that only the classical mean-size equation
  (0.311) holds up on a site it has never seen, and that the regression's out-of-sample evidence is
  the source papers' own hold-outs (0.854 and 0.827 on 13 and 12 blasts from the same sites). The
  regression is marked in sample wherever the cross-site result is shown, and is drawn dashed, as a
  reference, in the protocol chart. No number changed and nothing was re-baked; the engine's verdict
  list, which makes the same claim, is tracked in `blastfrag`. (#22)

## [0.04.005] - 2026-09-26

### Changed

- The engine is consumed from PyPI: `blastfrag==0.2.2` replaces the git tag pin (hard rule 0; the trusted publisher
  exists since 2026-09-26). The sixteen cases and the benchmark were re-baked under it: every number is identical
  (`scripts/compare_bakes.py`, worst relative error 0), only the provenance fields moved (engine 0.02.002, digests).

### Fixed

- `compare_bakes.py` wrote the per-case manifests into the canonical `data/derived/manifests` while baking into its
  sandbox, because the pipeline resolved the manifest path from a module constant instead of the bake root. The
  manifest now lives under the root it was baked in, and a sandbox comparison leaves the working tree untouched.

## [0.04.004] - 2026-09-26

### Fixed

- The derived artifacts are regenerated by the pipeline (engine `blastfrag` at the pinned
  `v0.02.000`, pipeline `0.04.004`), so their `app_version` and digests are the pipeline's own again.
  The 0.04.003 release had rewritten `app_version` in the committed artifacts by text substitution
  instead of regenerating them; the numbers were unchanged, the provenance fields were not the
  pipeline's. `data-pipeline/run.py` reproduces this tree byte for byte.

## [0.04.003] - 2026-09-26

### Fixed

- The document declares the language the interface shows (shell known defect 4, caos-app-shell
  0.6.x): a `DocumentLanguage` component above the routes writes `document.documentElement.lang`
  from the shell's language store, so a Spanish page is read, indexed and translated as Spanish. It
  is removed when a shell release writes the language itself.
- A favicon. The browser gate no longer exempts it, and a first visit no longer logs a 404.

### Changed

- The browser gate checks the document language, and runs on the installed Chrome when
  `GATE_CHANNEL=chrome` (machines without Playwright's pinned build). It leaves CI for the deploy,
  the one place a failure can stop a broken site from being published (ADR-0074 rule 6); a develop
  push is validated locally.

## [0.04.002] - 2026-09-19

### Changed

- The App (EN and ES), the page description, the pipeline, the docs wiki and a test comment no
  longer use the word "honest"; each passage says what it means. The leave-one-site-out label reads
  "an unseen site in every fold" ("un sitio no visto en cada partición"), the Introduction section
  is "Scope" ("Alcance"), the description names the statistic (variance explained, not squared
  correlation), and the controls are the cases to read when judging whether the refusals are right.
- The shared shell's callout style keeps its internal name; it is never rendered as text.
- Artifacts re-baked at 0.04.002: only `app_version` and each file's digest change; every number is
  identical.

## [0.04.001] - 2026-09-11

### Fixed

- The accent guard could not see TEMPLATE LITERALS, which is where a product puts the Spanish that
  carries numbers. Widening it turned up **70 unaccented words across five files**, 57 of them in
  the architecture modal, a whole user-facing surface that had passed every previous run because
  its content is written as backtick strings.
- The geometry table printed `check.quantity.replace(/_/g, ' ')`, so `bench_height_m` read as
  "bench height" under a Spanish heading. Turning underscores into spaces made an identifier look
  like prose and hid that it had never been translated. The quantities and the control names have
  labels now, and the ranges read "4.5 a 5 m" rather than "4.5 to 5 m".

### Changed

- The guard builds one pattern per string delimiter instead of one alternation carrying a
  backreference. The first attempt at adding backticks used a three-delimiter character class and
  hung the guard outright on catastrophic backtracking, which is a worse failure than the blind spot
  it was fixing.

## [0.04.000] - 2026-09-11

Felipe: the Bench tab is a block image without any information. It was, and for two reasons at once.

### Fixed

- **The holes were drawn inside an opaque box.** Every charge column and every stemming plug sits
  inside the rock by construction, because that is where a blasthole is, and the bench was rendered
  solid. All 36 of them existed, the renderer counted 18 holes and said so on the element, and not
  one pixel reached the screen. The bench is translucent now, with `depthWrite` off so the columns
  behind it are not discarded before blending, and its edges are drawn so the block keeps a
  silhouette.
- **The rock took its colour from a TEXT token**, `--color-fg-subtle`, which is near-black in the
  light theme, so the bench rendered as a dark slab on a white page. It is a neutral border token
  now, which also keeps it clear of the accent blue and the warn amber that mark charge and stemming.
- The free face was tinted at 0.18 opacity and invisible, so the block had no orientation. It is
  outlined as well as tinted.
- The columns were drawn true to scale. A 165 mm hole in a 12 m bench is 1.4% of the height, which
  antialiasing eats, so they are drawn thicker than life and the real diameter is printed beside the
  view. Exaggerating a dimension to make it visible is fine; doing it silently is not.
- The camera framed the block at about a third of the canvas.
- The whole component was English. The button, the dimension line, the disclaimer and the legend all
  read in the page's language now.

### Added

- **The dimensions are on the drawing**, in a colour-keyed legend: charge length and mass, stemming,
  free face, burden by spacing, bench height and hole diameter. They started as text sprites in the
  3D scene and that was wrong: the reader can orbit, and every placement that read well at the
  opening angle collided with something at another. A legend in a fixed corner cannot collide, and
  being HTML it goes through the normal translation path, which text painted into a canvas never
  does.
- `data-bench-holes-visible`, a raycast from the camera to each charge that reports how many are
  actually reachable by eye, and a gate assertion on it.

### The instrument the gate needed

The existing check read the declared hole count and passed while the tab was blank. Three pixel
heuristics were tried against the broken view and every one measured something adjacent to the
question:

| attempt | on the broken view |
|---|---|
| count distinct colours | 90 colours, passed: a shaded grey box has plenty |
| classify pixels by colour | passed in dark: the palette's blues sit close together |
| count transitions along a scanline | 59 against 56, passed: it was counting the dimension lines |

The raycast separates them exactly, 18 visible against 0, in both themes and at every size, because
it asks the scene the question the reader is asking.

## [0.03.002] - 2026-09-10

### Fixed

- Two things on the App route were still English while the page was Spanish, and both were English
  for the same reason: they were not where a translation pass looks.
  - The parity plot's axis labels and its null-model marker are painted INTO the canvas, so no
    amount of reading the JSX would have found them.
  - `expected_band` was the one user-facing field in the artifact that was a bare string rather than
    a bilingual record, so a Spanish label sat above an English value. It is `{en, es}` now. The
    formulaic bands compose their Spanish from the coarseness word and the range; anything that is
    not formulaic RAISES at bake time unless its Spanish is written out, so the next band cannot
    ship in English by default.

The contract-mirror test caught the new language map on its first run, which is what it is for.

## [0.03.001] - 2026-09-10

### Fixed

- The instrument floor in the browser gate was set at 0.26 from one machine and failed on the CI
  runner at 0.257: the same build at the same viewport, a couple of pixels of difference in text
  metrics on another operating system, and the pane is that much shorter. It is 0.25 now, which
  still sits above the 0.219 this route measured before 0.03.000, so a regression to the old layout
  fails it. A threshold with no headroom measures the runner rather than the thing it is checking,
  which is the same lesson the bake's numeric tolerance taught earlier today.

## [0.03.000] - 2026-09-10

The App route did not follow the frontend ADRs. Felipe said so about the left rail, and an audit
against the quantified floors found the rail was the visible part of a layout that never composed
the shared shell at all.

### Changed

- Every route now composes the shell's own containers. The doc routes are `.page-body prose` and the
  App route is `.page-body wide`, instead of the product's own `.fr-prose { max-width: 78ch }` root
  and a bare `.fr-layout`. Picking a width the shell already owns is the divergence ADR-0017 section
  1.3 bans by name, and it is why nothing else about the sizing worked.
- The App route runs in the shell's `fixed` mode, so it is locked to the viewport and the rail can be
  bounded at all. Measured before: the rail was **1717px tall in an 800px viewport**, so 917px of
  controls sat below the fold on first paint. It now ends at 668px of 800.
- The case control is a `select` with one optgroup per category instead of sixteen chips under six
  headings (ADR-0071 rule 7).
- The rail is SPLIT rather than scrolled (rule 6): the case and model selectors are always visible
  because they steer every tab, and the case description and the provenance take turns in a pane
  below them.
- The full arm ranking moved out of the instrument's stage and in beside the score panel, which is
  the same question it answers. While it was in the stage it took 520 of the stage's 620 pixels and
  left the parity plot 58.
- The footer is one line again, as ADR-0016 section 2 asks. It had grown to 116px, and on a route
  locked to the viewport that is 13% of a 900px screen taken from the instrument permanently.
- The focus route's chart fills its stage: 747px square at 1600x900 where it was 640px.

### Fixed

- The chart measured its own canvas to choose its size, which is circular: the canvas then set that
  size as the container's height. The number never moved off 520px at any viewport from 1280 to
  2560. The measured host is out of flow now, and the chart scales with the window.
- The per-tab error boundary was a plain `<div>`, which is `display: block` with `min-height: auto`,
  and that one element broke the height chain the whole App route depends on.
- The layout was language-dependent: the Spanish footer wrapped an extra line and the Spanish
  readout hint wrapped, and between them the instrument measured 0.257 of the viewport in Spanish
  against 0.280 in English. The same screen gives the picture the same space in both languages now.
- The browser gate counted the distinct row positions of every `[role="tab"]` on the page, so adding
  a second tablist in the rail made it report that the tab strip had wrapped onto two rows when both
  strips were on one. It counts per tablist now.

### Known deviation, measured rather than hidden

ADR-0071 rule 8 asks the instrument to occupy at least **0.50** of the viewport on an App route.
This product reaches **0.28** at 1600x900 and **0.36** at 2560x1440, and cannot reach 0.50: the
instrument is a parity plot, which has to be square, and a square's area is capped by the pane
HEIGHT. At 1600x900 the pane is about 680px after the header, footer, tab strip and padding, so the
largest honest square is about 0.32 of the screen. 0.50 would need a side of 848px in a 680px pane.
Closing it means changing which chart lands on the App route, which is a product decision rather
than a layout fix. The gate asserts the achievable floor and names the shortfall.

## [0.02.002] - 2026-09-10

### Fixed

- Two words in the Spanish strings written for 0.02.001 were themselves unaccented, "puntua" in the
  verdict and "grafico" in a chart hint. Both are on the accent guard's list now, which is how that
  list is meant to grow: an entry earns its place by having shipped wrong once.

## [0.02.001] - 2026-09-10

### Fixed

- The verdict, which is the single most important sentence this product prints, was rendering in
  English to Spanish readers. The engine writes one English sentence and that stays the canonical
  record in the artifact, shown verbatim so the page and the file can never disagree; the Spanish is
  now composed in the product from the same structured fields, so it derives from the numbers rather
  than from prose and the two cannot drift apart.
- All three chart hints were hardcoded English, so a Spanish reader was told in English how to use
  the only interactive element on the page.
- The browser gate was setting `caos-lang` and `caos-theme` with hyphens. The shell stores them as
  `caos.lang` and `caos.theme`, so every run the gate labelled "es" was rendering English and it was
  reporting passing checks in a language it had never displayed. The keys are right now, and the
  gate ASSERTS the page came back in the language and theme it asked for rather than assuming it.
- The last tick on the collapse chart was clipped by the plot edge; the x scale is widened past the
  data so an end label has room.
- `best_learned_is_positive` was in every benchmark artifact and in no TypeScript interface.

### Added

- A test that walks every shipped artifact and fails on any field name the contract mirror never
  mentions. The comment in the pipeline claimed the web build fails on contract drift; it does not
  and cannot, because TypeScript is structural and an undeclared field type-checks perfectly while
  being invisible to the app. That comment is corrected and the check now exists. Confirmed by
  deleting a field from the mirror and watching the test name it.

## [0.02.000] - 2026-09-10

### Added

- The Benchmark page opens with the finding as a picture. One line per model across the three
  protocols puts the collapse on a slope: the fitted arms fall off a cliff at the third column, the
  two with fixed coefficients do not, and the null sits flat underneath. A table asked the reader to
  do that subtraction themselves.
- Line charts take a legend whose entries solo a series on click, dimming the rest rather than
  hiding them so the context stays. Past about four lines a hover readout is not enough.
- Line charts take pinned x ticks. Without them uPlot fills a categorical axis with its own ticks,
  every one of which rounds to the same label, and the axis reads as the same two words printed
  twenty times. It did.

### Fixed

- Two arms had no entry in the interface's arm catalogue and rendered as bare slugs beside properly
  named models: `svr-poly`, the polynomial kernel a second study chose and then reported as its own
  worst model, and `oracle`, the ceiling that proves the scoring harness is wired correctly. Both
  are described now, in both languages, and a test asserts that every arm in every shipped artifact
  has a catalogue entry.
- The parity plot is drawn at 520px rather than 340px, so the square uses the panel it sits in.
- `artifacts.ts` guards `import.meta.env`, which the bundler injects and plain Node does not have.
  That is what makes the module importable from the tests that now read its catalogue.

## [0.01.003] - 2026-09-10

### Fixed

- Every artifact URL was relative, so on any route but the landing page the app fetched its data
  from under that route and got a 404. GitHub Pages serves a route as a directory and redirects
  `/benchmark` to `/benchmark/`, which puts a path segment in the page's base URL, and
  `data/benchmark.json` then resolves to `/benchmark/data/benchmark.json`. A local preview server
  does not redirect, so the base URL stays at the root, the same code works, and the bug exists only
  in production. The paths are root-absolute now.

### Changed

- The browser gate visits both `/route` and `/route/`, because the trailing-slash form is the one
  the host actually serves and it is the only form in which the bug above is visible. It also checks
  the status of every response and, for an artifact URL, that what came back is JSON rather than the
  single-page fallback with a 200. Confirmed by reverting the fix: the gate fails on four routes,
  then passes when it is restored. 192 checks.
- The deploy workflow runs the browser gate against the artifact it is about to publish. Publishing
  a site that does not render is worse than not publishing, because it looks deployed.
- A unit test asserts the loader paths start with a slash, read from the source, because the
  behaviour needs the host to reproduce and the source does not.

## [0.01.002] - 2026-09-10

### Fixed

- The deployed site rendered a completely blank page on every route, and had done since it was
  first published. Two copies of react-router were installed: the shell declares a peer dependency
  on `react-router` and npm hoisted 8.3.1 to satisfy it, while `react-router-dom` 7.18.3 pinned its
  own nested 7.18.3. Two module instances mean two React contexts, so the shell's `useLocation` saw
  no Router and every route threw before painting a character. The app now depends on
  `react-router` directly and imports from it, which is what react-router 7 expects anyway, and
  there is exactly one copy.
- A chart handed uPlot `hooks.draw: undefined` when it had no zero line to draw. uPlot copies the
  keys it finds straight onto its hook table, so `draw` existed holding undefined and the next
  `fire('draw')` called `.forEach` on it. That took the Experiments route and the Explain and Decide
  tabs to a blank page. The key is now omitted rather than set to undefined.

### Added

- `frontend/gates/browser-gate.mjs`, run in CI against the built site: every route, six workbench
  tabs, three viewports, both themes, both languages. It asserts no console error, no horizontal
  overflow, no panel in its error boundary, a tab strip that has not wrapped, an idle page at rest,
  and that every chart DECLARES what it drew with a non-zero count. 156 checks.
- Charts declare their own content on the element, `data-chart` and `data-chart-*`, the way the 3D
  bench already declared its hole count. Sampling pixels cannot tell an empty canvas from a canvas
  that never mounted; a renderer saying what it drew can.
- Per-panel and per-tab error boundaries. One panel that throws now keeps its heading and prints
  what went wrong, and the rest of the tab stays usable, instead of unmounting the route into a
  white screen that is indistinguishable from a page that chose to show nothing.

## [0.01.001] - 2026-09-10

### Fixed

- The whole Spanish surface was shipping unaccented while the product's own navigation read
  "Introduccion" correctly, so the two halves of the same page disagreed. To a Spanish reader that
  is not a typo: "campana" is a bell, not a campaign, and "tamano" is not a word. Every Spanish
  string on every route and in the case registry now carries its accents, decided one occurrence at
  a time where the unaccented form is also a real word, which "mas", "esta", "si" and "solo" all are.
- The claim that re-running the bake produces byte-identical artifacts was true within one
  environment and false across machines, and it was written in six places including the App. Two
  builds of the same pinned numpy reduce a dot product in a different order, and no version pin
  removes that. Measured across all sixteen cases between Windows and Linux, the worst difference is
  2.7e-08 relative and the one case where every arm abstains is byte-identical. All six statements
  now say what was measured, and the cross-environment gate compares numbers against a named
  tolerance instead of comparing hashes.
- The heavy requirements carried version RANGES, so a bake on another machine installed different
  libraries and produced different numbers with every gate still green. Pinned exactly, with both
  workflows on the Python the canonical bake ran on.
- Every file the pipeline writes now goes through one writer that fixes the line ending at LF.
  `Path.write_text` translates newlines on Windows, so the same bake wrote the same numbers into
  files whose bytes differed by platform, and the byte size the manifest declared was wrong on one
  of them.
- The base-integrity guard meant to reject a real `.env` also matched `.env.example`, so it failed on
  the file the conventions require the repo to carry.

### Added

- `scripts/compare_bakes.py`, which re-bakes into a sandbox and reports the worst relative
  difference with its JSON path and its arm, so a reproducibility failure says how far off rather
  than only that two hashes differ.
- `scripts/check_guards.py` and `scripts/check_spanish_accents.py`, both runnable before pushing,
  both with tests that feed them the cases they exist to catch.

## [0.01.000] - 2026-09-10

### Added

- Sixteen cases across six categories, each stating in both languages why it is in the matrix, with
  eight variants apiece over families a blast engineer actually moves.
- Four controls, each attached only to the cases that can trigger it: a geometry negative control
  where six blasts have no publishable scale, a degenerate negative control where six designs have
  no charge column, an extrapolation control on five out-of-envelope field blasts, and a positive
  control whose truth a known model recovers at zero error.
- The nine-stage offline bake, none of them a no-op, ending in a release gate that re-reads what was
  written, re-checks every hash and fails on a single unexplained abstention.
- Leakage as a bake-time assertion: every learned model shown on a real campaign was trained on the
  corpus minus that campaign, and the bake fails if the case's own blasts are in its training rows.
- The web surface: six routes, a full-screen focus route outside the shell, a workbench with six
  tabs grouped by question, twelve interactive views, EN and ES, light and dark, and the in-app
  architecture modal with five hand-authored theme-aware SVGs.
- A TypeScript reimplementation of the closed-form models so the workbench is live, gated by 15
  parity checks against the baked numbers.

### Fixed

- Non-finite floats reaching the artifacts. Python writes `NaN` into JSON without complaint and no
  browser can parse it, so one of them anywhere made a whole artifact unreadable and the symptom
  would have been a blank page. Found by the parity gate on its first run. Now: they serialise as
  null, the writer raises rather than emitting invalid JSON, and the release gate greps for them.
