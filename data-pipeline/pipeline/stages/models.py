"""Stage 5b, models: the fitted arms of each training scope, written for the browser.

When a reader changes a design on the App, the closed-form arms recompute in TypeScript. The fitted
arms (the published network, the radial support-vector arm, the random forest, gradient boosting, the
stacked model, the refitted power law and the transfer form of the Kuznetsov equation) recompute too,
from this file: the engine's portable export of the models the train stage fitted for the case.

A **scope** is the set of training rows a model saw. A real campaign's scope is the corpus minus that
campaign, named by the withheld site, so a model shown predicting a campaign never saw it. Every other
case trains on the whole corpus, scope ``corpus``. Cases that share a scope share one file.

Engine 0.5.0 adds four arms. The Gaussian process and quantile boosting export as sizes, like the others.
The partially pooled rock factor and the site-centred residual export as a rock factor, like the transfer
arm: the Kuznetsov equation needs absolute geometry, which the seven ratios do not carry, so the browser
multiplies the factor by its own Kuznetsov size at a factor of one. The residual's pooled anchor is the
pooled arm's own posterior (same rows, same fit), so the stage asserts the two are identical and stores the
anchor by reference, as it does for the stacked model's base learners. The residual also needs the mean
design of the planned blasts of the site, which the fixtures carry per site (`site_means`).

Engine 0.6.0 adds the two shrunk Kuznetsov anchors. They export as a size in metres (not a factor): the
reader needs the three site means of ln k1, ln XB and ln H/B over the site's planned blasts that have
absolute geometry (k1 is the Kuznetsov size at a rock factor of one), which the fixtures carry per site
(`anchor_site_means`), and, for the published form, the site's name. Their fixture values come from the
fitted arm predicting each site's shipped blasts together, from the inputs alone: the measured size of a
blast is withheld from the call, so no measurement can reach a fixture.

Engine 0.7.0 adds the scale-free Kuznetsov anchor. It exports as a size in metres with a 90 percent interval
and needs NO geometry: its reader takes the four site means of the scale-free term (ln of the Kuznetsov size
at a rock factor of one and a hole diameter of one metre), ln E_GPa, ln XB_m and ln H_over_B over ALL the
site's blasts, geometry or not, which the fixtures carry per site (`scale_free_site_means`). It answers Miami,
the one site that publishes no hole diameter. Its fixture values and intervals come from the fitted arm
predicting each site's shipped blasts together with the measured size withheld, as the shrunk anchors do.

Engine 0.8.0 adds the censored predictive of the three shrunk anchors. Their document carries a ``predictive``
object (``tau2``, ``sig2``, ``n_sites``, ``n_rows``, ``imputed_var``, written by ``bf.export_arm``, never
copied by hand) and the reader ``bf.predict_portable_interval`` returns the 90 percent interval of a blast: a
Student-t on ln x50 centred at the log of the point, censored above at ln XB. The fixtures carry that interval
for every shipped blast, computed by the engine's portable reader on the fixture inputs alone (the measured
size withheld); the stage asserts it equals the interval of the fitted arm predicting the site's blasts
together, to a relative 1e-9, before it writes the file.

The polynomial support-vector arm is left out by choice, not because the engine cannot export it: the
What if tab shows one kernel model, and the radial one is the better of the two under every protocol
of the benchmark. Its baked predictions are on every page as before.

Two details keep the file faithful to the fitted models and small:

* **Fixtures.** For every arm, the prediction of the ORIGINAL fitted model (not of the portable reader)
  at each of the 116 shipped blasts, at full precision. The TypeScript walker is tested against these,
  so a port that drifts from the fitted model fails the build even if it agrees with the reader.
* **The stacked model's base learners are stored by reference.** With the published parameters they
  are the same forest and the same boosting model as the standalone arms, fitted on the same rows; the
  stage asserts the trees are identical before replacing them with a reference, and refuses otherwise.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from pathlib import Path

import blastfrag as bf

from .. import __version__
from ..core import units_gate
from ..core.jsonio import write_json
from .export import _serialisable, digest, validate_document
from .train import TrainedArms

__all__ = ["MODELS_SCHEMA", "LIVE_ARMS", "scope_of", "build", "write"]

MODELS_SCHEMA = "fragmenta.models/v1"

LIVE_ARMS: tuple[str, ...] = (
    "published-neural-net",
    "svr-rbf",
    "random-forest",
    "xgboost",
    "stacking",
    "refitted-regression",
    "kuznetsov-transfer",
    # engine 0.5.0
    "gaussian-process",
    "quantile-boosting",
    "pooled-rock-factor",
    "site-centred-residual",
    # engine 0.6.0
    "shrunk-anchor",
    "shrunk-anchor-transfer",
    # engine 0.7.0
    "scale-free-anchor",
    "shrunk-anchor-imputed",
)

#: The arms that predict the blasts of a site together (see ``pipeline.stages.infer.GROUPED_ARMS``) and whose
#: reader returns a size in metres from the site means of ``anchor_site_means``.
ANCHOR_ARMS: tuple[str, ...] = ("shrunk-anchor", "shrunk-anchor-transfer")

#: The three shrunk anchors, whose document carries the ``predictive`` object since engine 0.8.0 and whose
#: reader ``bf.predict_portable_interval`` returns a 90 percent interval (the censored Student-t predictive).
PREDICTIVE_ARMS: tuple[str, ...] = ("shrunk-anchor", "shrunk-anchor-transfer", "shrunk-anchor-imputed")

#: The relative agreement the stage demands between the portable reader's interval and the fitted arm's.
INTERVAL_PARITY = 1e-9

#: The arm that needs no geometry: its reader returns a size in metres and an interval from the four site
#: means of ``scale_free_site_means`` over every blast of the site (see
#: ``pipeline.stages.infer.GROUPED_ARMS``).
SCALE_FREE_ARM = "scale-free-anchor"

#: The shrunk anchor whose missing hole diameter is imputed (engine 0.7.0): it joins the shrunk anchors'
#: document kind (a size in metres, transfer form) with ``imputed_half_ln_d`` set, needs NO geometry and
#: answers Miami. Its reader takes the three site means of ``imputed_site_means`` over every blast of the
#: site, where a blast without absolute geometry takes the scale-free term plus ``imputed_half_ln_d`` as its
#: ln k1.
IMPUTED_ARM = "shrunk-anchor-imputed"

#: The arms whose reader returns a rock factor (the consumer multiplies it by its Kuznetsov size at a factor
#: of one).
FACTOR_ARMS: tuple[str, ...] = ("kuznetsov-transfer", "pooled-rock-factor", "site-centred-residual")

#: The arms that carry a 90 percent predictive interval in metres.
INTERVAL_ARMS: tuple[str, ...] = ("gaussian-process", "quantile-boosting")


def scope_of(trained: TrainedArms) -> str:
    """The name of the training rows these arms saw: the withheld site, or the whole corpus."""
    return trained.held_out_site or "corpus"


def _fixture_blasts() -> list[bf.Blast]:
    """Every blast the product ships: the corpus, the union hold-out and the field hold-out."""
    return (
        list(bf.load_training_corpus())
        + list(bf.load_holdout(protocol="union"))
        + list(bf.load_field_holdout())
    )


def _site_means(blasts: Sequence[bf.Blast]) -> dict[str, list[float]]:
    """The mean of the six inputs the residual centres (every input but the modulus) over the shipped blasts
    of each site: the planned design of the site, which the portable reader takes as ``site_mean``."""
    from blastfrag.residual import Z_NAMES

    by_site: dict[str, list[bf.Blast]] = {}
    for blast in blasts:
        by_site.setdefault(blast.site, []).append(blast)
    return {
        site: [sum(float(getattr(b, name)) for b in rows) / len(rows) for name in Z_NAMES]
        for site, rows in sorted(by_site.items())
    }


def _anchor_site_means(blasts: Sequence[bf.Blast]) -> dict[str, list[float]]:
    """The three site means the shrunk anchors' portable reader takes as ``site_mean``: ln of the Kuznetsov
    size at a rock factor of one (metres), ln XB_m and ln H_over_B, over the blasts of the site that have
    absolute geometry (the rows the engine arm resolves). A site with none has no entry: the arms abstain
    there."""
    out: dict[str, list[float]] = {}
    by_site: dict[str, list[tuple[float, float, float]]] = {}
    for blast in blasts:
        if not bf.has_absolute_geometry(blast):
            continue
        try:
            k1 = bf.kuznetsov_x50_m(bf.reconstruct_pattern(blast), 1.0)
        except bf.GeometryUnavailable:
            continue
        by_site.setdefault(blast.site, []).append(
            (math.log(k1), math.log(blast.XB_m), math.log(blast.H_over_B))
        )
    for site, rows in sorted(by_site.items()):
        out[site] = [sum(r[i] for r in rows) / len(rows) for i in range(3)]
    return out


def _scale_free_site_means(blasts: Sequence[bf.Blast]) -> dict[str, list[float]]:
    """The four site means the scale-free anchor's portable reader takes as ``site_mean``: the scale-free term
    (ln of the Kuznetsov size at a rock factor of one and a hole diameter of one metre), ln E_GPa, ln XB_m and
    ln H_over_B, over EVERY blast of the site: the arm needs no geometry, so no blast is left out and Miami
    has an entry like every other site."""
    from blastfrag.scalefree import scale_free_term

    by_site: dict[str, list[tuple[float, float, float, float]]] = {}
    for blast in blasts:
        by_site.setdefault(blast.site, []).append(
            (
                scale_free_term(blast),
                math.log(blast.E_GPa),
                math.log(blast.XB_m),
                math.log(blast.H_over_B),
            )
        )
    return {
        site: [sum(r[i] for r in rows) / len(rows) for i in range(4)]
        for site, rows in sorted(by_site.items())
    }


def _imputed_site_means(arm: bf.Arm, blasts: Sequence[bf.Blast]) -> dict[str, list[float]]:
    """The three site means the imputed anchor's portable reader takes as ``site_mean``: ln k1, ln XB_m and
    ln H_over_B over EVERY blast of the site. ln k1 is the Kuznetsov size at a rock factor of one for a blast
    with absolute geometry, and for one without it the scale-free term plus ``imputed_half_ln_d`` of the
    fitted arm (the engine's own rule, ``ShrunkAnchorImputed._resolve``), so Miami has an entry like every
    other site."""
    from blastfrag.scalefree import scale_free_term

    half = float(arm.half_ln_d)  # type: ignore[attr-defined]
    by_site: dict[str, list[tuple[float, float, float]]] = {}
    for blast in blasts:
        if bf.has_absolute_geometry(blast):
            try:
                ln_k1 = math.log(bf.kuznetsov_x50_m(bf.reconstruct_pattern(blast), 1.0))
            except bf.GeometryUnavailable:
                continue
        else:
            ln_k1 = scale_free_term(blast) + half
        by_site.setdefault(blast.site, []).append((ln_k1, math.log(blast.XB_m), math.log(blast.H_over_B)))
    return {
        site: [sum(r[i] for r in rows) / len(rows) for i in range(3)]
        for site, rows in sorted(by_site.items())
    }


def _grouped_predictions(arm: bf.Arm, blasts: Sequence[bf.Blast]) -> list[bf.Prediction]:
    """The fitted arm's prediction for every blast, each site's blasts predicted together as the arm is meant
    to be used, with the measured size withheld (``x50_m`` None) so the call can read inputs only."""
    import dataclasses

    by_site: dict[str, list[int]] = {}
    for i, blast in enumerate(blasts):
        by_site.setdefault(blast.site, []).append(i)
    out: list[bf.Prediction | None] = [None] * len(blasts)
    for indices in by_site.values():
        stripped = [dataclasses.replace(blasts[i], x50_m=None) for i in indices]
        for i, prediction in zip(indices, arm.predict(stripped)):
            out[i] = prediction
    return out  # type: ignore[return-value]


def _anchor_expected(arm: bf.Arm, blasts: Sequence[bf.Blast]) -> list[float | None]:
    """The fitted anchor's size for every blast (see :func:`_grouped_predictions`)."""
    return [p.x50_m for p in _grouped_predictions(arm, blasts)]


def _predictive_intervals(
    name: str, document: dict, grouped: Sequence[bf.Prediction], blasts: Sequence[bf.Blast], fixtures: dict
) -> list[list[float] | None]:
    """The 90 percent interval of a shrunk anchor for every shipped blast, from the engine's portable reader
    on the fixture inputs (the site means as the arm's fixtures carry them), and checked against the fitted
    arm.

    ``diameter_imputed`` is true exactly where the arm used the imputed ln k1 for the blast: the imputed
    anchor on a blast without a published hole diameter. The fitted arm's own interval
    (``Prediction.interval_90_m``, the sites' blasts predicted together) must equal the reader's to a relative
    1e-9 at both ends, and an arm that abstains must have no interval: a mismatch stops the bake.
    """
    means = fixtures["imputed_site_means"] if name == IMPUTED_ARM else fixtures["anchor_site_means"]
    imputing = document.get("imputed_half_ln_d") is not None
    out: list[list[float] | None] = []
    for blast, row, fitted in zip(blasts, fixtures["inputs"], grouped):
        interval, _reason = bf.predict_portable_interval(
            document,
            row["features"],
            site_mean=means.get(blast.site),
            site=blast.site,
            diameter_imputed=imputing and not bf.has_absolute_geometry(blast),
        )
        if interval is None or fitted.interval_90_m is None:
            if interval is not None or fitted.interval_90_m is not None:
                raise AssertionError(
                    f"{name}/{blast.blast_id}: the reader and the fitted arm disagree on abstaining"
                )
            out.append(None)
            continue
        for got, want in zip(interval, fitted.interval_90_m):
            if abs(got - want) > INTERVAL_PARITY * abs(want):
                raise AssertionError(
                    f"{name}/{blast.blast_id}: the portable interval {interval} differs from the fitted "
                    "arm's "
                    f"{tuple(fitted.interval_90_m)} beyond a relative {INTERVAL_PARITY}"
                )
        out.append([float(v) for v in interval])
    return out


def _factor_parts(name: str, arm: bf.Arm, blast: bf.Blast, site_means: dict[str, list[float]]):
    """What the portable reader of a rock-factor arm computes for a blast of a site with no data.

    The factor, and for the pooled arms the 5th and 95th percentiles of the factor of one blast (the interval
    the arm reports).
    """
    import numpy as np

    ln_e = math.log(blast.E_GPa)
    if name == "kuznetsov-transfer":
        return arm.rock_factor_for(blast.E_GPa), None
    observation = arm.posterior.new_site_observation(ln_e) if name == "pooled-rock-factor" else (
        arm.pooled.posterior.new_site_observation(ln_e)
    )
    low, median, high = (float(v) for v in observation.quantiles([0.05, 0.5, 0.95]))
    if name == "pooled-rock-factor":
        return math.exp(median), [math.exp(low), math.exp(high)]
    # the residual: the anchor is the site's theta, the correction is the monotone boosted term on the centred
    # inputs, and the interval is the pooled one moved so that its median is this arm's point
    centred = np.array([arm.centre(blast, site_means[blast.site])])
    correction = float(arm.model.predict(centred)[0])
    anchor = float(arm.pooled.posterior.new_site_theta(ln_e).median())
    shift = anchor + correction - median
    return math.exp(anchor + correction), [math.exp(low + shift), math.exp(high + shift)]


def _fixture_value(name: str, arm: bf.Arm, blast: bf.Blast, site_means: dict[str, list[float]]):
    """The original fitted arm's value for a blast, as the portable reader is to reproduce it: a size in
    metres, or for a rock-factor arm the factor, as a site with no data would get it (a site the arm was
    fitted
    on is not carried in the portable form)."""
    if name in FACTOR_ARMS:
        return _factor_parts(name, arm, blast, site_means)[0]
    return arm.predict_one(blast).x50_m


def build(trained: TrainedArms) -> dict:
    """The models document for one training scope."""
    arms: dict[str, dict] = {}
    for name in LIVE_ARMS:
        arm = trained.arms.get(name)
        if arm is None or name in trained.failed:
            continue
        arms[name] = bf.export_arm(arm)

    stack = arms.get("stacking")
    if stack is not None:
        forest, boosting = arms.get("random-forest"), arms.get("xgboost")
        same_forest = forest is not None and stack["forest"]["trees"] == forest["trees"]
        same_boosting = boosting is not None and (
            stack["boosting"]["trees"] == boosting["trees"]
            and stack["boosting"]["base_score"] == boosting["base_score"]
        )
        same_scaling = forest is not None and stack["standardise"] == forest["standardise"]
        if not (same_forest and same_boosting and same_scaling):
            raise AssertionError(
                f"{scope_of(trained)}: the stacked model's base learners differ from the standalone "
                "arms, so they cannot be stored by reference"
            )
        stack["forest"] = {"ref": "random-forest"}
        stack["boosting"] = {"ref": "xgboost"}

    residual, pooled = arms.get("site-centred-residual"), arms.get("pooled-rock-factor")
    if residual is not None:
        if pooled is None or residual["anchor"] != {key: pooled[key] for key in residual["anchor"]}:
            raise AssertionError(
                f"{scope_of(trained)}: the residual's pooled anchor differs from the pooled arm, so it "
                "cannot be stored by reference"
            )
        residual["anchor"] = {"ref": "pooled-rock-factor"}

    blasts = _fixture_blasts()
    site_means = _site_means(blasts)
    grouped = {
        name: _grouped_predictions(trained.arms[name], blasts)
        for name in (*ANCHOR_ARMS, IMPUTED_ARM)
        if name in arms
    }
    anchored = {name: [p.x50_m for p in grouped[name]] for name in ANCHOR_ARMS if name in arms}
    scale_free = (
        _grouped_predictions(trained.arms[SCALE_FREE_ARM], blasts) if SCALE_FREE_ARM in arms else None
    )
    if scale_free is not None:
        anchored[SCALE_FREE_ARM] = [p.x50_m for p in scale_free]
    imputed = grouped.get(IMPUTED_ARM)
    if imputed is not None:
        anchored[IMPUTED_ARM] = [p.x50_m for p in imputed]
    fixtures = {
        "inputs": [
            {"blast_id": b.blast_id, "site": b.site, "features": list(b.features())}
            for b in blasts
        ],
        "expected": {
            name: anchored[name]
            if name in anchored
            else [_fixture_value(name, trained.arms[name], b, site_means) for b in blasts]
            for name in arms
        },
        "note": (
            "predictions of the original fitted models at full precision; for the rock-factor arms "
            "(kuznetsov-transfer, pooled-rock-factor, site-centred-residual) the value is the rock factor "
            "of a site with no data; for the shrunk anchors (shrunk-anchor, shrunk-anchor-transfer, "
            "shrunk-anchor-imputed) and the scale-free anchor the value is the size in metres of the fitted "
            "arm predicting the shipped blasts "
            "of the site together"
        ),
    }
    if scale_free is not None:
        # The scale-free anchor needs no geometry: its reader takes the four site means of the scale-free
        # term, ln E_GPa, ln XB_m and ln H_over_B over every shipped blast of the site (Miami included).
        fixtures["scale_free_site_means"] = _scale_free_site_means(blasts)
    if imputed is not None:
        # The imputed anchor needs no geometry: its reader takes the three site means of ln k1 (imputed where
        # the blast has no absolute geometry), ln XB_m and ln H_over_B over every shipped blast of the site
        # (Miami included).
        fixtures["imputed_site_means"] = _imputed_site_means(trained.arms[IMPUTED_ARM], blasts)
    if any(name in arms for name in ANCHOR_ARMS):
        # The anchors' reader needs the site means of ln k1, ln XB and ln H/B over the site's blasts that have
        # absolute geometry, in the order [ln k1, ln XB_m, ln H_over_B].
        fixtures["anchor_site_means"] = _anchor_site_means(blasts)
    if "site-centred-residual" in arms:
        # The residual's reader needs the mean design of the site's planned blasts: here, the shipped blasts
        # of the site, in the order of the residual's `inputs`.
        fixtures["site_means"] = site_means
    intervals = {
        name: [
            None if (p := trained.arms[name].predict_one(b)).interval_90_m is None
            else [float(v) for v in p.interval_90_m]
            for b in blasts
        ]
        for name in INTERVAL_ARMS
        if name in arms
    }
    if scale_free is not None:
        # The interval of the grouped prediction: x times exp(-+ z90 * interval_sd_ln), the sites together.
        intervals[SCALE_FREE_ARM] = [
            None if p.interval_90_m is None else [float(v) for v in p.interval_90_m] for p in scale_free
        ]
    for name in PREDICTIVE_ARMS:
        if name not in arms:
            continue
        if "predictive" not in arms[name]:
            raise AssertionError(f"{scope_of(trained)}: the {name} document carries no predictive object")
        intervals[name] = _predictive_intervals(name, arms[name], grouped[name], blasts, fixtures)
    if intervals:
        fixtures["expected_interval_90_m"] = intervals
    # The blasts whose hole diameter is not published: the imputed anchor adds its imputation variance to
    # their predictive, so a reader of the fixtures needs to know which they are.
    fixtures["no_absolute_geometry"] = [b.blast_id for b in blasts if not bf.has_absolute_geometry(b)]
    factor_intervals = {
        name: [_factor_parts(name, trained.arms[name], b, site_means)[1] for b in blasts]
        for name in ("pooled-rock-factor", "site-centred-residual")
        if name in arms
    }
    if factor_intervals:
        fixtures["expected_factor_interval_90"] = factor_intervals

    payload = {
        "schema": MODELS_SCHEMA,
        "scope": scope_of(trained),
        "held_out_site": trained.held_out_site,
        "n_training_rows": trained.n_training_rows,
        "engine": {"package": "blastfrag", "version": bf.__version__},
        "app_version": __version__,
        "portable_schema": bf.PORTABLE_SCHEMA,
        "arms": arms,
        "fixtures": fixtures,
    }
    payload = _serialisable(payload)
    payload["digest"] = digest(payload)
    return payload


def write(root: Path, payload: dict) -> tuple[Path, int]:
    path = root / "models" / f"{payload['scope']}.json"
    validate_document("models-file", payload, where=f"models/{payload['scope']}.json")
    units_gate.assert_clean(
        units_gate.models_problems(payload, units_gate.engine_bounds(), where=f"models/{payload['scope']}")
    )
    return path, write_json(path, payload, compact=True)


def listing(root: Path, scopes: Sequence[str]) -> list[dict]:
    """Index entries for the models files a bake wrote."""
    import json

    out = []
    for scope in sorted(set(scopes)):
        path = root / "models" / f"{scope}.json"
        payload = json.loads(path.read_text(encoding="utf-8"))
        out.append(
            {
                "scope": scope,
                "path": f"models/{scope}.json",
                "bytes": path.stat().st_size,
                "digest": payload["digest"],
                "arms": sorted(payload["arms"]),
            }
        )
    return out
