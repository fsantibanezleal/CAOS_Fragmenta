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
)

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
    fixtures = {
        "inputs": [
            {"blast_id": b.blast_id, "site": b.site, "features": list(b.features())}
            for b in blasts
        ],
        "expected": {
            name: [_fixture_value(name, trained.arms[name], b, site_means) for b in blasts] for name in arms
        },
        "note": (
            "predictions of the original fitted models at full precision; for the rock-factor arms "
            "(kuznetsov-transfer, pooled-rock-factor, site-centred-residual) the value is the rock factor "
            "of a site with no data"
        ),
    }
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
    if intervals:
        fixtures["expected_interval_90_m"] = intervals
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
