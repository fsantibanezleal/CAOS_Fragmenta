"""The units gate (GUIDE R-B3, CAOS_MANAGE conventions/units-gate.md, contract 3): a prediction is in the
observable.

The product's observable is the mean fragment size x50, in metres. Every predicted x50 and every bound of a
predictive interval that reaches an artifact must be finite, positive and inside the observed range of x50
widened by one range on each side. The gate is loose on purpose and about units only: an arm may be badly
wrong, and is reported as badly wrong (the refitted regression held out by site predicts 2.0 m for blasts
that measured 0.3 m, and that is a finding of the benchmark, not a violation). What an arm may not do is
answer a different question while being scored as if it answered this one: a size in millimetres, a NaN, a
negative size, an interval whose bounds are not sizes.

Where it runs: in the bake, before a document is written (``assert_clean`` over the ``*_problems`` of the
document), and in the release gate over every shipped artifact (``stages/validate.py``), so a cell baked
before the gate existed cannot survive either.

**How the range is widened.** The sizes of the corpus span a factor of 48 (0.02 to 0.96 m), and the engine
models ``ln x50``, so the default widening is by one range on the log scale: the bounds are ``low / r`` and
``high * r`` with ``r = high / low``. The linear widening, ``low - (high - low)`` and ``high + (high -
low)``, is the narrower rule and is kept as ``widen="linear"``; held out by site, the refitted regression's
published-form power law predicts up to 2.004 m for blasts of Murgul and Reocin-UG (the linear upper bound is
1.90 m), so a linear gate would turn a measured weakness of one arm into a stopped bake, which is the
failure the convention warns of (a gate that fails honest wrong predictions becomes an accuracy gate and is
silenced). The report of the unit that introduced this gate lists the cells the linear rule would flag.

**What is judged in metres.** ``kuznetsov-transfer``, ``pooled-rock-factor`` and ``site-centred-residual``
are exported to the browser as a rock factor (dimensionless; the consumer multiplies it by its own Kuznetsov
size at a factor of one), so their fixtures in a models file are not sizes and are not judged here; their
sizes are, in every case artifact.
"""

from __future__ import annotations

import json
import math
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from typing import Any

__all__ = [
    "FACTOR_ARMS",
    "WIDEN",
    "Bounds",
    "UnitsGateError",
    "assert_clean",
    "benchmark_problems",
    "bounds_of",
    "case_problems",
    "engine_bounds",
    "models_problems",
]

WIDEN = ("log", "linear")

#: Arms whose portable fixture is a rock factor, not a size (see the module text).
FACTOR_ARMS = frozenset({"kuznetsov-transfer", "pooled-rock-factor", "site-centred-residual"})


class UnitsGateError(AssertionError):
    """A shipped number is not in the observable. The text lists every finding."""


@dataclass(frozen=True, slots=True)
class Bounds:
    """The admitted range of a size in metres, and the observed range it was widened from."""

    low: float
    high: float
    observed_low: float
    observed_high: float
    widen: str


def bounds_of(measured: Iterable[float], *, widen: str = "log") -> Bounds:
    """The observed range of ``measured`` sizes widened by one range on each side."""
    if widen not in WIDEN:
        raise ValueError(f"widen is one of {WIDEN}, not {widen!r}")
    values = [float(v) for v in measured]
    if not values:
        raise ValueError("a range needs at least one measured size")
    low, high = min(values), max(values)
    if not (0.0 < low <= high):
        raise ValueError(f"measured sizes must be positive, got {low} to {high}")
    if widen == "log":
        ratio = high / low
        return Bounds(low / ratio, high * ratio, low, high, widen)
    span = high - low
    return Bounds(low - span, high + span, low, high, widen)


def engine_bounds(*, widen: str = "log") -> Bounds:
    """The range over every size the product measures: corpus, published hold-outs and field blasts."""
    import blastfrag as bf

    sizes = [
        b.x50_m
        for rows in (bf.load_training_corpus(), bf.load_holdout(protocol="union"), bf.load_field_holdout())
        for b in rows
        if b.x50_m is not None
    ]
    return bounds_of(sizes, widen=widen)


def _size(where: str, value: Any, bounds: Bounds) -> list[str]:
    """Findings for one predicted size; ``None`` is an abstention and is not a size."""
    if value is None:
        return []
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return [f"{where}: {value!r} is not a number"]
    if not math.isfinite(value):
        return [f"{where}: {value!r} is not finite"]
    if value <= 0.0 or not bounds.low <= value <= bounds.high:
        return [
            f"{where}: {value:.6g} m is outside the observed range of x50 widened by one range "
            f"({bounds.low:.4g} to {bounds.high:.4g} m)"
        ]
    return []


def _interval(where: str, point: Any, interval: Any, bounds: Bounds) -> list[str]:
    """Findings for one predictive interval: both bounds are sizes, in order, and the point lies inside."""
    if interval is None:
        return []
    if not isinstance(interval, Sequence) or isinstance(interval, str) or len(interval) != 2:
        return [f"{where}: interval_90_m {interval!r} is not a pair of bounds"]
    found = _size(f"{where} interval_90_m low", interval[0], bounds) + _size(
        f"{where} interval_90_m high", interval[1], bounds
    )
    if found or interval[0] is None or interval[1] is None:
        return found or [f"{where}: interval_90_m {interval!r} has a missing bound"]
    if interval[0] > interval[1]:
        return [f"{where}: interval_90_m {list(interval)!r} is not ordered (low above high)"]
    if isinstance(point, (int, float)) and math.isfinite(point) and not interval[0] <= point <= interval[1]:
        return [f"{where}: the point {point:.6g} m is not inside its interval_90_m {list(interval)!r}"]
    return []


# Arms whose answer depends on every one of the seven ratios, so identical answers on blasts whose ratios
# differ mean the arm ignored its inputs. The design-driven arms (Kuznetsov and the others that read the
# absolute pattern) are not listed: they legitimately ignore a ratio they do not use, such as the block size.
EVERY_RATIO_ARMS = frozenset(
    {"svr-rbf", "svr-poly", "random-forest", "xgboost", "stacking", "gaussian-process", "quantile-boosting"}
)


def _constant_problems(payload: dict, *, where: str) -> list[str]:
    """A constant answer on blasts whose inputs differ: the third class of the units convention.

    Three answered blasts with one identical size, while their seven ratios differ, means the arm ignored
    its inputs (a unit or a column mix-up). Only the arms that read every ratio are examined.
    """
    inputs = {
        b.get("blast_id"): json.dumps(b.get("features"), sort_keys=True)
        for b in payload.get("blasts", [])
    }
    found: list[str] = []
    for arm, row in payload.get("predictions", {}).items():
        if arm not in EVERY_RATIO_ARMS:
            continue
        answered = {k: c["x50_m"] for k, c in row.items() if isinstance(c.get("x50_m"), (int, float))}
        sizes = list(answered.values())
        varied = len({inputs.get(k) for k in answered}) > 1
        if varied and len(sizes) >= 3 and len(set(sizes)) == 1:
            found.append(
                f"{where}/{arm}: one size ({sizes[0]:.6g} m) for {len(sizes)} blasts whose inputs differ"
            )
    return found


def case_problems(payload: dict, bounds: Bounds, *, where: str) -> list[str]:
    """Every finding of a case artifact: predictions and intervals, variant curves, curve x50."""
    found: list[str] = _constant_problems(payload, where=where)
    for arm, row in payload.get("predictions", {}).items():
        for blast_id, cell in row.items():
            place = f"{where}/{arm}/{blast_id}"
            found += _size(f"{place} x50_m", cell.get("x50_m"), bounds)
            found += _interval(place, cell.get("x50_m"), cell.get("interval_90_m"), bounds)
    for arm, row in payload.get("variant_curves", {}).items():
        for variant_id, value in row.items():
            found += _size(f"{where}/variant_curves/{arm}/{variant_id}", value, bounds)
    for arm, curve in payload.get("distributions", {}).items():
        found += _size(f"{where}/distributions/{arm} x50_m", curve.get("x50_m"), bounds)
    return found


def benchmark_problems(payload: dict, bounds: Bounds) -> list[str]:
    """Every finding of the benchmark: held-out predictions and intervals, the network seed spread."""
    found: list[str] = []
    for protocol, block in payload.get("protocols", {}).items():
        for arm, row in block.get("arms", {}).items():
            predictions = row.get("predictions")
            if not isinstance(predictions, dict):
                continue
            intervals = row.get("intervals_90_m") or {}
            for blast_id, value in predictions.items():
                place = f"benchmark/{protocol}/{arm}/{blast_id}"
                found += _size(f"{place} x50_m", value, bounds)
                found += _interval(place, value, intervals.get(blast_id), bounds)
    for blast_id, row in payload.get("network_seed_sweep", {}).get("per_blast", {}).items():
        for field in ("min_m", "max_m"):
            found += _size(f"benchmark/network_seed_sweep/{blast_id} {field}", row.get(field), bounds)
    return found


def models_problems(payload: dict, bounds: Bounds, *, where: str) -> list[str]:
    """Every finding of a models file: the originals' predictions in metres at every shipped blast."""
    found: list[str] = []
    fixtures = payload.get("fixtures", {})
    inputs = fixtures.get("inputs", [])
    for arm, values in fixtures.get("expected", {}).items():
        if arm in FACTOR_ARMS:
            continue
        for index, value in enumerate(values):
            blast = inputs[index]["blast_id"] if index < len(inputs) else str(index)
            found += _size(f"{where}/fixtures/{arm}/{blast}", value, bounds)
    for arm, rows in fixtures.get("expected_interval_90_m", {}).items():
        for index, interval in enumerate(rows):
            blast = inputs[index]["blast_id"] if index < len(inputs) else str(index)
            found += _interval(f"{where}/fixtures/{arm}/{blast}", None, interval, bounds)
    return found


def assert_clean(problems: Sequence[str]) -> None:
    """Stop the bake with every finding, or return."""
    if problems:
        shown = "\n  ".join(problems[:20])
        more = f"\n  ... and {len(problems) - 20} more" if len(problems) > 20 else ""
        raise UnitsGateError(
            f"the units gate found {len(problems)} value(s) outside the observable:\n  {shown}{more}"
        )
