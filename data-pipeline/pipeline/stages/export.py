"""Stage 8, export: the compact, content-addressed artifact the web replays.

The web reads only what this stage writes. Nothing on a screen is computed at deploy time and
nothing is recomputed in a browser except the live closed-form arms, whose parity against these
numbers is a gate.
"""

from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
from typing import Any

import blastfrag as bf

from ..cases.fragmenta_cases import Case
from ..core import units_gate
from ..core.jsonio import dumps, write_json
from ..io.contract import require_valid
from .evaluate import CaseEvaluation
from .infer import InferResult
from .preprocess import PreprocessResult

__all__ = ["ARTIFACT_SCHEMA", "build_case_artifact", "digest", "validate_document", "write_artifact"]

ARTIFACT_SCHEMA = "fragmenta.case/v1"


def digest(payload: Any) -> str:
    """Content address for an artifact: a hash of its canonical serialisation.

    Sorted keys and fixed separators, so the same numbers always produce the same address regardless
    of dictionary ordering.
    """
    text = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _prediction_row(prediction: bf.Prediction, reason: dict | None) -> dict:
    return {
        "x50_m": None if prediction.x50_m is None else round(prediction.x50_m, 6),
        # The central 90 percent predictive interval in metres, for an arm that returns one (the pooled rock
        # factor, the site-centred residual, the Gaussian process, quantile boosting); null for every other
        # arm and for an abstention. Always written, so a reader never has to tell an absent key from no
        # interval.
        "interval_90_m": (
            None
            if prediction.interval_90_m is None or prediction.abstained
            else [round(bound, 6) for bound in prediction.interval_90_m]
        ),
        "abstained": prediction.abstained,
        # In both languages (BL-039): the engine's English text went through the reason catalogue in the
        # infer stage.
        "reason": reason,
        "extrapolated": prediction.extrapolated,
        "group": prediction.group,
        # The network's simulation spread is the uncertainty of a learned prediction, and it
        # reaches the screen only if it is exported here.
        "cv": prediction.detail.get("coefficient_of_variation"),
        "n_simulations": prediction.detail.get("n_simulations"),
    }


def build_case_artifact(
    case: Case,
    prepared: PreprocessResult,
    inferred: InferResult,
    evaluation: CaseEvaluation,
    *,
    held_out_site: str | None,
    n_training_rows: int,
    engine_version: str,
    app_version: str,
    live_models: dict | None = None,
) -> dict:
    blasts = []
    for item in prepared.prepared:
        blast = item.blast
        row: dict = {
            "blast_id": blast.blast_id,
            "site": blast.site,
            "group": blast.group,
            "features": {name: getattr(blast, name) for name in bf.FEATURES},
            "x50_measured_m": blast.x50_m,
            "has_geometry": item.has_geometry,
            "usable": item.usable,
            "rock_factor": item.rock_factor,
        }
        if item.pattern is not None:
            row["pattern"] = {
                "burden_m": round(item.pattern.burden_m, 4),
                "spacing_m": round(item.pattern.spacing_m, 4),
                "bench_height_m": round(item.pattern.bench_height_m, 4),
                "stemming_m": round(item.pattern.stemming_m, 4),
                "hole_diameter_mm": item.pattern.hole_diameter_mm,
                "charge_length_m": round(item.pattern.charge_length_m, 4),
                "rock_volume_m3": round(item.pattern.rock_volume_m3, 3),
                "charge_mass_kg": round(item.pattern.charge_mass_kg, 3),
            }
        if item.geometry_reason:
            row["geometry_reason"] = item.geometry_reason
        if item.degenerate_reason:
            row["degenerate_reason"] = item.degenerate_reason
        blasts.append(row)

    payload = {
        "schema": ARTIFACT_SCHEMA,
        "case": {
            "id": case.id,
            "category": case.category,
            "real_or_synthetic": case.real_or_synthetic,
            "site": case.site,
            "title": {"en": case.title_en, "es": case.title_es},
            "reason": {"en": case.reason_en, "es": case.reason_es},
            "expected_band": case.expected_band,
            "licence": case.licence,
            "doi": case.doi,
        },
        "provenance": {
            "engine": {"package": "blastfrag", "version": engine_version},
            "app_version": app_version,
            "corpus_digest": bf.datasets.DATASET_DIGEST,
            # The single most important field for reading a learned number on this page.
            "held_out_site": held_out_site,
            "n_training_rows": n_training_rows,
            "leakage_note": (
                f"every learned arm on this case was trained WITHOUT any blast from {held_out_site}"
                if held_out_site
                else "this case is not in the training corpus, so nothing was withheld"
            ),
        },
        "blasts": blasts,
        "variants": [
            {"id": v.id, "label": {"en": v.label_en, "es": v.label_es}, "field": v.field, "factor": v.factor}
            for v in case.variants
        ],
        "predictions": {
            arm: {
                blast_id: _prediction_row(p, inferred.reasons.get(arm, {}).get(blast_id))
                for blast_id, p in row.items()
            }
            for arm, row in inferred.predictions.items()
        },
        "variant_curves": inferred.variant_curves,
        "distributions": inferred.distributions,
        "representative_blast_id": inferred.representative_blast_id,
        "scores": evaluation.scores,
        "null_mean_m": evaluation.null_mean_m,
        "controls": evaluation.controls,
        "geometry_report": _serialisable(prepared.geometry_report),
        # Where the browser finds the fitted models this case's learned predictions came from.
        "live_models": live_models,
    }
    # Applied to the WHOLE payload, not only to the geometry report: a non-finite value can appear
    # in any metric block, and one of them anywhere makes the file unparseable in a browser.
    payload = _serialisable(payload)
    payload["digest"] = digest(payload)
    return payload


def _serialisable(value: Any) -> Any:
    """Make a value safe to write as JSON that a BROWSER can read.

    Two conversions, and the second is a ship-blocker rather than tidiness.

    Tuples become lists, so the artifact round-trips unchanged.

    **Non-finite floats become null.** Python writes `NaN` and `Infinity` into JSON quite happily;
    neither is valid JSON, and `JSON.parse` in a browser throws on the first one. A single NaN
    anywhere in a file makes the whole artifact unreadable, and the failure surfaces as a blank page
    rather than as an error anyone can trace. A correlation over predictions that are all identical
    produces exactly that NaN, which is how this was found.
    """
    if isinstance(value, dict):
        return {k: _serialisable(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_serialisable(v) for v in value]
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value


def validate_document(kind: str, payload: Any, *, where: str) -> None:
    """Check ``payload`` against the schema file of the catalog row ``kind``.

    The file is docs/contracts/schemas/<kind>.schema.json. A document that breaks it raises ``ContractError``
    naming ``where`` and the path of each offending field, so the bake stops before the document is written,
    never after a reader has met it. Every writer of a catalog document calls this. What is checked is the
    payload after the serialisation ``write_json`` applies, so a value that would reach the file in another
    type (a tuple, a numpy integer turned into a string) is judged as the file will hold it.
    """
    require_valid(kind, json.loads(dumps(payload)), where=where)


def write_artifact(root: Path, case_id: str, payload: dict) -> tuple[Path, int]:
    """Validate the artifact against its contract, write it, return its path and the size of the file on disk.

    The size is the one the manifest declares and the release gate re-reads, so it has to be the
    real file, not the length of a string that a platform newline translation is about to change.
    """
    path = root / case_id / "case.json"
    validate_document("case-artifact", payload, where=f"{case_id}/case.json")
    # The units gate (GUIDE R-B3): a prediction that is not a size in metres stops the bake before it is
    # written.
    units_gate.assert_clean(units_gate.case_problems(payload, units_gate.engine_bounds(), where=case_id))
    return path, write_json(path, payload)
