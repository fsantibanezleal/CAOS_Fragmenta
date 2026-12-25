"""The cross-case bake: the protocol sweep, the published reproductions, the seed sweep, diagnostics.

This artifact is what the Benchmark and Experiments pages read. It is deliberately separate from the
per-case artifacts: a case answers "what does each model say about THIS blast", and this answers
"across every blast we have, which model is actually worth trusting", and mixing the two on one
screen is how a workbench turns into a summary table.

Schema v2 (0.05.000) carries what the engine's 0.3.0 benchmark measures: the spread of 100 random
draws per arm, every leave-one-site-out score on two supports with a site-resampled interval, the
error on each held-out site, every out-of-fold prediction, what each arm was fitted on, and the
diagnostics. Every number a page shows about the corpus as a whole comes from here.

Schema v3 (0.06.000) adds what the engine's 0.4.0 measures: the capped classical arm (a declared choice),
every arm's score on the rows every size-predicting arm answered (`common`, reported beside the declared
supports and never deciding the verdict), and the network's hidden-width sweep.

Contract 2.1.0 (the engine 0.5.0 integration) adds what the engine's 0.5.0 measures: the four added arms
(the pooled rock factor, the site-centred residual, the Gaussian process and quantile boosting) in every
protocol, the 90 percent intervals and the distribution scores of the arms that return one, the k-shot
calibration curve, the prior sweep and the posterior predictive check of the pooled rock factor, the residual
learner's search, partial dependence and comparison with the Kuznetsov family, the twin-excluded sensitivity,
and the verdict of each of the two proposed methods on its own declared criterion
(``verdict.proposed_methods``, every sentence in both languages). Every v3 field keeps its place and meaning.
"""

from __future__ import annotations

from pathlib import Path

import blastfrag as bf

from .. import __version__, reasons, verdict_texts
from ..core import units_gate
from ..core.jsonio import write_json
from . import mine_hypotheses, share_passing, size_curve
from .export import digest, validate_document

__all__ = ["BENCHMARK_SCHEMA", "SITE_MEASUREMENT", "build", "write"]

#: The schema id stays v3: contract 2.1.0 only adds fields (a minor bump).
BENCHMARK_SCHEMA = "fragmenta.benchmark/v3"

#: How each campaign measured its fragment sizes, ONLY where the source says so. Hudaverdi,
#: Kulatilake and Kuzu 2010 section 3 states it for the two Istanbul quarries and for Soma; for the
#: other campaigns the corpus reuses sizes from the original studies without restating the method.
SITE_MEASUREMENT: dict[str, str] = {
    "Akdaglar": "Wipfrag image analysis, multiple images per muckpile (stated)",
    "Ozmert": "Wipfrag image analysis, multiple images per muckpile (stated)",
    "Soma": "image analysis software (stated)",
}


def _score_block(result: bf.Score) -> dict:
    return result.as_dict()


def _bilingual_per_site(per_site: dict) -> dict:
    """The per-site rows with the abstention reason in both languages (BL-039).

    The engine writes the reason of an arm that answered no row of a site as English text; it goes through the
    reason catalogue, and a text the catalogue does not know stops the bake.
    """
    out = {}
    for site, entry in per_site.items():
        entry = dict(entry)
        if entry.get("abstain_reason") is not None:
            entry["abstain_reason"] = reasons.from_engine(entry["abstain_reason"])
        out[site] = entry
    return out


def _protocols(document: dict) -> dict[str, dict]:
    """The engine document's protocols, in the shape the pages read (every v3 field in its place).

    The engine keeps ``score`` and ``detail`` apart; the artifact flattens them. An arm that returns an
    interval (engine 0.5.0) also carries its 90 percent intervals by blast, its distribution scores in
    ``supports`` and, where the arm searched its settings, what it chose per fold.
    """
    out: dict[str, dict] = {}
    for name, protocol in document["protocols"].items():
        block: dict = {"n_folds": protocol["n_folds"], "repeated": protocol["repeated"], "arms": {}}
        for arm, row in protocol["arms"].items():
            detail = row["detail"]
            if protocol["repeated"]:
                cell = {
                    "tier": row["tier"],
                    # The figure to quote for a repeated protocol is the median draw.
                    "r2_identity": _headline(row),
                    "seed0": row["score"],
                    "repeats": detail["repeats"],
                    "rmse_repeats": detail["rmse_repeats"],
                    "draws": detail["draws_r2_identity"],
                    # The same draws on the rows every size-predicting arm answered (engine 0.4.0).
                    "common": detail["common"],
                }
                for key in ("distribution_repeats", "selection_counts"):
                    if key in detail:
                        cell[key] = detail[key]
            else:
                cell = {
                    "tier": row["tier"],
                    **row["score"],
                    "supports": detail["supports"],
                    "per_site": _bilingual_per_site(detail["per_site"]),
                    "predictions": detail["predictions"],
                    "common": detail["common"],
                }
                for key in ("intervals_90_m", "fit_summaries", "selection_counts"):
                    if key in detail:
                        cell[key] = detail[key]
            block["arms"][arm] = cell
        out[name] = block
    return out


def _headline(row: dict) -> float | None:
    """The figure to quote for a repeated protocol: the median draw, else the first draw's score."""
    repeats = row["detail"].get("repeats")
    if repeats and repeats.get("n"):
        return float(repeats["median"])
    return row["score"]["r2_identity"]


def _extensions(document: dict) -> dict:
    """What the proposed methods add beside the arms, with every abstention reason in both languages."""
    out = dict(document.get("extensions") or {})
    twin = out.get("twin_excluded")
    if twin:
        twin = dict(twin)
        twin["arms"] = {
            name: {**arm, "per_site": _bilingual_per_site(arm["per_site"])}
            for name, arm in twin["arms"].items()
        }
        out["twin_excluded"] = twin
    predictive = out.get("anchor_predictive")
    if predictive:
        predictive = dict(predictive)
        predictive["candidates"] = {
            name: {**row, "reason": None if row["reason"] is None else reasons.from_engine(row["reason"])}
            for name, row in predictive["candidates"].items()
        }
        out["anchor_predictive"] = predictive
    return out


def _verdict(document: dict) -> dict:
    """The engine's verdict with the proposed methods' sentences in both languages (see ``verdict_texts``)."""
    verdict = dict(document["verdict"])
    if "proposed_methods" in verdict:
        verdict["proposed_methods"] = {
            name: verdict_texts.bilingual_verdict(name, row)
            for name, row in verdict["proposed_methods"].items()
        }
    return verdict


def _pooled_site_factors(corpus) -> dict[str, dict]:
    """Each site's rock factor under the partially pooled fit on every site (median and 90 percent interval).

    A site the fit holds (the sites with resolvable geometry) has its own posterior; any other site is
    placed on the population line at its Young modulus, and the entry says which.
    """
    import math

    arm = bf.default_arms()["pooled-rock-factor"]().fit(corpus)
    out: dict[str, dict] = {}
    for site in sorted({b.site for b in corpus}):
        first = next(b for b in corpus if b.site == site)
        known = site in arm._index  # the engine keeps the fitted sites here and has no public accessor
        mixture = (
            arm.posterior.known_site_theta(arm._index[site])
            if known
            else arm.posterior.new_site_theta(math.log(first.E_GPa))
        )
        low, median, high = (math.exp(q) for q in mixture.quantiles([0.05, 0.5, 0.95]))
        out[site] = {
            "median": median,
            "low_90": low,
            "high_90": high,
            "basis": "site posterior" if known else "population line at the site's modulus",
        }
    return out


def build(
    *,
    seed: int = 0,
    n_seeds: int = 30,
    n_repeats: int = 100,
    n_boot: int = 2000,
    extensions: bool = True,
) -> dict:
    """Run every cross-case experiment the product reports.

    ``n_seeds`` is the width of the network reproduction sweep: thirty, the width the engine's own
    test pins, so the figure a page quotes and the figure the package asserts are the same run.
    ``extensions`` runs what the two proposed methods add (the k-shot curve, the prior sweep, the residual
    search, the twin-excluded sensitivity); without it their verdicts say "not evaluated", never nothing.
    """
    from blastfrag.diagnostics import (
        PUBLISHED_IMPORTANCE,
        grouped_resampling_importance,
        native_importance,
        outlier_screen,
    )

    corpus = bf.load_training_corpus()
    arms = bf.default_arms()
    sweep = bf.run_benchmark(
        corpus, arms, seed=seed, n_repeats=n_repeats, n_boot=n_boot, extensions=extensions
    )
    document = sweep.to_document()
    protocols = _protocols(document)

    transfer = bf.KuznetsovTransfer().fit(corpus)
    sites = sorted({b.site for b in corpus})
    pooled_factors = _pooled_site_factors(corpus)
    site_meta = {}
    for site in sites:
        rows = [b for b in corpus if b.site == site]
        geometry = bf.SITE_GEOMETRY.get(site)
        site_meta[site] = {
            "n_blasts": len(rows),
            "mean_x50_m": sum(b.x50_m for b in rows) / len(rows),
            "E_GPa": sorted({b.E_GPa for b in rows}),
            "mine": geometry.mine if geometry else None,
            "rock": geometry.rock if geometry else None,
            "hole_diameter_mm": geometry.hole_diameter_mm if geometry else None,
            "rock_factor_recovered": bf.SITE_ROCK_FACTOR.get(site),
            "rock_factor_transfer": transfer.rock_factor_for(rows[0].E_GPa),
            "rock_factor_pooled": pooled_factors[site],
            "measurement": SITE_MEASUREMENT.get(site),
        }

    fitted = {name: arms[name]().fit(corpus) for name in ("random-forest", "xgboost")}
    diagnostics = {
        "outliers": outlier_screen(corpus),
        "native_importance": {name: native_importance(arm) for name, arm in fitted.items()},
        "published_importance": PUBLISHED_IMPORTANCE,
        "resampling_importance": {
            name: grouped_resampling_importance(arms[name], corpus, n_repeats=10, seed=seed)
            for name in (
                "xgboost",
                "random-forest",
                "published-neural-net",
                "kuznetsov-transfer",
                "published-regression",
            )
        },
        "transfer_fit": {
            "intercept": transfer.intercept,
            "slope": transfer.slope,
            "fit_sites": list(transfer.fit_sites),
            "form": "ln A = intercept + slope * ln E, one point per site",
        },
    }

    payload = {
        "schema": BENCHMARK_SCHEMA,
        "app_version": __version__,
        "engine_version": bf.__version__,
        "engine_schema": document["schema"],
        "corpus_digest": sweep.dataset_digest,
        "seed": seed,
        "n_repeats": n_repeats,
        "n_boot": n_boot,
        "kill_criterion": bf.KILL_CRITERION,
        "verdict": _serialisable(_verdict(document)),
        "provenance": sweep.provenance,
        "protocols": protocols,
        "extensions": _extensions(document),
        "published_reproduction": _published_reproduction(),
        # The two published models fitted on sieved blasts, scored on five external sites (engine 0.10.0).
        "published_sieved": _published_sieved(),
        # Every benchmark arm on the same five sites, with the diameter printed and withheld (engine 0.11.0).
        "external_methods": _external_methods(),
        # What the App computes the next blast of a mine with, and the declared test of it (engine 0.12.0).
        "mine_hypotheses": _serialisable(mine_hypotheses.document()),
        # The same for a mine that measures only the percent under one size (engine 0.13.0).
        "share_passing": _serialisable(share_passing.document()),
        # And for a mine that measures the size curve of its blasts (engine 0.14.0).
        "size_curve": _serialisable(size_curve.document()),
        "network_seed_sweep": _network_seed_sweep(corpus, n_seeds=n_seeds),
        # The published widths, reproduced under the source's protocol and held out by site (engine 0.4.0).
        "network_width_sweep": bf.network_width_sweep(corpus, bf.load_holdout(protocol="2012"), seed=seed),
        "duplicate_groups": bf.duplicate_groups(corpus),
        "sites": sites,
        "site_counts": {site: site_meta[site]["n_blasts"] for site in sites},
        "site_meta": site_meta,
        "diagnostics": diagnostics,
        # The rows behind the pooled scores and the published hold-outs, so a page can draw them and
        # the browser can re-score them live with the exported models.
        "corpus_rows": [
            {"blast_id": b.blast_id, "site": b.site, "x50_m": b.x50_m, "features": list(b.features())}
            for b in corpus
        ],
        "holdout_rows": _holdout_rows(),
    }
    payload = _serialisable(payload)
    payload["digest"] = digest(payload)
    return payload


def _holdout_rows() -> list[dict]:
    """The published hold-out blasts and the field blasts, with what each source printed for them."""
    in_2012 = {b.blast_id for b in bf.load_holdout(protocol="2012")}
    rows = []
    for blast in bf.load_holdout(protocol="union"):
        published = blast.meta.get("published", {})
        rows.append(
            {
                "blast_id": blast.blast_id,
                "site": blast.site,
                "set": "published-2012" if blast.blast_id in in_2012 else "published-2010-only",
                "x50_m": blast.x50_m,
                "features": list(blast.features()),
                "in_training_table": bool(blast.meta.get("in_training_table")),
                "published": {
                    "classical": published.get("kuzram_2012"),
                    "regression": published.get("regression_2012"),
                    "neural_net": published.get("nn_mean_2012"),
                },
            }
        )
    for blast in bf.load_field_holdout():
        rows.append(
            {
                "blast_id": blast.blast_id,
                "site": blast.site,
                "set": "field-2025",
                "x50_m": blast.x50_m,
                "features": list(blast.features()),
                "in_training_table": False,
                "published": {},
            }
        )
    return rows


def _bilingual_reasons(node):
    """The engine's document with every ``reason`` text in both languages (null stays null); a text the reason
    catalogue does not know stops the bake, so no English reaches a Spanish page."""
    if isinstance(node, dict):
        return {
            key: (
                None
                if key == "reason" and value is None
                else reasons.from_engine(value)
                if key == "reason"
                else _bilingual_reasons(value)
            )
            for key, value in node.items()
        }
    if isinstance(node, list):
        return [_bilingual_reasons(item) for item in node]
    return node


def _published_sieved() -> dict:
    """The engine's report of the two published models fitted on sieved blasts (``blastfrag.sieved/v1``).

    The product computes no score of these models itself: it copies the engine's document, whose arms have no
    fitted state (their parameters are the papers' tables), and writes every reason in both languages. Both
    models abstain on every blast of the 97-blast corpus, which prints none of their extra inputs; the report
    scores them on the five external sites whose fines were counted.
    """
    return _serialisable(_bilingual_reasons(bf.sieved_report()))


def _external_methods() -> dict:
    """The engine's report of every benchmark arm on the external sites (``blastfrag.external/v1``).

    The product computes none of these scores: it copies the engine's document, fitted on the corpus alone,
    and writes every reason in both languages. An engine without ``external_report`` fails the bake.
    """
    return _serialisable(_bilingual_reasons(bf.external_report()))


def _published_reproduction() -> dict:
    """Score the published prediction columns against our recomputation, on the same rows.

    The finding this produces: applying the published equation correctly outperforms the numbers the
    papers tabulated for it, on both of their own hold-outs.
    """
    arm = bf.PublishedRegression()
    out: dict[str, dict] = {}
    for label, column in (
        ("2010", "regression_2010"),
        ("2012", "regression_2012"),
    ):
        rows = [
            b
            for b in bf.load_holdout(protocol="union")
            if b.meta["published"][column] is not None
        ]
        as_published = bf.score(
            rows,
            [
                bf.Prediction(method="published", blast_id=b.blast_id, x50_m=b.meta["published"][column])
                for b in rows
            ],
            method="as-published",
        )
        recomputed = bf.score(rows, arm.predict(rows), method="recomputed")
        out[label] = {
            "n_rows": len(rows),
            "as_published": _score_block(as_published),
            "recomputed": _score_block(recomputed),
            "gain_in_r2_identity": recomputed.r2_identity - as_published.r2_identity,
        }

    # The three published arms on the fixed twelve-blast hold-out, plus a null.
    holdout = bf.load_holdout(protocol="2012")
    arms: dict[str, dict] = {}
    for label, column in (
        ("classical", "kuzram_2012"),
        ("regression", "regression_2012"),
        ("neural-net", "nn_mean_2012"),
    ):
        arms[label] = _score_block(
            bf.score(
                holdout,
                [
                    bf.Prediction(method=label, blast_id=b.blast_id, x50_m=b.meta["published"][column])
                    for b in holdout
                ],
                method=label,
            )
        )
    arms["null"] = _score_block(
        bf.null_model_score(holdout, training_mean_m=bf.training_mean(bf.load_training_corpus()))
    )
    out["published_holdout_arms"] = arms

    # And the leakage measurement: the same three arms with the one leaked row removed.
    clean = [b for b in holdout if not b.meta["in_training_table"]]
    out["without_the_leaked_row"] = {
        label: _score_block(
            bf.score(
                clean,
                [
                    bf.Prediction(method=label, blast_id=b.blast_id, x50_m=b.meta["published"][column])
                    for b in clean
                ],
                method=label,
            )
        )
        for label, column in (
            ("classical", "kuzram_2012"),
            ("regression", "regression_2012"),
            ("neural-net", "nn_mean_2012"),
        )
    }
    return out


def _network_seed_sweep(corpus, *, n_seeds: int) -> dict:
    """Retrain the published network under many seeds and record where its score lands."""
    from blastfrag.learned import PublishedNeuralNetwork

    holdout = bf.load_holdout(protocol="2012")
    values: list[float] = []
    per_blast: dict[str, list[float]] = {b.blast_id: [] for b in holdout}
    for seed in range(n_seeds):
        arm = PublishedNeuralNetwork(seed=seed).fit(corpus)
        predictions = arm.predict(holdout)
        result = bf.score(holdout, predictions)
        if result.r2_identity is not None:
            values.append(result.r2_identity)
        for prediction in predictions:
            if prediction.x50_m is not None:
                per_blast[prediction.blast_id].append(prediction.x50_m)

    values.sort()
    published = bf.score(
        holdout,
        [
            bf.Prediction(method="pub", blast_id=b.blast_id, x50_m=b.meta["published"]["nn_mean_2012"])
            for b in holdout
        ],
    ).r2_identity
    summary = bf.summarise_draws(values)
    return {
        "n_seeds": n_seeds,
        "r2_identity": values,
        "min": values[0] if values else None,
        "median": summary.get("median"),
        "max": values[-1] if values else None,
        "published": published,
        "published_above_every_seed": bool(values) and published > values[-1],
        "per_blast": {
            blast_id: {
                "measured_m": next(b.x50_m for b in holdout if b.blast_id == blast_id),
                "published_m": next(
                    b.meta["published"]["nn_mean_2012"] for b in holdout if b.blast_id == blast_id
                ),
                "min_m": min(vals) if vals else None,
                "max_m": max(vals) if vals else None,
            }
            for blast_id, vals in per_blast.items()
        },
    }


def _serialisable(value):
    """Same contract as the case exporter: a non-finite float becomes null, never NaN."""
    import math

    if isinstance(value, dict):
        return {str(k): _serialisable(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_serialisable(v) for v in value]
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value


def write(root: Path, payload: dict) -> tuple[Path, int]:
    path = root / "benchmark.json"
    validate_document("benchmark", payload, where="benchmark.json")
    units_gate.assert_clean(units_gate.benchmark_problems(payload, units_gate.engine_bounds()))
    return path, write_json(path, payload)
