# Fragmenta

**Live: [fragmenta.fasl-work.com](https://fragmenta.fasl-work.com)**

[![CI](https://github.com/fsantibanezleal/CAOS_Fragmenta/actions/workflows/ci.yml/badge.svg)](https://github.com/fsantibanezleal/CAOS_Fragmenta/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Fragmenta predicts the mean fragment size x50 of a bench blast from its design and its rock, with ten
published predictors from the 1973 Kuznetsov equation to the 2025 stacking ensemble, and measures what
each prediction is worth at a mine the model has not seen. It is a test bench over 97 published bench
blasts from ten campaigns in five countries, with two published hold-outs and five field blasts outside
the corpus envelope, and a web application where every model, the learned ones included, recomputes
live on a design you change.

It is for blast engineers deciding how far to trust a fragmentation prediction, for researchers
comparing a predictor on this corpus, and for anyone citing one of the published scores. It is not a
mechanistic simulator and not a production design tool.

## Areas

The repository by area. Each row names its folder, says whether the area is active or dormant, and points to the area's own README or document.

| Area | Folder | Status | What it holds |
|---|---|---|---|
| Web | [frontend/](frontend/) | active | The React and Vite application on the shared CAOS app shell (`@fasl-work/caos-app-shell`, pinned exactly in `frontend/package.json`): the routes Landing, App, Introduction, Methodology, Implementation, Experiments and Benchmark, the TypeScript closed forms, the portable-model walker and the browser gate. Run it with `npm run dev` in `frontend/`; the routes are described in [The application](#the-application). |
| API | [app/](app/) | dormant: this solution does not require it at the moment, because the committed documents are served as static files | A read-only FastAPI service over the committed documents, GET only, answering 503 with the declared state when a document is absent. It is never deployed; its contract tests run in the suite. See [app/README.md](app/README.md). |
| Core pipelines | [data-pipeline/](data-pipeline/) | active | The case registry and the staged bake: ingest, preprocess, dataset, features, train, infer, evaluate, export with each scope's portable models, validate, then the benchmark. Bake with `python data-pipeline/run.py` and re-check what is on disk with `python data-pipeline/run.py --validate`. |
| Packages | [blastfrag on PyPI](https://pypi.org/project/blastfrag/) | active | The engine `blastfrag`, the only package the product consumes for its methods, published separately and pinned exactly in `requirements-precompute.txt`; its repository is [CAOS_BlastFrag](https://github.com/fsantibanezleal/CAOS_BlastFrag). It also ships the 32 blasts of five external sites whose fines were counted and two published models fitted on sieved blasts (the fragment size-energy fan model and xP-frag), which the product reports on [its method page](docs/methods/21_published-sieved-models.md), and the prior and the declared tests of the [mine hypotheses](docs/methods/23_mine-hypotheses.md), of [the percent under one size](docs/methods/24_share-passing-one-size.md) and of [the whole size curve](docs/methods/25_whole-size-curve.md). Its `external_report()` also scores every predictor of the benchmark on those 32 blasts, reported on [the external quarries page](docs/methods/22_external-quarries.md). The product declares no package of its own. |
| Notebooks | [notebooks/](notebooks/) | active | Twenty-nine didactic notebooks, each in [English](notebooks/en/README.md) and in [Spanish](notebooks/es/README.md), in seven topics from the data to calibrating a new mine with its first blasts, executed on the product's own data with the engine. How to run them is in [notebooks/README.md](notebooks/README.md). |
| Data | [data/](data/) | active | The three sources with their licence classes (see [Data and licence](#data-and-licence)) and the committed derived artifacts under `data/derived/`: 16 case artifacts, 11 models files, the benchmark and the index, content-addressed. The five external fines-counted sites (32 blasts) are package data of the engine, not files of this repository; their scores are the `published_sieved` object (the two published models) and the `external_methods` object (every predictor of the benchmark) of the benchmark. See [data/README.md](data/README.md). |
| Contracts | [docs/contracts/](docs/contracts/) | active | The contract catalog with one JSON Schema per committed document, the versions lock, the examples and fixtures, and the OpenAPI document of the dormant API. See [docs/contracts/catalog.md](docs/contracts/catalog.md). |
| Documentation | [docs/](docs/) | active | The wiki (methods, protocols, data, relevance, results, architecture, frameworks, cases, guides) and the design area with the software design document. Start at [docs/README.md](docs/README.md). |
| Tests and gates | [tests/](tests/), [scripts/](scripts/) | active | The Python suite, the adversarial tests that attack the guards with planted defects, and the guard scripts; the table in [Tests and gates](#tests-and-gates) lists each check and where it runs. |
| Deploy | [deploy/](deploy/) | active | The GitHub Pages deploy of `fragmenta.fasl-work.com`: the one deploy place, the custom-domain notes and what the workflow verifies, never credentials. See [deploy/README.md](deploy/README.md). |

## The result

Every predictor runs under three protocols on the same rows: 100 random 80/20 draws (the protocol the
literature reports), 100 draws after collapsing repeated input vectors, and ten whole-campaign hold-outs
with intervals from resampling campaigns. The learned tier is judged by a fixed, test-pinned criterion:
positive variance explained under leave one site out, and at least 0.10 above the null.

<!-- facts:verdict -->
Over every blast (97), the best learned arm held out by site is quantile boosting at 0.049 (-1.45 to 0.49), and the criterion is met. Over the 91 blasts with resolvable geometry it is stacking ensemble at 0.034 (-1.81 to 0.54), 0.266 above the null, and the criterion is met. The null's held-out predictions correlate with the measurements at -0.79.
<!-- /facts -->

<!-- facts:protocol-gap -->
Median over the learned arms of the random 80/20 median minus the site-held-out score: 0.860; per arm from 0.447 (pooled rock factor with a site-centred residual) to 4.940 (support vector, polynomial).
<!-- /facts -->

<!-- facts:published-splits -->
- stacking ensemble: published 0.943 on one random split; the reproduced draws have a median of 0.703, and 100 of 100 fall below the published figure.
- support vector, polynomial: published 0.578 on one random split; the reproduced draws have a median of 0.395, and 83 of 100 fall below the published figure.
<!-- /facts -->

What that supports, and what it does not:

- **The learned models lose most of their random-split score when a whole campaign is held out**, on
  both row sets and for every learned arm. Collapsing duplicated inputs does not explain the gap; the
  shared campaign does.
- **With ten campaigns, no arm that was not fitted on the corpus itself has a site-resampled interval
  above zero.** The Kuznetsov equation scores about 0.30 under every protocol, and about the same with
  its rock factor predicted from the modulus over the other sites, so its score is not borrowed from the
  held-out site; its interval still spans zero.
- **The published regression's held-out score is in sample**: its source fitted it on these same 97
  blasts. Refitted without each site, the same functional form collapses.
- **The learned tier meets the criterion as written, and the margin is not evidence of skill.** The best
  learned arm, quantile boosting, is above zero and 0.10 above the null on every blast, and its
  site-resampled interval spans zero. The null's own held-out predictions are anti-correlated with the
  measurements (-0.79), so a margin over it measures how badly the null fails, not how well an arm
  predicts. The Miami campaign (six blasts, no recoverable geometry) still decides which row set is read.
- **Two methods of this product were tested against declared criteria and both are refuted.** The partially
  pooled rock factor keeps its intervals calibrated and lowers the error with a few measured blasts, and it
  scores below the floor at a mine it has not seen:

<!-- facts:verdict-pooled -->
> The partially pooled rock factor is refuted by its declared criterion. At zero revealed blasts it scores 0.177 against a floor of 0.278, and its 90 percent intervals cover 0.912 of the held-out blasts (floor 0.80). At three revealed blasts the median site's absolute log error is 0.230 against 0.308 for the transfer arm with none, a gain of 0.078 (needed 0.05).

| clause | value | floor | passes |
|---|---|---|---|
| score at zero revealed blasts | 0.177 | 0.278 | no |
| coverage of the 90 percent intervals | 0.912 | 0.80 | yes |
| gain of three revealed blasts, median site absolute log error | 0.078 | 0.05 | yes |

The criterion, declared as data before the first scored run, has the SHA-256 digest `7985d3a9ff3a8ab737a8b40147613d0869db408641efef9f5c3465dd3e0d9310`.
<!-- /facts -->

  The site-centred residual learner, which sees only what varies inside a mine, does not beat the best
  Kuznetsov arm:

<!-- facts:verdict-residual -->
> The site-centred residual learner is refuted by its declared criterion. On the all row set it scores 0.200 against 0.352 for kuznetsov-capped, a difference of -0.152 (95 percent interval -0.675 to 0.134): the within-site response is not learnable from ten sites: the interval of the difference includes zero. On the geometry row set it scores 0.200 against 0.352 for kuznetsov-capped, a difference of -0.152 (95 percent interval -0.675 to 0.134): the within-site response is not learnable from ten sites: the interval of the difference includes zero. Finding: the within-site response is not learnable from ten sites.

| row set | score | best arm of the Kuznetsov family | its score | difference | site-resampled 95 percent interval | reading |
|---|---|---|---|---|---|---|
| all | 0.200 | Kuznetsov mean size, capped at the in-situ block (declared) | 0.352 | -0.152 | -0.675 to 0.134 | the within-site response is not learnable from ten sites: the interval of the difference includes zero |
| geometry | 0.200 | Kuznetsov mean size, capped at the in-situ block (declared) | 0.352 | -0.152 | -0.675 to 0.134 | the within-site response is not learnable from ten sites: the interval of the difference includes zero |

The criterion has the SHA-256 digest `bd8c58ad1809a3deb118fb0da92e4ade752b55cf3e6dc4373a69807fb7b9fca1`.
<!-- /facts -->

  How many measured blasts at a new mine are worth having is answered by the k-shot curve in
  [the proposed methods](docs/results/07_proposed-methods.md), beside the two published interval methods
  (Gaussian process, quantile boosting) scored under the same coverage.
- **After one to three measured blasts of a new mine, the mine hypotheses state a better uncertainty than the usual
  practices, and not a better size.** This method of the product learned from 139 mines and quarries, and it is not an arm
  of the three protocols. Its declared test used 37 sites outside its training data, scored once. At the 25 of them with
  three blasts or more, the distribution of the next blast scored better than the mean of the measured sizes and than a rock factor solved from them, each with a
  normal spread, and its 90 percent intervals held 0.885 of the blasts. Both questions on the size were refuted. What the rock and the
  country add with nothing measured holds with sites resampled and not with papers resampled. Most of the gain comes
  from the other mines and little from the reweighing by the measured blasts, and no test covers the prior that
  ships, which was learned again with the test sites ([the mine hypotheses](docs/methods/23_mine-hypotheses.md)).
- **A mine that measures only the percent of its pile under one size gets a better percent than from the usual practices.**
  Many mines report what their crusher or their loader takes and never a mean size. Turned into mean sizes and back, those percents let the mine
  hypotheses answer them. In a declared test at 20 mines, 18 of them in Indonesia, the percent predicted after one to three measured blasts missed by
  10.7 points on average, 1.6 less than the mean of the measured percents and 0.7 less than a rock factor solved from them, both with intervals
  below zero. The interval it stated that day was refuted: it held 73.5 percent of the blasts. The one that answers now is wider and no declared test covers
  it ([the percent under one size](docs/methods/24_share-passing-one-size.md)).
- **A mine that keeps the size curves of its piles gets the whole curve of the next one, as a distribution that scored a little better than
  the usual practices.** In a declared test at 19 mines of six countries, after one to three measured curves, the error score of the size at every percent with its uncertainty was 5 percent lower than that of the mean of the measured curves, and lower is better.
  The claim is supported when mines are resampled and not when papers are; at 80 and 90 percent of the pile it holds under both. The size alone was supported only in part, the fines gain nothing, the 90 percent intervals held 84 percent where those of the practices held 88 to 90,
  and a practice scored after the test, the rock factor solved from the measured blasts with the mean shape of their curves, does as well at those mines, and
  its sizes came closer at four quarries that sieved their fines ([the whole size curve](docs/methods/25_whole-size-curve.md)).
- **Each arm is also scored on the rows every size-predicting arm answers**, so two arms can be
  compared on the same blasts. That score is reported beside the arm's own and never decides the
  verdict, because those rows are selected by the arms' own refusals
  ([every arm](docs/results/02_every-arm.md)).

The numbers in this section are rendered from the committed benchmark by
`scripts/build_docs_results.py`, and a test fails if they go stale. Every tool's role and evidence is
in [docs/relevance.md](docs/relevance.md); the full tables are in [docs/results.md](docs/results.md).

## Other findings

- **The corpus had five transcription errors** against the published tables, two on the measured size.
  The paper prints its own summary statistics; the integrity gate now reproduces them on every load.
- **The corpus is dimensionless, so the Kuznetsov equation could not run on it.** The source prose gives
  a hole diameter for eight of ten campaigns, a ninth follows from its bench height, and the
  reconstruction holds against all fifteen dimensional constraints the same prose states.
- **The rock factors both papers say they estimated were never printed.** Back-solved from the published
  predictions, they barely vary within a site, which checks the reconstruction in turn.
- **The published equations beat their own papers' tables** on both published hold-outs; where the two
  papers disagree, the recomputation matches the 2010 figure on four of five rows.
- **The published network's hold-out score is not robust to the seed**: reproduced to its specification
  over 30 seeds, every seed falls below the published figure. Nor is its width the one its own
  protocol picks, and held out by site no width does better than the null:

<!-- facts:width-sweep -->
Reproduced on the 2012 hold-out, the source's width selection picks 8 hidden units for the high-modulus group and 11 for the low, against the published 9 and 7. Held out by site, every width from 6 to 15 scores from -1.486 to -0.568, and the published pair -0.626; the null, which predicts the training mean, scores -0.216.
<!-- /facts -->

- **The Kuznetsov equation can predict a mean size larger than the in-situ block it breaks.** Capping
  it at the block is a declared choice, not a published relation, so it is benchmarked as its own arm
  beside the uncapped one:

<!-- facts:cap -->
The cap binds on 3 corpus blasts, where the Kuznetsov prediction exceeds the in-situ block: Rc1 predicted at 0.720 m against a 0.68 m block and measured at 0.46 m; Rc2 predicted at 0.765 m against a 0.68 m block and measured at 0.48 m; Rc3 predicted at 0.806 m against a 0.68 m block and measured at 0.48 m. Held out by site it moves the Kuznetsov predictor from 0.311 to 0.352 (site-resampled interval -0.95 to 0.74), and the median of the random draws from 0.303 to 0.399.
<!-- /facts -->

## The application

| Route | What it is |
|---|---|
| Landing (`/`) | opens the Introduction on its executive view: the problem of blast fragmentation framed for a decision maker, from `content/executive.json`, with its three illustrations and a linked source for every figure |
| App (`/app`) | the shell's case workbench for one case: Predict (parity and every model's score), Distribution (the curves, and P80 against a crusher specification), Design (the response surface over burden and spacing, every model live on your design, the reconstructed bench in 3D, the two sieve-fitted models, and the next blast of a mine from its own measured blasts), Rock, Compare the variants, The case. Focus mode (`?focus=1`, or the Focus control) gives the open group the whole viewport; Escape returns, and an old `/focus/<id>` link forwards here |
| Introduction | two views: the executive view first, then the technical one (the problem, the relations, the question, the data, the scope) |
| Methodology | every predictor term by term, with its source, and the protocols and metrics |
| Implementation | the data and the gate, the geometry, the bake, leakage control, the live lanes, the deploy |
| Experiments | the design, the metrics, coverage, protocol sensitivity, per site, the design response, diagnostics |
| Benchmark | the verdict, every arm, the published hold-outs, the network seeds, robustness, a live re-scoring in the browser, provenance and caveats |

English and Spanish, light and dark. Every number on the documentation pages is read from the committed
artifacts.

## Quick start

```bash
python -m venv .venv
.venv/Scripts/pip install -r requirements-precompute.txt -r requirements-dev.txt   # .venv/bin/ on Linux and macOS

python data-pipeline/run.py             # bake the cases, the models and the benchmark
python data-pipeline/run.py --validate  # re-check what is on disk
pytest                                  # tests against the committed artifacts

cd frontend && npm ci
npm test                                # parity of the browser engine and the portable models
npm run dev                             # http://localhost:5173
```

`scripts/setup.*`, `scripts/dev.*`, `scripts/precompute.*` and `scripts/smoke.*` wrap these for
PowerShell and bash. The engine is published separately: `pip install blastfrag`.

## Tests and gates

| Check | Command | Where it runs |
|---|---|---|
| Python tests (pipeline, contracts, docs generators, framework examples, guards) | `pytest` | before every push |
| parity and portable models | `cd frontend && npm test` | CI and the deploy |
| release gate on the artifacts | `python data-pipeline/run.py --validate` (`scripts/check_artifacts.py`) | after every bake, and in the deploy |
| browser gate (every route, tab, theme, language; figure, drawing, table, tab-strip and footer measurement; the App again at 390 and 768 px) | `npm run gate:browser -- --url http://localhost:4173`, once as is and once with `GATE_FONTS=dejavu` (the deploy runner's fonts) | before a push, and in the deploy on the build it publishes |
| the base's measured gate (`caos-shell-gate`: reach, the drawn share of the viewport, control reactivity, at five sizes, both themes and languages) | `cd frontend && npm run gate` | before a release |
| the shell gate with Focus mode required | `cd frontend && npm run gate` always passes `--require-focus` | before a release |
| lint, guards, content standards, Spanish accents, CI budget | `ruff check data-pipeline tests scripts`, `python scripts/check_*.py` | CI |
| the design document: sections, requirements with live gates, a validation file per feature | `python scripts/check_sdd.py` | CI |
| the technology table is the pinned dependencies | `python scripts/check_tech_matrix.py` | CI |
| the contract catalog, readiness, versions and documents | `python scripts/check_contracts.py docs/contracts/catalog.md --repo-root .`, `check_readiness.py`, `check_contract_versions.py`, `check_documents.py`, `check_skeleton.py docs/contracts/catalog.md` | CI |
| the guards themselves, attacked with planted defects | `python -m pytest tests/adversarial -q` | CI |

CI never trains, bakes or runs the Python suite (ADR-0074); the deploy verifies and publishes the
committed artifacts.

## How it is built

The science lives in **[blastfrag](https://github.com/fsantibanezleal/CAOS_BlastFrag)**, a separately
published package this product pins exactly and consumes. This repository holds the product, laid out by
the areas above: the pipeline in `data-pipeline/`, the committed evidence in `data/derived/`, the application in `frontend/`,
the notebooks that teach the methods in `notebooks/`, and the documentation in `docs/`.

Offline training and measurement, replay of committed artifacts, and two live lanes in the browser (the
closed forms, held to the bake by a parity test; the fitted models, walked exactly from their exported
form and held to the original models by fixtures). See [docs/architecture.md](docs/architecture.md).

## Data and licence

| Set | Rows | Source |
|---|---|---|
| training corpus | 97 | Hudaverdi, Kulatilake and Kuzu 2010, [doi:10.1002/nag.957](https://doi.org/10.1002/nag.957) |
| published hold-outs | 14 | two published sets, [doi:10.1002/nag.957](https://doi.org/10.1002/nag.957), [doi:10.1007/s10706-012-9496-3](https://doi.org/10.1007/s10706-012-9496-3) |
| field blasts | 5 | Sui et al. 2025, [doi:10.3390/app15031254](https://doi.org/10.3390/app15031254), CC BY 4.0 |

Numeric values are experimental facts reused with citation; the articles are not redistributed, and a
guard fails the build if one is committed. The data contract (fields, units, bounds, extrapolation,
missing values, outliers) is in [docs/data/04_data-contract.md](docs/data/04_data-contract.md).

## Scope

No mechanistic simulation (discrete-element, grain-based or hybrid stress models), no non-ideal
detonation, no flyrock, ground vibration or comminution model. The initiation sequence of the bench view
(the App's Design group) is drawn and enters no prediction: the timing factor of the modified Kuznetsov model is a scalar.
Constants that no held source prints, such as that timing factor and the crush-zone branch, are user
parameters with stated ranges. Those distribution shapes are not validated here: the corpus of the benchmark prints no size
curve, and the measured curves of other mines that [the whole size curve](docs/methods/25_whole-size-curve.md) rests on were not used to score them.

At five quarries outside the corpus whose fines were counted, with no measured blast there, the predictor that answers
every design was 2.3 to 2.5 times too coarse at four and 1.4 times too fine at the fifth with the hole diameter known,
and its 90 percent interval held about half of the blasts at the four. One measured blast of the quarry brought its mean
absolute log error from 0.754 to 0.279; the cause of the offset is not established, and these numbers describe five
quarries and test no method ([the external quarries](docs/methods/22_external-quarries.md)).

## Documentation

[docs/README.md](docs/README.md) is the index: methods, protocols, data, relevance, results,
architecture, frameworks (each with installation, usage and applying pages, and runnable examples),
cases and guides.

## Manuscripts

Both are written in LaTeX in [manuscripts/](manuscripts/), their tables and figures generated from the committed
artifacts by the scripts beside them, and published on Zenodo under CC BY 4.0:

- Technical report, *Closed-form and learned predictors of mean fragment size in bench blasts, compared under random
  and whole-site validation on 97 published blasts*: concept DOI
  [10.5281/zenodo.24945934](https://doi.org/10.5281/zenodo.24945934) (always the latest version; v0.13.000 is
  [10.5281/zenodo.25168012](https://doi.org/10.5281/zenodo.25168012)).
- *Site-level predictors of blast fragmentation at an unseen mine: a shrunk Kuznetsov anchor with an imputed hole
  diameter supported, its censored predictive refuted at the noise boundary, and partial pooling of the rock factor
  refuted*: concept DOI [10.5281/zenodo.24945943](https://doi.org/10.5281/zenodo.24945943) (v0.02 is
  [10.5281/zenodo.25168013](https://doi.org/10.5281/zenodo.25168013); v0.01, published under its earlier title on
  partial pooling and a site-centred residual learner, is [10.5281/zenodo.24945944](https://doi.org/10.5281/zenodo.24945944)).

## Licence

MIT. See [LICENSE](LICENSE). The engine, blastfrag, is MIT as well.
