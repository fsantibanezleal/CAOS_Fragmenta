# Software design document: Fragmenta

ADR-0075 asks for this document before the code. **For everything up to 0.05.001 it was written afterwards, on
2026-10-05**, from the code, the tests, the plan and the research dossiers that preceded them, and it says so:
each retroactive requirement in `features/` names the test or gate that already held it, and its convergence
was checked by running it. The units of the 2026-10-05 gap cycle (`features/benchmark-0-4/`,
`features/non-circularity/`, `features/hygiene/`, `features/workbench-on-the-base/`,
`features/response-surface/`) were designed here before their code. **Release 0.08.000 (shell 0.15.0, template
0.08.002) was designed from its sizing and its contract catalog before its units were built; this document and its
feature folder `features/base-0-08/` were completed after them, on 2026-10-18, from the code, the tests, the catalog
and the measurements, and say so where it matters.** Release 0.09.000 (shell 0.18.0, template 0.10.000) was planned before its
units in CAOS_MANAGE `plans/fragmenta/plan.md` section 11 (every dependency at its current release, the charts on the shell's
`UPlotChart`, the notebooks and the README by areas); the base changes it needed were made in the shell first (0.17.0, 0.18.0). The engine 0.5.0 integration (`features/engine-0-5/`) was specified on 2026-12-06 from a written brief and the entry review of that day:
its requirements were fixed before its code, and its gates and plants were written with the code. The science is designed in the engine's own SDD
(`docs/design/SDD.md` in CAOS_BlastFrag). The engine 0.10.0 integration (`features/engine-0-10/`, release 0.14.000), the two published models fitted on sieved blasts and the report on five external sites, was specified on 2026-12-22 before its code. The engine 0.11.0 integration (`features/engine-0-11/`, release 0.15.000), the report of every benchmark arm on the five external sites whose fines were counted, was specified on 2026-12-23 before its code. The browser port of those two models and the Design group's sub-tab that runs them (`features/published-sieved-models/`, unit P2a of release 0.14.000) were specified on the same day, before their code. The drawings, labels, readouts and method names of the app (`features/legible-drawings/`, release 0.15.000) were specified on 2026-12-23 before their code. How the product's own methods did at five quarries whose fines were counted (`features/external-quarries/`, unit P2 of release 0.15.000), on the Benchmark page and beside the Design answers, was specified on 2026-12-23 before its code. The engine 0.12.0 integration (`features/engine-0-12/`) and the next blast of a mine (`features/next-blast/`), both of release 0.16.000, were specified on 2026-12-24, after the stage, the browser port and the view were written and before their tests, the Methodology part and the Benchmark section. The engine 0.13.0 integration and the next blast of a mine that measures only the percent under one size (`features/share-passing/`), both of release 0.17.000, were specified on 2026-12-25 before their code. The engine 0.14.0 integration and the whole size curve of the next blast (`features/size-curve/`), both of release 0.18.000, were specified on 2026-12-25, after a trial of the port and of the view and before their integration. The layout of this area is in [`README.md`](README.md).

## Problem and non-goals

Fragmenta answers what a prediction of the mean fragment size `x50` of a bench blast is worth at a mine the model
has not seen. It runs the published predictors, from the 1973 classical equation to the 2025 stacking ensemble,
over sixteen cases built on 97 published bench blasts, and scores them under the protocol the literature reports
and under protocols that hold out whole campaigns, beside two interval methods of the literature and two methods of its own
(a partially pooled rock factor and a site-centred residual learner), each judged by a criterion declared before it was run. The reader is a blast engineer deciding how far to trust a
prediction, or a researcher comparing a predictor on this corpus.

Non-goals, each something a reader could reasonably assume:

- **A mechanistic blast simulator**: no discrete-element, grain-based or hybrid stress model.
- **A production design tool**: no predictor here is validated for a new mine; with ten sites no arm fitted
  without the corpus has a site-resampled interval above zero.
- **A validated distribution shape**: the corpus prints no size distribution. The whole size curve (BS-9) was tested against the measured
  curves of other mines, and the shapes were not scored on them.
- **Timing physics**: the initiation sequence of the bench view (the Design group) is drawn and enters no
  prediction; the timing factor of the modified classical model is a scalar.
- **Flyrock, vibration, comminution**: none is modelled; the crusher comparison (Distribution, "Against a
  target") is a labelled proxy.
- **A package**: the product declares none (ADR-0057); the engine is `blastfrag` on PyPI, pinned exactly.

## Executive brief

The executive view of the Introduction is data, kept apart from this document. One file frames the problem space of
blast fragmentation for a decision maker, in English and Spanish, with a linked source for every figure and claim.
It was written from the problem-context research before the view was built, is valid against the shell's
`executive.schema.json` 2.1.0, and is rendered by the shell as the first view of the Introduction, where the product
lands. This document names the file and restates nothing of it.

Data file: content/executive.json

## Research basis

Done before the plan, and kept here so a reader can re-check it (ADR-0075). The research is five dossiers on the
method survey, the datasets, the pipelines, the validation and the visualization (2026-09-09), and one on the problem
context of the executive view (2026-10-16); this table is their decisions claim by claim, each with its source. A
figure stated here was read at its source or measured on the shipped data in the dossier that records it.

| decision | what the research found | source |
|---|---|---|
| The classical rung is the Kuznetsov mean size with the Cunningham strength factor, exponent 19/30 on the relative weight strength | Two published forms of the factor disagree (19/30 and 19/20); back-solving the rock factor from the published Kuz-Ram column with 19/30 and a relative weight strength of 100 returns a value near constant within each site, within 0.6% to 3% | Hudaverdi, Kulatilake and Kuzu 2010, https://doi.org/10.1002/nag.957; Amoako, Jha and Zhong 2022, https://doi.org/10.3390/mining2020013 |
| The rock factor ships as three named schemes side by side, never one | The two published Lilly rating tables differ in the strength term (0.05 UCS against UCS/3 or UCS/5), which moves the factor by up to 0.85 on the same rock | Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957; Babaeian et al. 2019, https://doi.org/10.1016/j.jrmge.2018.11.006 |
| The size distribution ships Rosin-Rammler, Swebrec and a two-branch crush-zone composition, with Swebrec not presented as strictly better | Swebrec has three parameters and fixes both tails, and a 24-blast bauxite site fitted Rosin-Rammler closer to image analysis than Swebrec | Ouchterlony 2005, https://doi.org/10.1179/037178405x44539; Babaeian et al. 2019, https://doi.org/10.1016/j.jrmge.2018.11.006 |
| The timing factor is a user-set scalar on the mean size, and the initiation sequence of the bench view is drawn and enters no prediction | The functional forms of the timing factor and the crush-zone branch constants are not printed in the source held; only the aggregate inter-hole delay moves the number | Amoako et al. 2022, https://doi.org/10.3390/mining2020013 |
| The statistical rung is the group discriminant and the two group regressions, entered as published | 97 blasts split into 35 (high modulus) and 62 (low modulus) by clustering; the modulus is the dominant discriminator | Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957; Kulatilake, Hudaverdi and Wu 2012, https://doi.org/10.1007/s10706-012-9496-3 |
| The back-propagation network is 7-N-1, Levenberg-Marquardt, one per group, with the width swept from 6 to 15 and 8 simulations per width | The source fully specifies it, with optima N = 9 for group 1 and N = 7 for group 2 | Kulatilake et al. 2012, https://doi.org/10.1007/s10706-012-9496-3 |
| Support vector regression ships with both published kernels | The two studies on the same 97 blasts reach opposite kernel conclusions (rbf with C = 5.25 and epsilon = 0.04; polynomial of degree 5 with C = 1) | Amoako et al. 2022, https://doi.org/10.3390/mining2020013; Sui et al. 2025, https://doi.org/10.3390/app15031254 |
| The ensemble is random forest and XGBoost under a linear meta-learner, as published | The published split is random 80/20 and reports a variance explained of 0.943; cross-validation was tried and removed by the authors | Sui et al. 2025, https://doi.org/10.3390/app15031254 |
| The corpus is the 97 published blasts at ten sites, checked against the source's own descriptive statistics at ingest | Five transcription defects were found in a vault copy (two on the regression target) by comparing every cell with the paper's tables | Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957 |
| Absolute geometry is reconstructed for 91 of the 97 blasts, and the six Miami blasts abstain on every arm that needs a volume or a charge | The site narratives give a diameter for eight of ten sites; the Murgul narrative constraints (three) are reproduced exactly by one rule; Soma carries one recorded burden conflict | Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957 |
| Every figure carries the name of its statistic; the Pearson r2 and the variance explained about the identity line are never written as a bare R2 | On the published 12-blast hold-out the Kuz-Ram parity fit is 0.5698 (the paper reports 0.5697) while its variance explained about the identity line is 0.2318 | Kulatilake et al. 2012, https://doi.org/10.1007/s10706-012-9496-3 |
| Every learned arm is scored under three protocols (random, deduplicated random, held out by site), and the held-out-by-site score leads | 17 of the 97 rows duplicate another row's feature vector (7 vectors), a hold-out blast (En13) has the inputs of a training blast (En4), and one blast (Rc1) sits in both sets; a random split places duplicates on both sides | Kulatilake et al. 2012, https://doi.org/10.1007/s10706-012-9496-3; Sui et al. 2025, https://doi.org/10.3390/app15031254 |
| The resampling unit of an interval is the site under the grouped protocol | Cross-validation that ignores dependence in the data can seriously underestimate prediction error | Roberts et al. 2017, https://doi.org/10.1111/ecog.02881 |
| Five field blasts from a granite mine are a third hold-out, stamped as an extrapolation | Their modulus (5.6 GPa) is below the training minimum (9.57 GPa); the values are numeric facts from an open-access article | Sui et al. 2025, https://doi.org/10.3390/app15031254 |
| The executive view states that concentrators take 53.2 percent of the electricity of Chilean copper mining in 2023, with the unit electricity per tonne of fine copper up 113.9 percent from 2001 to 2023 | The report prints 53.2 percent in its section 4.2 and in its own totals (a misprint of 55.2 elsewhere in the report was corrected in the executive review) | Cochilco 2024, https://www.cochilco.cl/web/download/816/2024/13426/informe-de-consumo-de-energia-al-2023.pdf |
| Drilling and blasting are 12 to 15 percent of total mining costs while downstream gains are reported by the plant | Integrated blasting and comminution programmes report about 5 to 20 percent higher concentrator throughput at many operations | AusIMM 2008, https://onemine.org/documents/the-use-of-electronic-detonators-as-a-key-to-reducing-overall-mining-costs; Esen et al. 2007, https://ausimm.com/publications/conference-proceedings/explo-2007/integration-and-optimisation-of-blasting-and-comminution-processes |
| The post-blast Bond work index falls as the specific charge rises, so the effect on the plant depends on the site | Seven blasts of a limestone quarry, 0.33 to 0.49 kilograms per cubic metre and 7.8 to 13.8 kilowatt-hours per tonne; the study states the index decreased as the charge increased | Ongen 2025, https://www.irsm.cas.cz/materialy/acta_content/2025_doi/Ongen_AGG_2025_0005.pdf |
| The mine and the plant run on separate budgets and indicators, so the decision is taken without the downstream value | The abstract states that the separate indicators often reduce each other's output | Cebrian and Carrasco 2014, https://www.onemine.org/documents/mining-and-fragmentation-proposal-for-a-more-efficient-mine-management |
| Learned predictors are tested here on whole held-out sites, because the published ones are single-site | The abstracts of the learned-predictor studies do not say that a whole mine was held out | Chen et al. 2025, https://doi.org/10.1007/s00521-025-11321-3; Gebretsadik et al. 2024, https://doi.org/10.1007/s42452-024-05888-0 |
| The rock factor of each site is partially pooled toward a line in the Young modulus, with the two spreads integrated on a declared grid and no sampler | Given the spread between sites and the scatter inside a site, every conditional of the model is Gaussian, so two numbers are integrated, on an 81 by 81 log-spaced grid; a half-normal prior is the weakly informative choice for a between-group spread with few groups; the engine checks the grid against brute force, a refined grid and a direct integral | Gelman 2006, https://doi.org/10.1214/06-BA117A; Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957 |
| An arm that returns an interval is scored by the share of held-out blasts inside it, its mean log width and the continuous ranked probability score | The score is strictly proper and has a closed form for a mixture of Gaussians, so the pooled arm is scored on the whole predictive distribution and not on one quantile | Gneiting and Raftery 2007, https://doi.org/10.1198/016214506000001437 |
| The site-centred residual learner is a boosted correction of six inputs centred on their own site, with the sign of each input taken from the Kuznetsov equation | The modulus takes one value per site, so a learner that splits on it holds a site label; centring removes the site level, and the signs follow from the equation at a fixed hole diameter | Friedman 2001, https://doi.org/10.1214/aos/1013203451; Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957 |
| Gaussian process regression ships with five kernels, chosen by cross-validation grouped by site inside the training rows | A published comparison of five kernels on blast fragmentation; the split the source used is not stated on the pages held, so the arm does not claim to reproduce its numbers | Gao et al. 2018, https://doi.org/10.1007/s00366-017-0544-8 |
| Quantile boosting ships at the levels 0.05, 0.5 and 0.95 with the quantile loss | The loss is the check function of quantile regression; the published method used LightGBM, and this arm replicates the method with scikit-learn's boosting so no compiled dependency is added | Koenker and Bassett 1978, https://doi.org/10.2307/1913643 |
| The interval of a shrunk anchor is a Student-t with real degrees of freedom from the variance components, not a normal one | A level and two residual variances estimated from nine campaigns carry few degrees of freedom, and the Welch-Satterthwaite combination of the components gives them as a real number, so the interval widens where the estimate is thin | Satterthwaite 1946, https://doi.org/10.2307/3002019 |
| The weights of the mine hypotheses are learned by expectation maximisation over the mines | Each round computes how probable every hypothesis is at every mine and takes the average as the new weights, which never lowers the likelihood; the four scales stay uncertain and no single spread is fitted | Dempster, Laird and Rubin 1977, https://doi.org/10.1111/j.2517-6161.1977.tb01600.x |
| The slope every mine shares is on the design part of the Kuznetsov equation, and not on the powder factor alone | The equation joins the powder factor and the charge of a hole in one term, so one slope covers patterns of any scale | Kuznetsov 1973, https://doi.org/10.1007/BF02506177 |
| A percent under one size becomes a mean size on the Rosin-Rammler line with one spread, the mean of other mines, and the spread's own variance widens the answer | The line has two unknowns and the mine prints one number; what the second one varies between and within mines is measured on the curves other mines print, and it costs nothing at half the pile and most near 100 percent | Rosin and Rammler 1933, as used by the Kuz-Ram model (Amoako et al. 2022, https://doi.org/10.3390/mining2020013) |
| A size curve is the mean size and two spreads, one over it and one under it, each between the mean of other mines and the mean of the mine's measured curves; a missing length of the pattern is filled from usual proportions and named | The curves that image analysis draws bend at the mean size, and mines differ twice as much in the fines as in the blocks, so one spread for both loses what the first measured curve teaches; a random function with a full covariance over the percents scored the same and was dropped for the simpler form | Rosin and Rammler 1933, as used by the Kuz-Ram model (Amoako et al. 2022, https://doi.org/10.3390/mining2020013) |
| The simple rule, a rock factor solved from the measured blasts with the mean shape of their curves, stands beside the size curve wherever the method answers | At four quarries that sieved their fines (Barap, Vandle, Langasen and El Aljibe, 26 blasts, one or two measured curves) the sizes of the rule came closer than those of the method, an error of 0.197 against 0.234 in the logarithm of the size, because the spreads of a mine are drawn towards those of mines that photograph their piles. As a distribution it scored 0.141 against 0.163 with the scatter of the other quarries, and 0.159, level, with that of mines that photograph | Ouchterlony et al. 2017, https://doi.org/10.1007/s00603-016-1094-x; Segarra et al. 2018, https://doi.org/10.1007/s00603-018-1470-9; Sanchidrian et al. 2022, https://doi.org/10.1007/s00603-022-02856-1 |
| Requirements are written in EARS form, each with its gate | The five EARS patterns used in the requirements files | Mavin et al. 2009, https://doi.org/10.1109/RE.2009.9 |

Choices with no source because they are the product's own: the kill criterion (the learned tier generalises across
sites only if the best learned arm's variance explained held out by site is positive and at least 0.10 above the
null's, declared and hash-pinned in the engine before the run), the criteria of the two proposed methods (declared as
data in the engine before their first scored run, pinned by the SHA-256 digests `7985d3a9ff3a8ab737a8b40147613d0869db408641efef9f5c3465dd3e0d9310`
for the pooled rock factor and `bd8c58ad1809a3deb118fb0da92e4ade752b55cf3e6dc4373a69807fb7b9fca1` for the residual learner, which the benchmark artifact carries), the sixteen cases, the six question groups of the App
(grouped by the question, not by the method list, to stay at six peers), and the choice of one theme-aware inline SVG
per figure.

UNVERIFIED: the primary texts of Cunningham 1983, 1987 and 2005 and of the 1999 crush-zone and two-component papers
were not held; the preference for the exponent 19/30 is confirmed on this corpus by the back-solved rock factors, not
against Cunningham's own text, and the timing and crush-zone constants are user-set for that reason.

UNVERIFIED: which burden the authors of the Soma narrative intended (5 m with a 175 mm hole, or 6 m with a 210 mm
hole); the product uses 210 mm and carries the discrepancy as a note of the case.

UNVERIFIED: the DOIs of the five rows added for engine 0.5.0 are as the engine's method pages (the pages 09 to 12 of the engine repository CAOS_BlastFrag, under its docs/methods) print
them and were not resolved again; the pages of Wang et al. 2026 (China Safety Science Journal 36(2), 163-171), whose quantile LightGBM the
quantile boosting arm replicates, carry no DOI and were not held.

UNVERIFIED: the DOIs and URLs above were not resolved again by this unit; they are as the dossiers recorded them when
the sources were opened (2026-09-09 and 2026-10-16). For the 2007, 2008 and 2014 conference works only the abstracts
were read (the full texts are paywalled), so their rows restate what the abstract states.

## Sizing and contracts

The design rests on two artifacts of contract-first parallel delivery (ADR-0080): the sizing, kept with the
coordination records outside the product (for this release: the repositories, the components, the modules with their
owner units, ten boundaries, the technology versions verified on primary sources on 2026-10-16, the machine limits and
the parallel units with disjoint write scopes), and the contract catalog kept here,
[`docs/contracts/catalog.md`](../contracts/catalog.md). Of the ten boundaries, eight are catalog rows; the other two
are the parity of the browser's closed forms and walker with the committed documents
(`frontend/test/parity.test.ts`) and the executive file against the shell's schema (`scripts/check_sdd.py`). Every
catalog row has one schema file, an example, a producer test and a consumer test, its missing-data behavior, a
provider and a swap test.

| id | version | boundary | schema file |
|---|---|---|---|
| blast-record | 1.0.0 | contract 1, ingestion: one corpus row, the seven features within the engine's bounds (`data-pipeline/pipeline/io/contract.py`) | `docs/contracts/schemas/blast-record.schema.json` |
| case-index | 1.0.0 | `data/derived/manifests/index.json` (`fragmenta.index/v1`), the cases, the models files and the benchmark | `docs/contracts/schemas/case-index.schema.json` |
| case-manifest | 1.0.0 | one manifest per case (`fragmenta.manifest/v1`): lane verdict, controls, flags | `docs/contracts/schemas/case-manifest.schema.json` |
| case-artifact | 2.1.0 | one artifact per case (`fragmenta.case/v1`): blasts, predictions of 18 arms with a 90 percent interval for the arms that return one, scores, distributions, controls; every reason a bilingual `{en, es}` text since 2.0.0 | `docs/contracts/schemas/case-artifact.schema.json` |
| models-file | 1.1.0 | the fitted arms of one training scope in the engine's portable format (`fragmenta.models/v1`), the four arms added by engine 0.5.0 included | `docs/contracts/schemas/models-file.schema.json` |
| benchmark | 2.1.0 | the cross-case benchmark (`fragmenta.benchmark/v3`): the arms, the extensions of the two proposed methods and their verdicts; the per-site abstention reason a bilingual text since 2.0.0 | `docs/contracts/schemas/benchmark.schema.json` |
| readiness | 1.0.0 | `data/derived/readiness.json` (`fragmenta.readiness/v1`): what is real in a build, row by row | `docs/contracts/schemas/readiness.schema.json` |
| api | 1.0.0 | the dormant read-only API (`app/`), GET only | `docs/contracts/api.openapi.json` |

Each document is content-addressed (SHA-256 over a sorted-key serialisation) and carries the app and engine versions
and the corpus digest. The web's types are generated from the schemas through the OpenAPI document
(`frontend/src/lib/contract.gen.ts`; `npm run build` fails when it is not current), and
`frontend/src/lib/contract.test.ts` reads every committed document and the provider tree against them. The producers
validate against the same schema files before they write (`data-pipeline/pipeline/stages/export.py`), and the release
gate (`data-pipeline/pipeline/stages/validate.py`, `scripts/check_artifacts.py`) re-reads every artifact, recomputes
each digest against its own and the index's, and refuses non-finite numbers. A contract is versioned by semver, and
`docs/contracts/versions.lock.json` with `scripts/check_contract_versions.py` holds each schema to its version.

Missing-data behavior is one vocabulary of six declared states (`available`, `partial`, `stale`, `provider`,
`training`, `missing`), computed from the catalog by `data-pipeline/pipeline/core/readiness.py` into the readiness
document, in this order, first match wins:

- Provider: a row whose catalog status is `active` is served by its provider and says so on every surface.
- Missing: no index (the site build stops at copy-data, the API answers 503), no benchmark (the Benchmark page and
  the facts say not available yet with the reason, never an empty chart).
- Partial: a manifest, an artifact or a models file the index lists is absent; the readiness document lists the path,
  the case selector marks that case not available yet, the other cases work, and the API answers 404 for it. A
  partial bake builds only for the paths the document lists (`frontend/scripts/copy-data.mjs`, `scripts/check_artifacts.py`).
- Stale: the index's `app_version` differs from `VERSION`; the views show the version that baked it.
- Training: Fragmenta has no model slot, so no row takes this state.
- Ingestion keeps the corpus rule: a row outside a contract bound or missing a column is rejected with its reason and
  never clipped, and the bake goes on with the accepted rows.

The dormant API (`app/`, `requirements-api.txt`) is never deployed; it serves the committed documents and answers 503
with the declared state when one is absent, and its contract tests run in the product's test suite.

## Technology and versions

Every pinned dependency of `requirements.txt`, `requirements-precompute.txt`, `requirements-api.txt`,
`requirements-dev.txt` and `frontend/package.json`, with the version actually installed; `scripts/check_tech_matrix.py`
fails when a pin and this table disagree. A package.json range is recorded at the version `frontend/package-lock.json`
resolves it to. The runtimes are Python 3.13 and Node 22 in CI (`.github/workflows/ci.yml`), and Python 3.13.14 and
Node 24.14.1 on the development workstation (`measured-resources.md`). The alternative column names the newer version
the technology check of 2026-10-16 found and the product did not adopt, or the alternative a dossier settled against;
where none is recorded it says so.

| component | package | version | use | alternative considered |
|---|---|---|---|---|
| engine | blastfrag | 0.14.0 | the predictors, the protocols, the benchmark and the portable model export, a separate PyPI package (ADR-0057) | none: the product declares no package of its own |
| engine | numpy | 2.5.4 | arrays in the bake and in the runtime lane | none recorded |
| engine | scikit-learn | 1.9.1 | the learned arms fitted in the bake | none recorded |
| engine | xgboost | 3.4.1 | the gradient-boosted arm and the stacking base learner | none recorded |
| notebooks | matplotlib | 3.11.2 | the figures of the didactic notebooks (`notebooks/`, local only) | none recorded |
| notebooks | nbclient | 0.11.0 | executes each notebook in a fresh kernel (`scripts/run_notebooks.py`, the template's) | none: the template's runner |
| notebooks | nbformat | 5.11.1 | reads and writes the notebooks for the runner | none: the template's runner |
| notebooks | ipykernel | 7.4.0 | the Python kernel the runner starts | none recorded |
| tests | pytest | 9.1.1 | the pipeline, contract, guard and planted-defect tests | none recorded |
| lint | ruff | 0.17.1 | lint of data-pipeline, tests, scripts and app | none recorded |
| contracts | jsonschema | 4.26.0 | validates every document against its schema file | none: the template's pin |
| contracts | openapi-spec-validator | 0.9.0 | validates `docs/contracts/api.openapi.json` | none recorded |
| API | fastapi | 0.156.5 | the dormant `app/`, run by the API contract tests | none recorded |
| API | pydantic | 2.14.1 | the dormant API's models | none recorded |
| API | uvicorn | 0.54.0 | the server the dormant API would use, never deployed | none recorded |
| API | httpx2 | 2.16.0 | the test client of the dormant API (Starlette's `TestClient` runs on it) | httpx 0.28.1, replaced: Starlette deprecates it for its test client |
| shell | @fasl-work/caos-app-shell | 0.26.7 | the shared app shell, pinned exactly (ADR-0078) | a hand-rolled shell, forbidden by ADR-0078 |
| web | react | 19.3.1 | the UI | none recorded |
| web | react-dom | 19.3.1 | the UI renderer | none recorded |
| web | react-router | 8.5.0 | the routes | none recorded |
| web | zustand | 5.0.15 | the workbench selection store | none recorded |
| web | katex | 0.19.0 | typeset equations on the pages | none recorded (shell 0.17.0 widened its peer range to 0.16 through 0.19) |
| web | lucide-react | 1.61.0 | icons | none recorded |
| web | uplot | 1.6.32 | the interactive curves: parity, residual, distribution, slope | a static chart image, rejected: every view reads values at the cursor (visualization dossier) |
| web | three | 0.186.1 | the 3D bench, whose geometry is three-dimensional | a 2D plan dot grid, rejected: the stiffness ratio and the free face are three-dimensional |
| build | vite | 8.3.5 | bundler and dev server | none recorded |
| build | @vitejs/plugin-react | 6.1.2 | the React transform for vite | none recorded |
| build | typescript | 7.0.2 | native type check of the web (no compiler API) | none recorded |
| build | zz-typescript5 | 5.9.3 | TypeScript 5 compiler API for the contract generator (`openapi-typescript` needs `ts.factory`), under an npm alias | typescript 7.0.2 for the generator, rejected: it has no compiler API |
| build | openapi-typescript | 7.13.0 | generates `contract.gen.ts` from the OpenAPI document | the former hand-kept mirror of 544 lines, replaced: it drifted from the documents |
| build | tsx | 4.23.15 | runs the TypeScript tests and scripts under Node | none recorded |
| build | vitest | 5.0.3 | runs the one verbatim base test `frontend/src/lib/copy-data-boundary.test.ts`, which the template writes for vitest (template 0.15.018 adoption note) | porting that file to `node:test`, rejected: a verbatim base file stays verbatim |
| build | wait-on | 9.5.1 | waits for the preview server before the browser gate | none recorded |
| build | minimatch | 11.0.10 | the pattern matcher of the contract generator's Redocly dependency, pinned by an npm override and adapted by `frontend/scripts/codegen-compatibility.mjs` | minimatch 5.1.9, replaced: the base's compatibility adapter admits only 11.0.10 |
| build | @types/node | 24.19.2 | types of the build scripts | none: matches Node 24, which the product runs |
| build | @types/react | 19.3.0 | types of React | none recorded |
| build | @types/react-dom | 19.3.0 | types of React DOM | none recorded |
| build | @types/three | 0.186.0 | types of three | none recorded |
| gate | playwright | 1.64.1 | the measured browser gate (`npm run gate:browser`), local and in the deploy | none recorded |

## Resources

What each stage needs on the development workstation (Windows 11, Intel Core i9-14900HX with 32 logical processors,
47.7 GB of memory, 2026-10-18; the peak is the largest working set of the stage's main process, polled every 50 ms; the
commands, the scripts and the outputs are in [`measured-resources.md`](measured-resources.md)). No stage uses a GPU or a
network after the install. Training is not a stage of its own: the learned arms are fitted inside the bake.

| stage | memory | disk | time | where it runs |
|---|---|---|---|---|
| bake (`data-pipeline/run.py`, sixteen cases, the benchmark, the learned arms, BLAS on one thread) | 258 MB peak working set | 4,168,041 bytes in 48 files under `data/derived`, byte-identical to the committed artifacts | 677.5 s | workstation, never CI (ADR-0074) |
| tests (`python -m pytest`, the whole suite with the planted-defect suite, 610 passed and 2 expected failures at the measurement) | 315 MB peak in the pytest process | temporary copies of the files each plant reads | 222 s (the planted-defect suite alone, 441 passed: 128 s) | workstation; the planted-defect suite alone also runs in CI |
| install (`npm ci`) | not measured | 191 MB in `node_modules` (131 packages, 13,146 files) | 10.9 s with a warm cache | workstation, CI and the deploy |
| build (`npm run build`, the type check included) | not measured | 7,089,412 bytes in `frontend/dist` (122 files) | 5.8 s | workstation, CI and the deploy |
| web unit tests (`npm test`, 141 tests at the measurement) | not measured | none | 1.1 s | workstation, CI |
| deploy payload (GitHub Pages: `frontend/dist`, 2,921,371 bytes of site and 4,168,041 of artifacts) | none (static files) | 7,089,412 bytes uploaded | the product browser gate before it took 11 m 43 s locally on 2026-10-18; the Pages publish itself was not timed | CI after main, the browser gate on the artifact it publishes |

## Lanes

- **Offline**: `data-pipeline/run.py` bakes sixteen cases, eleven models files and the benchmark against exact pins
  (numpy 2.5.4, scikit-learn 1.9.1, xgboost 3.4.1). The benchmark's 100-draw protocols and the network's
  Levenberg-Marquardt fits put it offline; it never runs in CI (ADR-0074). It pins BLAS to one thread before numpy
  loads: on the network's small matrices a multi-threaded BLAS spun, and one fit at width 15 took more than six
  minutes on a loaded workstation against about two seconds on one thread. The full bake took 745 s at 0.06.000
  and 347 to 678 s in the three bakes of 0.07.000 on the development workstation, the same day and with the same
  pipeline (2026-10-05): the time follows the machine's load.
  The full bake on blastfrag 0.5.0 took 2,790 s (46.5 minutes) on one BLAS thread on 2026-12-06, 16 cases, 11 models
  files and the benchmark, most of it the benchmark's new extensions (the k-shot curve, the prior sweep, the nested
  search of the residual); the engine's own benchmark document took 2,838.5 s of wall time and 1,630.9 s of CPU.
- **Replayed**: the committed artifacts, copied into the site and fetched with the version in the address. Their
  size, measured on the committed files:

<!-- facts:payload -->
The committed artifacts come to about 9.1 MB: 5.7 MB of portable models, 1649 kB of benchmark, 1.7 MB of cases and the manifests.
<!-- /facts -->

- **Live, closed forms**: `frontend/src/engine/live.ts` recomputes the classical mean size, the regressions, the
  router and the curves on a design the reader changes; a parity test holds them to the baked numbers.
- **Live, learned**: `frontend/src/engine/learned.ts` walks the exported models of the case's training scope,
  exactly for the trees and to 1e-12 for the network and the kernels, held by fixtures of the original models.
  The measured basis for running them in the browser is that walk: a tree ensemble of a few hundred trees on
  seven inputs is a few thousand comparisons per blast.
- **Live, on a grid**: the Design group's response surface (`frontend/src/engine/surface.ts`) evaluates
  `answerOnDesign` (`frontend/src/engine/design.ts`) on 41 by 41 designs over the corpus envelope of
  burden-to-diameter and spacing-to-burden; the every-model view runs the same function, so the two cannot
  disagree. One full surface of 1681 designs took 13 to 19 ms per model in Node 24 on the development
  workstation (2026-10-05), and at most 24 ms on the first call, which reads the models into the walk's cache;
  so it recomputes on every change, with no worker.

## Visualization catalog

The six view purposes of ADR-0082 for this product. The data contracts are the baked artifacts of `docs/contracts/`
(`fragmenta.case/v1`, `fragmenta.benchmark/v1`); every view reads a committed artifact and names a missing number with its reason.

| id | question | data contract | kind | interactions | linked views | placement |
|---|---|---|---|---|---|---|
| V1 | What blast is this, as a pattern of holes? | `fragmenta.case/v1` blasts: pattern, burden, spacing, bench height, stemming, charge column, hole count, per blast | The system: the plan and the bench elevation of the blast pattern, from the dimensions recovered from the source | Select a blast; inspect each dimension with its source and its unit; Focus mode | V2 charge and rock detail, V3 predicted against measured, V4 size curves | App Design group (bench and charge views) and story step 1 (measure) |
| V2 | Which part of the design moves the predicted size? | Case design and rock factor, `fragmenta.case/v1` design response surface | Component detail: the charge column and the stemming of one hole, with the response of the mean size to the burden and the powder factor | Move burden and powder factor on the rail; read the response of every arm; select an arm | V1 pattern, V3 prediction, V4 size curves | App Design group (response surface) and Rock view |
| V3 | How close is the predicted mean size to the measured one? | `fragmenta.case/v1` predictions per arm and measured x50 per blast; scores with their interval | Domain diagram: predicted against measured mean size per blast, with the identity line and the score | Select a blast or an arm; the same blast stays selected in every view; keyboard stepping | V1 pattern, V4 size curves, V5 benchmark | App Predict group and story step 2 (predict) |
| V4 | What size distribution does each curve shape give for this blast? | `fragmenta.case/v1` distributions: sizes, passing fractions, x50, P80 per curve shape | Dynamics over size: the cumulative passing curves of the Kuz-Ram, three-parameter and crush-zone shapes against the in-situ block | Scrub the size cursor; read passing fraction per curve; select a curve | V3 prediction, V6 decision, V1 pattern | App Distribution view and story step 3 (distribute) |
| V5 | Does any learned model beat the null on a campaign it never saw? | `fragmenta.benchmark/v1`: per arm, random-split and held-out-by-site scores, intervals, verdict | Method at work: the benchmark protocol, each learned arm scored with the campaign held out against the null and the oracle | Select an arm; switch the protocol; read the interval resampled over campaigns | V3 prediction, V6 decision | Benchmark page and story step 4 (decide) |
| V6 | Does the design meet the crusher target? | `fragmenta.case/v1` P80 of the selected curve against a target and an oversize limit set on the rail | Decision comparison: the selected curve's P80 and oversize fraction against the target, in centimetres | Set the target P80 and the oversize limit; select an arm; read the verdict with its score | V4 size curves, V5 benchmark | App Against a target view and story step 4 (decide) |

## Tradeoffs

The decisions of engine 0.5.0 that the requirements fix, each with the options, the evidence and its label, the risk and the experiment that accepts it
(CAOS_MANAGE `conventions/product-entry-readiness.md`, section 3). Labels: literature is a published result, estimate is a judgement not measured here,
measured is a number of the shipped artifacts or of a run on the development workstation.

| component | options | evidence | decision | risk and acceptance experiment |
|---|---|---|---|---|
| Inference of the pooled rock factor | Hamiltonian Monte Carlo through Stan or PyMC; exact conditioning with a quadrature over the two spreads; empirical Bayes at the maximum of the two spreads; variational inference | Estimate: a sampler adds a compiler toolchain or a tensor library to a wheel the product and its notebooks install, and its seed and toolchain would have to be pinned for the bake to stay byte-identical. Literature: every conditional is Gaussian given the two spreads. Measured: the benchmark of this release, which runs the grid inside every fold, the k-shot curve and the prior sweep, took 1,631 s of processor time on one thread | Exact quadrature on an 81 by 81 grid over [0.005, 3], deterministic, NumPy and SciPy only; HMC and variational inference rejected; empirical Bayes rejected because it ignores the uncertainty of the weakly identified between-site spread (with nine sites its coverage would be optimistic) | Risk: the grid is a numerical approximation. Accepted by the engine's agreement with brute force, a refined grid and a direct integral, by the coverage of 0.912 measured on held-out sites (`tests/test_engine_0_5.py`), by the prior sweep, and by two bakes of the benchmark byte-identical |
| Residual learner | Monotone histogram gradient boosting (scikit-learn); a penalised additive model; a network with monotone layers | Estimate: scikit-learn is already a dependency of the engine; an additive-model library would be a new dependency; 97 rows leave a network dominated by variance | Monotone histogram gradient boosting with signs derived from the Kuznetsov equation, hyperparameters chosen by a nested leave-one-site-out over 12 settings | Risk: a correction that stays near zero. Accepted by the ablation the artifact carries (the error of the anchor alone beside the search) and by the declared criterion, which it failed |
| Interval comparators | Gaussian process on the standardised inputs and the log target with five kernels; quantile boosting through LightGBM or through scikit-learn | Literature: five kernels compared by Gao et al. 2018; quantile LightGBM by Wang et al. 2026. Estimate: the method, not the library, is what is replicated | Both with scikit-learn, no new dependency; the kernel is chosen inside the training sites, never on the held-out site | Risk: the published numbers are not reproduced (the split of the source is unknown). Accepted by running both on every protocol, scored by the same coverage on the same blasts as the pooled arm |
| Units gate | A bound on the linear range of the sizes; a bound on the log range; no gate | Measured: the refitted regression held out by site predicts up to 2.004 m for blasts that measured at most 0.96 m, against 1.90 m for the linear upper bound | One range of the log scale on each side (0.000417 to 46.08 m): a gate about units, not about accuracy | Risk: a gate that is too loose misses a size in decimetres. Accepted by the planted millimetre (x1000), centimetre (x100), NaN, constant-on-varying-inputs and unordered-interval tests (`tests/test_units_gate.py`). Rule (units convention): the gate stays loose and is about units, never about accuracy, so an honest but inaccurate prediction must not fail; the 2.004 m held out by site is inaccurate in the right unit, and the linear upper bound (1.90 m) would flag 8 cells of the corpus |

## Method ladder

Every method of the product is a row with its tier: `classical` (the established equations), `sota` (the current learned
and curve-shape methods, replicated) or `beyond` (the product's own proposals, listed under "Beyond the state of the art").
The engine's `features/ladder/` holds the full roster per arm; the product's criterion per method is that it appears on
every case with a number or a stated reason (`features/bake-and-cases/`), that its live lane matches the bake
(`features/live-lanes/`), and that its benchmark entry carries its provenance (`features/benchmark-artifact/`). Three
arms reuse the classical mean size and add only a curve shape (Kuz-Ram, Swebrec, the crush zone); they are counted once. Earlier releases also
listed as proposals the refusal of what cannot be computed, the integrity gate of the corpus and the portable models; they are engineering of the
product, held by `features/bake-and-cases/`, `features/benchmark-artifact/` and `features/live-lanes/`, and they are not methods of this ladder. The
rock factor predicted from the Young modulus is the transferred rock factor of M-1.

| id | tier | method | acceptance criterion | gate |
|---|---|---|---|---|
| M-1 | classical | Kuznetsov mean size with the site rock factor, the transferred rock factor and the in-situ cap | Every case carries a number or a stated reason for each variant, and the live lane equals the bake to the artifact rounding | `frontend/test/parity.test.ts` |
| M-2 | classical | The Kuz-Ram Rosin-Rammler size distribution on the Kuznetsov mean size | The curve passes through the mean size and its uniformity index, on every case with a mean size | `frontend/test/plots.test.ts` |
| M-3 | sota | The Swebrec and crush-zone curve shapes on the same mean size | The three curve shapes share one mean size and differ only in shape, and the decide view reads the same P80 as the artifact | `frontend/test/learned.test.ts` |
| M-4 | sota | The published statistical and neural predictors (discriminant, regression, neural network, support vector machines) | Each is scored on a random split and held out by site with a bootstrap over sites, from its documented provenance | `frontend/test/benchmark.test.ts` |
| M-5 | sota | The ensemble learners (random forest, gradient boosting, stacking) | Each is scored on the same three protocols against the null and the oracle, and its portable document is evaluated in the browser to floating-point rounding | `frontend/test/learned.test.ts` |
| M-6 | sota | Gaussian process regression on the standardised inputs and the log target, with five kernels chosen by cross-validation grouped by site | Each blast it answers carries a 90 percent interval that holds its point, and the benchmark reports its coverage and mean log width on every protocol | `tests/test_engine_0_5.py` |
| M-7 | sota | Quantile gradient boosting at the levels 0.05, 0.5 and 0.95 | Each blast it answers carries a 90 percent interval that holds its point, and the benchmark reports its coverage and mean log width on every protocol | `tests/test_engine_0_5.py` |
| M-8 | sota | The fragment size-energy fan model of Sanchidrian and Ouchterlony 2023, https://doi.org/10.1007/s00603-023-03496-9, in its three parameter sets, as printed | For each of the three parameter sets, it abstains on every corpus blast naming the missing inputs and its scores on the five fines-counted sites, with their in-fit flags, are the engine's report in the benchmark (it is not a case arm), the browser port reproduces the engine's fixtures to a relative 1e-9, and the Benchmark page reads the scores from the artifact | `tests/test_engine_0_10.py`, `frontend/test/sieved.test.ts`, `frontend/test/benchmark.test.ts` |
| M-9 | sota | xP-frag of Sanchidrian and Ouchterlony 2017, https://doi.org/10.1007/s00603-016-1131-9, as printed | For the model, it abstains on every corpus blast naming the missing inputs and its scores on the five fines-counted sites, with their in-fit flags, are the engine's report in the benchmark (it is not a case arm), the browser port reproduces the engine's fixtures to a relative 1e-9, and the Benchmark page reads the scores from the artifact | `tests/test_engine_0_10.py`, `frontend/test/sieved.test.ts`, `frontend/test/benchmark.test.ts` |
| BS-1 | beyond | The Kuznetsov rock factor of each site partially pooled toward a line in the Young modulus, exact inference, a predictive distribution and a k-shot curve | The verdict of its declared criterion is in the benchmark with the digest of the declaration, every clause with its value, and the k-shot curve and the prior sweep beside it | `tests/test_engine_0_5.py` |
| BS-2 | beyond | A monotone boosted correction of the pooled anchor on inputs centred by site | The verdict of its declared criterion is in the benchmark on both row sets with the site-resampled interval of the difference to the best Kuznetsov-family arm | `tests/test_engine_0_5.py` |
| BS-3 | beyond | The Kuznetsov anchor at the site level, with a within-site response fitted inside sites and shrunk toward the grand mean by a weight chosen inside the training sites of each fold, in two forms (the site's published rock factor, and the factor of the line in the Young modulus), and a calibration of a new mine by its first measured blasts | The verdict of its declared criterion is in the benchmark for each form with the difference to its declared comparator and the site-resampled interval, the twin-excluded run beside it, the verdict of the calibration criterion with the k-shot curve beside the pooled rock factor's, and the browser reader reproduces the fitted arm at every fixture to a relative 1e-12 | `tests/test_engine_0_5.py`, `frontend/test/learned.test.ts` |
| BS-4 | beyond | The Kuznetsov level of a mine at a unit hole diameter, learned across sites and combined with the in-situ block level, with a within-site response fitted inside sites, shrunk by weights chosen inside the training sites of each fold, capped at the block and carrying a 90 percent interval, so that a mine that publishes no hole diameter is answered | The verdict of its declared criterion is in the benchmark with the difference to its declared comparator, the site-resampled interval, the six Miami blasts scored beside the comparator, the geometry rows and the twin-excluded run, the sealed confirmation on Granite-NE is re-derived in the browser from the baked case and shown as failed, and the browser reader reproduces the fitted arm and its interval at every fixture, Miami included, to a relative 1e-12 | `tests/test_engine_0_5.py`, `frontend/test/learned.test.ts` |
| BS-5 | beyond | The shrunk anchor extended to a blast without a hole diameter by the half-logarithm of the diameter taken from the training sites that publish one, equal to the transfer anchor wherever the diameter is known, capped at the block, so that a mine that publishes no hole diameter is answered | The verdict of its declared criterion is in the benchmark with the difference to its declared comparator in the plain and in the twin-excluded run, the comparison with the scale-free anchor it supersedes, the six Miami blasts and the geometry rows, and the browser reader reproduces the fitted arm at every fixture, Miami included, to a relative 1e-12 | `tests/test_engine_0_5.py`, `frontend/test/learned.test.ts` |
| BS-6 | beyond | A 90 percent interval for the three shrunk anchors: a censored Student-t predictive of ln x50 whose median is the arm's point, whose scale is built from the between-campaign and within-campaign variances of the anchor's own inner held-out errors plus an imputation variance where the hole diameter is imputed, whose real degrees of freedom follow Welch-Satterthwaite, and which is censored at the in-situ block size | The outcome of its declared criterion is in the benchmark with the comparator chosen by the engine's rule, the CRPS difference and its site-resampled interval in the plain and the twin-excluded run, the coverage and width at zero and three revealed blasts and the interval score beside quantile boosting; the models files carry the predictive object and interval fixtures, the bake stops if the portable reader disagrees with the fitted arm to a relative 1e-9, and the browser serves the interval at every fixture to a relative 1e-9 with no point moved from 0.7.0 beyond a relative 1e-10 | `tests/test_engine_0_8.py`, `frontend/test/learned.test.ts`, `frontend/test/studentT.test.ts` |
| BS-7 | beyond | The size of the next blast of a mine as a mixture over 450 covariances of its blasts, weighted by 139 other mines and quarries and by the measured blasts of the mine itself | The declared test on 37 sites outside its training data is in the benchmark with its digest, the four questions, the outcome of each with sites and with papers resampled and every deciding interval; the browser port reproduces the eight fixtures to a relative 1e-9; and the method page states what the reweighing alone is worth | `tests/test_engine_0_12.py`, `frontend/test/mineHypotheses.test.ts` |
| BS-8 | beyond | The percent of the pile under one size at the next blast of a mine that measures only that, read as a mean size on a line whose spread is learned at other mines, predicted by the mine hypotheses and returned to a percent | The declared test on 20 mines outside the training data is in the benchmark with its digest, both questions, the outcome of each with mines and with clusters resampled and every deciding interval; what was measured after the test is kept apart from it; and the browser port reproduces the fixtures to a relative 1e-9 | `tests/test_engine_0_13.py`, `frontend/test/sharePassing.test.ts` |
| BS-9 | beyond | The whole size curve of the next blast of a mine that keeps the curves of its piles: the mean size of the mine hypotheses with a spread for the blocks and one for the fines, learned at other mines and moved by the mine's own curves | The declared test on 19 mines outside the training data is in the benchmark with its digest, the three claims, the outcome of each with mines and with papers resampled, every comparison and what the first run read otherwise; the practice scored after the test is kept apart from the claims; and the browser port reproduces the fixtures to a relative 1e-9 | `tests/test_engine_0_14.py`, `frontend/test/sizeCurve.test.ts` |

## Cases

Sixteen cases in six categories, each with its reason in the registry:

| Category | Cases | Why it exists |
|---|---|---|
| real campaign | nine, one per corpus site with resolvable geometry | the transfer question, each site held out from the learned arms |
| geometry negative control | `real-miami` | no hole diameter is published: every arm that needs a scale must abstain |
| extrapolation control | `real-granite-ne` | five field blasts below the training modulus: every prediction is stamped |
| degenerate negative control | `ctrl-degenerate` | designs that are not blasts: every arm must refuse |
| positive control | `ctrl-oracle` | the harness must recover a known truth exactly |
| parameter sweep and structural control | `synth-sweep-burden`, `synth-sweep-powder`, `synth-ibsd-capped` | designs, not measurements: the response of every arm to one lever, and to large in-situ blocks |

## Oracles

None of these is a model judging a model: the source's own descriptive statistics and narrative constraints
(through the engine), the published predictions, the measured sizes of the corpus and the hold-outs, the null and
the oracle bracketing every protocol, the controls that must fire, and the Python engine as the reference for the
browser's live lanes.

## Deploy driver

GitHub Pages at `fragmenta.fasl-work.com`: a static site with every artifact committed, no server state, no
secret and no request-time compute (ADR-0002 does not trigger). The measurement is the payload stated under Lanes
and the live lanes running in the reader's browser. The deploy verifies the artifacts, tests and builds
the site, runs the browser gate on the artifact it is about to publish (on Linux, where text is set in DejaVu
Sans), and only then publishes.

## Risks and kill criteria

- **The kill criterion** is the engine's, declared and hash-pinned: the learned tier generalises across sites only
  if the best learned arm's variance explained held out by site is both positive and at least 0.10 above the
  null's. The product reports its outcome on both row sets, and that it depends on six Miami blasts.
- **The kill criteria of the two proposed methods** are the engine's, declared as data before their first scored run and pinned by digest. The
  pooled rock factor is refuted if at zero revealed blasts its score is below the transfer arm's minus 0.02, or its 90 percent intervals cover less than
  0.80, or three revealed blasts do not lower the median site error by 0.05 (partial when only the third fails). The residual learner is refuted if on both
  row sets it is not 0.05 above the best Kuznetsov-family arm and the interval of the difference includes zero. Both were refuted, and the product reports
  them as negative results, not as tuning targets.
- **A unit that is wrong**: a size in millimetres or a NaN would be scored as if it answered the question. The units gate stops the bake and the release gate.
- **A green gate measuring the wrong thing**: the gates read the built site's DOM and measure geometry, and each
  new check was first confirmed to fail on the defective build.
- **The artifacts drift from the engine**: the re-bake test compares numbers to a named tolerance; the release gate
  recomputes every digest.
- **The two lanes drift**: the parity and fixture tests fail the frontend suite.
- **The site renders on Windows and breaks on Linux**: `GATE_FONTS=dejavu` runs the gate with the runner's fonts.

## ADR fit

| ADR | Rule | Fits here | Where it does not, and the amendment |
|---|---|---|---|
| ADR-0057 | two contracts, named stages, no internal package | yes: `data-pipeline/`, the contract catalog, the engine on PyPI | none |
| ADR-0069 | method vertical with its acceptance criterion | yes, split with the engine | none |
| ADR-0016, ADR-0017 | routes on the shared shell; documentation depth | yes, on shell 0.26.7 pinned exactly: the landing on the Introduction (executive view first), the App at `/app`, five documentation pages declaring their areas (`features/base-0-08/`) | none |
| ADR-0056 | the `docs/` wiki | yes | none |
| ADR-0058 | architecture modal, five themed bilingual tabs | yes, generated from the artifacts | none |
| ADR-0070 | Focus mode for the App: the open group in the full viewport, `?focus=1`, Escape or the exit button returns | yes: the App sets the shell's `focus`, an old `/focus/<id>` link forwards, and the shell gate runs with `--require-focus` (`features/base-0-08/`) | none |
| ADR-0071 | the page is the viewport; one nav row; instrument at least half the App route | yes: rules 1 to 7 and 9 by the product's gate, rule 8 by the base's (G6) | none |
| ADR-0074 | CI runs cheap checks only | yes: `scripts/check_ci_budget.py`; the one pytest command CI runs is the planted-defect suite | none |
| ADR-0075 | design before code, every requirement gated | from 0.06.000, retroactively before; 0.08.000 designed from its sizing and catalog, this document completed after its units | `scripts/check_sdd.py`, `scripts/check_tech_matrix.py`, `scripts/check_notebooks.py` and `scripts/check_readme_areas.py` (template 0.15.017, verbatim) in the guards job |
| ADR-0078 | rules live in the base | yes: the App is the base's `CaseWorkbench`, measured by `caos-shell-gate`; the template's guards run in CI | `.template-version` reads 0.15.017 (the base-integrity, documents, contracts, content-standards, residue, SDD, technology-table, notebooks, README-areas, manuscript and story guards, the notebook runner and the gate runner taken verbatim) |
| ADR-0080 | contract-first parallel delivery: catalog, one schema per boundary, providers, declared states, readiness | yes: `docs/contracts/`, `tests/contracts/`, `frontend/src/readiness/`, the template's contract guards | none |
| ADR-0082 | showcase bar: the six views V1 to V6 in the SDD, and a guided story of three to six linked steps | yes: the catalog above; four steps on one real campaign at `/story/measure`, `/story/predict`, `/story/distribute`, `/story/decide`, declared in `product.json` `showcase.story_routes`, each a stage with three sourced callouts and a docked panel on one shared cursor (`frontend/src/pages/story/`); `frontend/scripts/check_story_mode.mjs` and the shell gate G21 measure it | none |
| ADR-0067 | no em-dash, no emoji | yes: `scripts/check_content_standards.py` | none |

## Beyond the state of the art

Each claim names what the product adds, the evidence that can be re-run (the baked benchmark artifact and the method page that states the method) and the source it goes beyond.

| id | claim | evidence | goes beyond |
|---|---|---|---|
| BS-1 | The rock factor of each site is partially pooled toward a line in the Young modulus, with exact inference and a predictive distribution, so a mine the model has not seen receives an interval and a measured gain from each blast revealed at it. | `data/derived/benchmark.json` (`verdict.proposed_methods`, `extensions.pooled_rock_factor`) and `docs/methods/13_pooled-rock-factor.md`: refuted by its declared criterion, with calibrated intervals (coverage 0.912) and a gain from three revealed blasts of 0.078. | Kulatilake, Hudaverdi and Wu 2012, https://doi.org/10.1007/s10706-012-9496-3 (the factor estimated for each blast) and Gelman 2006, https://doi.org/10.1214/06-BA117A (a prior for a between-group spread) |
| BS-2 | A boosted correction of the pooled anchor that sees only what varies inside a mine: monotone in the inputs the equation orders, and fed with inputs centred on their own site. | `data/derived/benchmark.json` (`verdict.proposed_methods`, `extensions.site_centred_residual`) and `docs/methods/14_site-centred-residual.md`: refuted by its declared criterion, 0.200 against 0.352 for the capped Kuznetsov arm, interval of the difference -0.675 to 0.134. | Sui et al. 2025, https://doi.org/10.3390/app15031254 (learned arms that split on the site's modulus) and Friedman 2001, https://doi.org/10.1214/aos/1013203451 |
| BS-3 | The level of a mine from the Kuznetsov equation, the direction inside a mine from slopes fitted inside sites, shrunk toward the grand mean by a weight chosen inside the training sites of each fold; a published-factor form and a Young-modulus form. | `data/derived/benchmark.json` (`verdict.proposed_methods`, `extensions.shrunk_anchor`, `extensions.twin_excluded`) and `docs/methods/17_shrunk-anchor.md`: the published-factor form is supported by its declared criterion (0.481 against 0.352 for the capped Kuznetsov arm, difference 0.129, interval 0.030 to 0.332), the Young-modulus form partial (0.361 against 0.298, interval -0.094 to 0.466); the calibration of a new mine by its first blasts is supported by `CALIBRATION_KILL` (`extensions.shrunk_anchor.k_shot`): at three revealed blasts the median site's error is 0.192 against 0.235 for the back-solved rock factor and 0.230 for the pooled rock factor. | Kuznetsov 1973 with Cunningham's correction (Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957, Eq. 1) and Gelman and Hill 2007 (partial pooling inside groups) |
| BS-4 | A mine that publishes no hole diameter is answered from the part of the Kuznetsov equation that needs none: at fixed pattern ratios the size scales with the square root of the burden, so the diameter is a constant of the site that is learned across the training sites, and the in-situ block size gives a second level; the two levels and the grand mean are weighted by weights chosen inside the training sites of each fold, and the answer is capped at the block. | `data/derived/benchmark.json` (`verdict.proposed_methods["scale-free-anchor"]`, `extensions.scale_free_anchor`, `extensions.twin_excluded`) and `docs/methods/18_scale-free-anchor.md`: refuted by its unchanged criterion since the imputed-diameter arm (BS-5) joined the ladder and became its comparator, 0.236 against 0.420; against quantile-boosting, the arm the criterion was written against, it scored 0.236 against 0.049 (difference 0.187, interval 0.048 to 0.484), and 0.161 against 1.361 on the six Miami blasts, where every prediction is the block size itself; on the 91 blasts with a known diameter it scores 0.159 against 0.361 for the transfer anchor, and a sealed confirmation on a mine outside the corpus failed (0.276 against 0.024 for the Gaussian process). | Kuznetsov 1973 with Cunningham's correction (Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957, Eq. 1) and Gelman and Hill 2007 (partial pooling inside groups) |
| BS-5 | The shrunk anchor already carries a level for a blast with a diameter; for a blast without one the missing number is half the logarithm of the diameter of the site, taken as the mean over the training sites that publish a diameter instead of fitted to the measured sizes, so the fit and every answer with geometry stay the transfer anchor's, and the answer on a mine with no diameter is capped at the block. | `data/derived/benchmark.json` (`verdict.proposed_methods["shrunk-anchor-imputed"]`, `extensions.shrunk_anchor_imputed`) and `docs/methods/19_imputed-anchor.md`: see the measured outcome of BS-5. | Kuznetsov 1973 with Cunningham's correction (Hudaverdi et al. 2010, https://doi.org/10.1002/nag.957, Eq. 1) and Gelman and Hill 2007 (partial pooling inside groups) |
| BS-6 | The three shrunk anchors answer with a distribution and not only a point: a Student-t of ln x50 centred on the point, with a scale from the anchor's own out-of-campaign spreads (between campaigns, within a campaign, and the imputed diameter where it is imputed), real degrees of freedom, and the physical cap at the in-situ block as an atom, so the 90 percent interval is served live in the browser and holds the point. | `data/derived/benchmark.json` (`verdict.proposed_methods["anchor-predictive"]`, `extensions.anchor_predictive`) and `docs/methods/20_anchor-predictive.md`: see the measured outcome of BS-6. | Gelman and Hill 2007 (partial pooling inside groups, whose predictive carries the group-level spread) and Gneiting and Raftery 2007, https://doi.org/10.1198/016214506000001437 (the continuous ranked probability score as a proper scoring rule) |
| BS-7 | A mine is not described by one set of spreads but by 450 combinations of a level, a slope on the design term, what like designs share and a scatter, with weights learned at other mines and two facts a planner always knows (what the mine works and its country); the measured blasts of the mine weigh the combinations again and condition each, so the next blast is answered with a mixture whose width depends on how those blasts agree. | `data/derived/benchmark.json` (`mine_hypotheses`: the prior, the declared test with its four outcomes, the fixtures) and `docs/methods/23_mine-hypotheses.md`: see the measured outcome of BS-7. | Gelman 2006, https://doi.org/10.1214/06-BA117A (one weakly informed spread between groups) and Dempster, Laird and Rubin 1977, https://doi.org/10.1111/j.2517-6161.1977.tb01600.x (the algorithm that learns the weights) |
| BS-8 | A mine that measures only the percent of its pile under one size is answered in that percent: each measured percent becomes a mean size on a line whose spread is learned at other mines, the mine hypotheses answer, and the answer returns to a percent whose interval is widened by what the spread varies between mines and between blasts, times how far the percent is from a half. | `data/derived/benchmark.json` (`share_passing`: the line, the declared test with its two outcomes, what was measured after it, the fixtures) and `docs/methods/24_share-passing-one-size.md`: see the measured outcome of BS-8. | Kuznetsov 1973, https://doi.org/10.1007/BF02506177, solved backwards from the measured percents with Cunningham's uniformity index, the practice of a mine that measures only that |
| BS-9 | A mine that keeps the size curve of its piles is answered with the whole curve of the next one: the mean size of the mine hypotheses, unchanged, and two spreads, each between the mean of the mines whose papers print their curves and the mean of the mine's own, with the weight that the variance between mines and the variance between blasts give to the number of curves measured; what stays unknown of the spread widens the interval at each percent. | `data/derived/benchmark.json` (`size_curve`: the spreads, the declared test with its three claims, what its first run read otherwise, what was scored after it, the fixtures) and `docs/methods/25_whole-size-curve.md`: see the measured outcome of BS-9. | Kuznetsov 1973, https://doi.org/10.1007/BF02506177, solved backwards from the measured blasts, with Cunningham's uniformity index or the measured one, the practice of a mine that plans with the Kuz-Ram model |

### BS-1, the partially pooled rock factor

- **Hypothesis.** A rock factor shrunk toward a line in the Young modulus, by as much as the ten sites justify, (a) scores within 0.02 of the transferred line on a mine
  it has not seen, (b) gives 90 percent intervals that cover at least 0.80 of the held-out blasts, and (c) after three blasts of the new mine are revealed
  lowers the median site error of the log size by at least 0.05 against the transfer arm with none.
- **Method.** The equation of Kuznetsov with the rock factor of site j written as a line in the log modulus plus a site effect, a Gaussian scatter inside the site, the
  two spreads integrated exactly on a grid; the prediction is the median of a mixture of Gaussians and its 90 percent interval the 5th and 95th percentiles
  (`docs/methods/13_pooled-rock-factor.md`).
- **Evaluation.** Held out by site over the 91 blasts with resolvable geometry; the k-shot curve at 0, 1, 2, 3 and 5 revealed blasts with 100 seeded draws; the
  prior sweep; the posterior predictive check; the run with the twin of each held-out site removed (`extensions` of the benchmark).
- **Kill criterion.** `POOLED_KILL`, declared as data in the engine before the first scored run, with the three clauses above.
- **Measured outcome.** Refuted: at zero revealed blasts it scores 0.177 against a floor of 0.278 (the transfer arm scores 0.298); its intervals cover 0.912 and
  three revealed blasts lower the median site error from 0.308 to 0.230, a gain of 0.078. The calibration and the gain hold; the point prediction at a mine
  never seen does not.

### BS-2, the site-centred residual learner

- **Hypothesis.** If a learner is allowed to see only what varies inside a mine, a correction of the pooled anchor adds at least 0.05 over the best arm of the Kuznetsov family.
- **Method.** The pooled anchor plus the Kuznetsov design term plus a monotone gradient-boosted correction of six inputs centred on the site's mean design, with the signs
  of the equation and a nested leave-one-site-out search over 12 settings (`docs/methods/14_site-centred-residual.md`).
- **Evaluation.** Held out by site on both row sets, scored on the same blasts as the best arm of the family, with a site-resampled 95 percent interval of the difference.
- **Kill criterion.** `RESIDUAL_KILL`: refuted if on both row sets the margin is below 0.05 and the interval includes zero.
- **Measured outcome.** Refuted on both row sets: 0.200 against 0.352 for the capped Kuznetsov arm, a difference of -0.152 with interval -0.675 to 0.134; the finding is
  that the within-site response is not learnable from ten sites with these inputs.

### BS-3, the shrunk Kuznetsov anchor

- **Hypothesis.** The Kuznetsov equation is right about the level of a site and wrong about the direction inside one; entering the rock factor at the site level only, and fitting what happens inside a site from the
  blasts of other sites, beats the capped equation (published factor) and the transferred equation (Young-modulus factor) by at least 0.05 on a mine it has not seen.
- **Method.** Site anchor = ln A plus the mean Kuznetsov design term over the site's blasts; within-site slopes on ln XB and ln H/B by least squares on site-centred values; the prediction centres the inputs on the
  planned design of the site, is shrunk toward the grand mean of the site means by a weight chosen by a nested leave-one-site-out, and is capped at the in-situ block (`docs/methods/17_shrunk-anchor.md`).
- **Evaluation.** Held out by site over the 91 blasts with resolvable geometry, each form against its declared comparator on the blasts both answered, with a site-resampled 90 percent interval of the difference, and
  the run with the twin of each held-out site removed from training.
- **Kill criterion.** `ANCHOR_KILL`, declared as data in the engine and pinned by its digest, **after** the exploration that found the method (its text and `declared_after_exploration` say so): supported if the margin
  of 0.05 holds and the interval is above zero, partial if the margin holds and the interval includes zero, refuted otherwise. Its guard is the protocol: the one tuned quantity is chosen inside the training sites.
- **Measured outcome.** Published-factor form supported, Young-modulus form partial (the numbers in the table above, read from the benchmark). With the twin of the held-out Reocin site removed the gain is kept
  (0.452 against 0.352; 0.306 against 0.284). Calibrating the transfer form with the first blasts of a held-out site (an empirical-Bayes shift of the site level by the revealed blasts' log errors, `docs/methods/17_shrunk-anchor.md`
  section 5) is judged by `CALIBRATION_KILL`, declared after the exploration that found it: a gain of at least 0.03 over the back-solved factor at three blasts, a gain at every count from one to five, and a lower error than the
  pooled rock factor at three. Supported: 0.192 against 0.235 and 0.230, the gains 0.053, 0.042, 0.043 and 0.042 at one, two, three and five blasts. Miami publishes no hole diameter and both arms abstain there. The published form reads a site constant the fitted arms never get; the Young-modulus form reads nothing of
  the target site beyond its inputs.

### BS-4, the scale-free Kuznetsov anchor

- **Hypothesis.** With the pattern ratios and the powder factor fixed, the Kuznetsov size scales with the square root of the burden, so the hole diameter enters the size as one number per site; learned across the
  training sites together with the in-situ block level, it answers a mine that publishes no diameter, and does so better than every learned arm that answers every blast, by at least 0.05, with the interval of
  the difference above zero and a lower error on the blasts without absolute geometry.
- **Method.** The diameter-free level is the site mean of a rock-factor line in ln E plus the Kuznetsov term at a unit hole diameter, plus a constant learned across the training sites; the block level is the site mean
  of ln XB plus a learned constant; the prediction mixes the two levels and the grand mean with weights chosen by a nested leave-one-site-out, adds the within-site response fitted inside sites, is capped at the block
  and carries a 90 percent interval from the spread of the inner held-out errors (`docs/methods/18_scale-free-anchor.md`). It reads four site means and no hole diameter.
- **Evaluation.** Held out by site over all 97 blasts against the best arm that answers every blast (chosen by the engine's rule and read from the artifact), with a site-resampled 90 percent interval of the difference,
  the six Miami blasts scored beside the comparator, the 91 blasts with geometry beside the transfer anchor, and the run with the twin of each held-out site removed.
- **Kill criterion.** `SCALE_FREE_KILL`, declared as data in the engine and pinned by its digest, **after** the exploration that found the method (its text and `declared_after_exploration` say so): supported if the
  margin of 0.05 holds, the interval is above zero and the error on the blasts without absolute geometry is below the comparator's; partial if the margin holds and one of the other two fails; refuted otherwise.
- **Measured outcome.** Refuted since the imputed-diameter arm (BS-5) answers every blast and scores 0.420 against its 0.236, so the unchanged rule names that arm as comparator and the arm is superseded; against quantile-boosting alone it was supported (0.236 against 0.049, difference 0.187, interval 0.048 to 0.484), and the pages state both from the artifact. The cap does the work on Miami: all six predictions equal the in-situ block, and predicting the block gives the same error.
  Where the diameter is known the transfer anchor is better (0.361 against 0.159 on 91 blasts). A sealed confirmation declared before the implementation, on five blasts of a mine outside the corpus (Granite-NE, a
  Young modulus below the range the rock-factor line was fitted on), **failed**: the arm's error was 0.276 against 0.024 for the Gaussian process, a uniform underprediction. The product shows the failure beside the
  verdict (`frontend/src/lib/fieldConfirmation.ts`, computed from the baked case).

### BS-5, the shrunk anchor with an imputed diameter

- **Hypothesis.** The transfer anchor lacks one number for a blast whose record has no hole diameter, half the logarithm of the diameter of the site, and that number can be taken from the training sites that publish
  one instead of being fitted to the measured sizes; the arm that does so answers every blast, keeps the transfer anchor's answer wherever the diameter is known, and beats every learned arm that answers every blast,
  by at least 0.05 with the interval of the difference above zero both in the plain and in the twin-excluded run, without losing to the scale-free anchor.
- **Method.** The fit is the transfer anchor's, so a blast without absolute geometry never enters it; at prediction a blast without geometry takes ln k1 as the Kuznetsov term at a unit hole diameter plus half the mean
  ln D, in metres, of the training sites that publish a diameter, each site weighing one, then the transfer anchor's site anchor, within-site slopes, shrinkage and cap at the block
  (`docs/methods/19_imputed-anchor.md`). It reads three site means and the imputed level; its interval is the predictive of BS-6.
- **Evaluation.** Held out by site over all 97 blasts against the best arm that answers every blast (chosen by the engine's rule and read from the artifact), with a site-resampled 90 percent interval of the difference,
  in the plain run and in the run with the twin of each held-out site removed; beside the scale-free anchor in both; the six Miami blasts; the 91 blasts with geometry beside the transfer anchor; and the mine outside the
  corpus, which publishes a diameter, so the arm equals the transfer anchor there.
- **Kill criterion.** `IMPUTED_KILL`, declared as data in the engine and pinned by its digest, **after** the exploration that found the method (its text and `declared_after_exploration` say so): supported if the margin of
  0.05 holds, the interval is above zero in both runs and the score is not below the scale-free anchor's; partial if the margin holds and one of the others fails; refuted otherwise.
- **Measured outcome.** Supported (the numbers in the tables above, read from the benchmark). Every Miami answer is the in-situ block, the cap binds, and the error is that of predicting the block. With the arm in the
  ladder the unchanged criterion of the scale-free anchor picks it as its comparator, and that verdict reads refuted (0.236 against 0.420): the imputed-diameter arm supersedes the scale-free anchor, and the product states it
  from the artifact. No mine outside the corpus that publishes no diameter is held to confirm the arm; the search is recorded as blocked on data.
  At five quarries outside the corpus whose fines were counted, with their printed diameter withheld, the arm uses its imputed one: mean absolute log error 0.166 at Barap and 0.946 to 1.046 at the other four, against 0.335 and 0.812 to 0.912 with the printed one (`external_methods`, `docs/methods/22_external-quarries.md`). Those numbers were seen before this line was written, confirm nothing, and the declared criterion was not evaluated on them; the pages state the limit.
  The technical report gives the scores of every predictor on those quarries in its own subsection (`manuscripts/technical-report/sections/06q-external-tr.tex`).

### BS-6, the censored predictive of the shrunk anchors

- **Hypothesis.** The three shrunk anchors can state how sure they are: a Student-t distribution of ln x50 centred on the point, with a scale built only from spreads measured out of campaign, gives a 90 percent interval
  that covers at least 0.85 of the held-out blasts with no blast of the campaign revealed and with three revealed, and scores a lower continuous ranked probability score than every learned arm that answers every blast
  with a distribution, by at least 0.03, with the site-resampled interval of the difference below zero in the plain and in the twin-excluded run, and a lower score at three revealed blasts than the pooled rock factor.
- **Method.** The anchor's fit holds tau2, the variance between campaign means of its inner held-out log errors, and sig2, the variance around a campaign's mean error. The scale squared is the campaign part (tau2, plus
  an imputation variance for a blast without a hole diameter, plus tau2 over the number of campaigns) plus sig2, the degrees of freedom are Welch-Satterthwaite's and real, and the distribution is censored at the
  logarithm of the block size, so the cap is an atom and the median is the point (`docs/methods/20_anchor-predictive.md`). The models files carry `predictive` and the interval of every fixture blast; the browser ports the
  Student-t distribution function and quantile from the engine.
- **Evaluation.** Held out by site over all 97 blasts against the arm with the lowest mean continuous ranked probability score among those that qualify (chosen by the engine's rule and read from the artifact), in the plain
  run and with the twin of each held-out site removed; the coverage and width at zero and at three revealed blasts; the interval score against quantile boosting, reported and not deciding; and the coverage by campaign.
- **Kill criterion.** `PREDICTIVE_KILL`, declared as data in the engine and pinned by its digest, **after** the exploration that found the predictive (its text says so): supported if the first clause holds with the
  coverage floor and the margin against the pooled rock factor; partial if the first holds and one of the others fails; refuted otherwise.
- **Measured outcome.** Refuted. The score is 0.2466 against 0.3544 for `gaussian-process`, a difference of -0.1079 beyond the margin, and the twin-excluded interval lies below zero, but the plain-run interval, -0.2323
  to +0.0007, has its upper end above zero. The coverage and the margin against the pooled rock factor hold. Coverage at zero revealed blasts is 0.887 overall and 0.36 at Mrica and 0.56 at Dongri-Buzurg, and the gain
  sits at Miami. The criterion was not edited, and the pages state the outcome and these limits from the artifact.

### BS-7, the mine hypotheses

- **Hypothesis.** A few measured blasts of a mine carry enough about its own spreads for the stated uncertainty of the next blast to be better than one spread for all mines, and what the mine works and its country lower the
  error when nothing is measured.
- **Method.** Under a hypothesis the logarithms of the sizes of a mine are jointly Gaussian around what all mines share, with one variance each for the level, the slope on the Kuznetsov design term, what blasts of like
  design share and the scatter of single blasts. The four tables of weights are learned by expectation maximisation over the mines; the measured blasts give each of the 450 hypotheses a new weight and condition it, and the
  answer is the mixture (`docs/methods/23_mine-hypotheses.md`). The prior travels in the benchmark artifact and the browser computes the answer.
- **Evaluation.** Thirty-seven sites from 22 papers that no version of the method had been scored on (the sizes of two blasts each at five of them had been read in notes), scored on the blasts not revealed over 40 draws, against the mean of the measured blasts, a rock factor solved from
  them, the shrunk anchor and the learners told the same two facts; sites and papers resampled.
- **Kill criterion.** The four declared questions, fixed before any size of those sites was scored and pinned by the digest `e000e3d7e125c1fbc45b6ebcb4b3be43434043321ba8ade50c68a552ebaa592d`. A question is refuted unless
  every interval that decides it lies below zero.
- **Measured outcome.** The stated uncertainty after one to three measured blasts is supported, with sites and with papers resampled. What the two facts add with nothing measured is supported with sites resampled and refuted
  with papers resampled. Both questions on the size, after one to three and after five to twenty blasts, are refuted. An ablation made after the test (129 sites, each held out with its paper) says that the gain comes from
  what the other mines teach: with the weights never revised the score of the distribution moves by 0.0007 after one to three measured blasts, an interval that includes zero, and by 0.0038 after five or more. No test covers
  the prior that ships, which was learned again with the test sites.

### BS-8, the percent under one size

- **Hypothesis.** The percent a mine measures under its crusher's or its loader's size, read as a mean size with the average spread of the curves of other mines, carries enough for the mine hypotheses to predict the next percent
  better than the mean of the measured ones and than a rock factor solved from them.
- **Method.** One line, `ln x50 = ln s - v g(p)`, in and out, with the spread `v` of 61 mines whose papers print their curves; the mine hypotheses in between, unchanged. After the test, the variance of each hypothesis grows by the
  variance of `v` between and within mines times `g` squared at the predicted percent (`docs/methods/24_share-passing-one-size.md`). The browser computes the answer from the benchmark artifact.
- **Evaluation.** Twenty mines from 20 papers, none of them among those the prior learned from (at two of them part of the data had been seen by mistake, and the declaration says so), 181 blasts, scored on the blasts not measured over 40 draws of one to three measured
  ones, in points of percent; mines and clusters of mines resampled.
- **Kill criterion.** The two declared questions, fixed before any percent was scored and pinned by the digest `7a991b04dfe78ca5a165e61add09f2beedefbadb6472f83d81f12079e112775f`. Each is refuted unless every interval that decides it lies below
  zero; the second also asks for stated 90 percent intervals that hold 80 to 97 percent of the blasts.
- **Measured outcome.** The percent is supported, with mines and with clusters resampled: 10.7 points of error, 1.6 below the mean of the measured percents and 0.7 below the solved rock factor; against that factor with Cunningham's uniformity index the
  gain, 0.5, is not certain. The uncertainty as it was tested is refuted: its intervals held 73.5 percent of the blasts. The wider interval that ships held 90.0 percent at the same mines after they were opened, and no declared test covers it.

### BS-9, the whole size curve

- **Hypothesis.** The curves a mine measured, read as a mean size and two spreads that start at those of other mines, carry enough to state the size at every percent of the next pile with an uncertainty better than that of three practices: the
  mean of the measured curves, and a rock factor solved from them with Cunningham's uniformity index or with the measured one.
- **Method.** `ln x_p = ln x50 + v g(p)`, with one spread `v` over the mean size and one under it; `v = m + (mean of the measured - m) k b2 / (k b2 + w2)` after `k` curves, from 61 mines for the blocks and 55 for the fines; the mean size from the mine
  hypotheses, unchanged; the variance of what stays unknown of `v`, and its covariance with the mean size, at each percent (`docs/methods/25_whole-size-curve.md`). The browser computes the answer from the benchmark artifact.
- **Evaluation.** Nineteen mines from 18 papers, none of them among those the method learned from (at seven of them one percent per blast had been scored the same day, for BS-8), 125 blasts, seven percents from 10 to 90, up to ten draws of one to three
  measured curves; scores of the logarithm of the size; mines and papers resampled, the two papers of one author taken as one.
- **Kill criterion.** The three declared claims, fixed before any curve was scored and pinned by the digest `d98e06c5b72f420770285c9882f75455e6437c58360f67c7203f8c32b05c614b`. The main one, on the distribution over the whole curve, is refuted unless its
  three intervals lie below zero and the stated 90 percent intervals hold 80 to 97 percent of the sizes.
- **Measured outcome.** The main claim is supported with mines resampled, narrowly (0.246 against 0.260 for the mean of the curves, the interval of the difference ending at -0.0002), and not supported with papers resampled, where it ends at 0.00001. The same at 80
  and 90 percent alone is supported under both. The size without its uncertainty is supported in part with mines and not with papers. The intervals held 84 percent. The first run had read six mean sizes otherwise than the declaration says and
  gave the main claim as supported with papers too; an independent review found it and the test was scored again. A fourth practice, the solved rock factor with the mean shape of the measured curves, was declared for its size alone; given an
  uncertainty after the test it is level with the method at these mines, and which of the two is better is open.

## Novel contributions

Content the product adds that is not a method of the ladder: a protocol, with its own evidence.

| id | contribution | evidence | goes beyond |
|---|---|---|---|
| NC-1 | The evaluation protocol of the learned tier: whole campaigns held out, intervals that resample campaigns, a criterion declared before the run and pinned by a hash, and the same protocol applied to the two proposed methods, whose criteria are pinned too. | `data/derived/benchmark.json` (`kill_criterion`, `verdict`, `protocols.leave-one-site-out`): every learned arm loses most of its random-split score and no arm outside the in-sample ones has an interval above zero. | Sui et al. 2025, https://doi.org/10.3390/app15031254 (one random 80/20 split) and Roberts et al. 2017, https://doi.org/10.1111/ecog.02881 |
