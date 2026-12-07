"""The units gate (GUIDE R-B3, CAOS_MANAGE conventions/units-gate.md, contract 3): a prediction is in the
observable.  Every predicted x50 and every interval bound the product ships is finite, positive and inside
the observed range of x50 widened by one range on each side. The gate runs in the bake (before a document is
written) and over the shipped artifacts (in the release gate), so a cell baked before the gate existed
cannot survive either. The tests below plant the violations the gate exists for into a copy of the committed
documents and require each to be found: a prediction in millimetres, a NaN, an interval bound in
millimetres, an interval that is not ordered, a negative size.
"""

from __future__ import annotations

import copy
import json
import math
import shutil
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "data-pipeline"))

from pipeline.core import units_gate  # noqa: E402
from pipeline.stages import validate  # noqa: E402

DERIVED = ROOT / "data" / "derived"


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def bounds() -> units_gate.Bounds:
    return units_gate.engine_bounds()


@pytest.fixture(scope="module")
def murgul() -> dict:
    return _load(DERIVED / "real-murgul" / "case.json")


@pytest.fixture(scope="module")
def benchmark() -> dict:
    return _load(DERIVED / "benchmark.json")


def _first_answer(case: dict, arm: str) -> tuple[str, dict]:
    cells = case["predictions"][arm].items()
    return next((blast, cell) for blast, cell in cells if cell["x50_m"] is not None)


# ---------------------------------------------------------------------------------------------
# The range
# ---------------------------------------------------------------------------------------------

def test_the_range_is_the_observed_one_widened_by_one_range_on_each_side(bounds):
    assert (bounds.observed_low, bounds.observed_high) == (0.02, 0.96)
    # The sizes span a factor of 48, so one range on each side is a factor of 48 each way on the log scale the
    # engine models (ln x50): 0.02 / 48 = 0.000417 and 0.96 * 48 = 46.08 m.
    assert math.isclose(bounds.low, 0.02 / 48.0, rel_tol=1e-12)
    assert math.isclose(bounds.high, 0.96 * 48.0, rel_tol=1e-12)


def test_the_linear_widening_is_available_and_is_the_narrower_one(bounds):
    linear = units_gate.engine_bounds(widen="linear")
    assert math.isclose(linear.low, 0.02 - 0.94) and math.isclose(linear.high, 0.96 + 0.94)
    assert linear.high < bounds.high


def test_an_unknown_widening_is_refused():
    with pytest.raises(ValueError):
        units_gate.bounds_of([0.1, 0.5], widen="sideways")


def test_a_range_of_nothing_is_refused():
    with pytest.raises(ValueError):
        units_gate.bounds_of([])


# ---------------------------------------------------------------------------------------------
# What is committed passes
# ---------------------------------------------------------------------------------------------

def test_every_committed_case_artifact_is_in_the_observable(bounds):
    for path in sorted(DERIVED.glob("*/case.json")):
        assert units_gate.case_problems(_load(path), bounds, where=path.parent.name) == [], path


def test_the_committed_benchmark_is_in_the_observable(bounds, benchmark):
    assert units_gate.benchmark_problems(benchmark, bounds) == []


def test_every_committed_models_file_is_in_the_observable(bounds):
    for path in sorted((DERIVED / "models").glob("*.json")):
        assert units_gate.models_problems(_load(path), bounds, where=path.stem) == [], path


def test_the_release_gate_runs_the_units_gate_over_the_shipped_artifacts():
    report = validate.run(DERIVED)
    assert report.ok, report.problems
    assert report.summary["units_gate"] == "inside the observed range widened by one range"


# ---------------------------------------------------------------------------------------------
# Planted violations
# ---------------------------------------------------------------------------------------------

def test_a_prediction_in_millimetres_is_found(bounds, murgul):
    planted = copy.deepcopy(murgul)
    blast, cell = _first_answer(planted, "kuznetsov")
    cell["x50_m"] = cell["x50_m"] * 1000.0
    problems = units_gate.case_problems(planted, bounds, where="real-murgul")
    assert len(problems) == 1 and f"kuznetsov/{blast}" in problems[0] and "outside" in problems[0], problems


def test_a_prediction_a_million_times_too_small_is_found(bounds, murgul):
    """A size divided by 1000 can still sit above the lower bound (0.0004 m): the gate is loose, as the
    convention asks. A micrometre written as metres is far below it."""
    planted = copy.deepcopy(murgul)
    _, cell = _first_answer(planted, "xgboost")
    cell["x50_m"] = cell["x50_m"] / 1.0e6
    problems = units_gate.case_problems(planted, bounds, where="real-murgul")
    assert len(problems) == 1 and "outside" in problems[0], problems


def test_a_nan_prediction_is_found(bounds, murgul):
    planted = copy.deepcopy(murgul)
    _, cell = _first_answer(planted, "svr-rbf")
    cell["x50_m"] = float("nan")
    problems = units_gate.case_problems(planted, bounds, where="real-murgul")
    assert len(problems) == 1 and "not finite" in problems[0], problems


def test_an_infinite_prediction_is_found(bounds, murgul):
    planted = copy.deepcopy(murgul)
    _, cell = _first_answer(planted, "random-forest")
    cell["x50_m"] = float("inf")
    assert any("not finite" in p for p in units_gate.case_problems(planted, bounds, where="real-murgul"))


def test_a_zero_and_a_negative_size_are_found(bounds, murgul):
    for value in (0.0, -0.3):
        planted = copy.deepcopy(murgul)
        _, cell = _first_answer(planted, "kuznetsov")
        cell["x50_m"] = value
        assert units_gate.case_problems(planted, bounds, where="real-murgul"), value


def test_an_interval_bound_in_millimetres_is_found(bounds, murgul):
    planted = copy.deepcopy(murgul)
    cell = {"x50_m": 0.3, "interval_90_m": [100.0, 900.0]}
    planted["predictions"]["planted-arm"] = {"Mu1": cell}
    problems = units_gate.case_problems(planted, bounds, where="real-murgul")
    assert len(problems) == 2 and all("interval_90_m" in p for p in problems), problems


def test_an_interval_that_is_not_ordered_or_does_not_hold_its_point_is_found(bounds, murgul):
    planted = copy.deepcopy(murgul)
    planted["predictions"]["planted-arm"] = {
        "Mu1": {"x50_m": 0.3, "interval_90_m": [0.5, 0.2]},
        "Mu2": {"x50_m": 0.3, "interval_90_m": [0.4, 0.6]},
    }
    problems = units_gate.case_problems(planted, bounds, where="real-murgul")
    assert any("Mu1" in p and "ordered" in p for p in problems), problems
    assert any("Mu2" in p and "point" in p for p in problems), problems


def test_a_null_interval_and_an_abstention_are_not_violations(bounds, murgul):
    planted = copy.deepcopy(murgul)
    planted["predictions"]["planted-arm"] = {
        "Mu1": {"x50_m": 0.3, "interval_90_m": None},
        "Mu2": {"x50_m": None, "interval_90_m": None},
    }
    assert units_gate.case_problems(planted, bounds, where="real-murgul") == []


def test_a_planted_outlier_in_the_benchmark_predictions_is_found(bounds, benchmark):
    planted = copy.deepcopy(benchmark)
    row = planted["protocols"]["leave-one-site-out"]["arms"]["random-forest"]["predictions"]
    blast = next(b for b, v in row.items() if v is not None)
    row[blast] = row[blast] * 1000.0
    problems = units_gate.benchmark_problems(planted, bounds)
    assert len(problems) == 1 and f"random-forest/{blast}" in problems[0], problems


def test_a_planted_nan_in_the_benchmark_is_found(bounds, benchmark):
    planted = copy.deepcopy(benchmark)
    row = planted["protocols"]["leave-one-site-out"]["arms"]["xgboost"]["predictions"]
    blast = next(b for b, v in row.items() if v is not None)
    row[blast] = float("nan")
    assert any("not finite" in p for p in units_gate.benchmark_problems(planted, bounds))


def test_a_planted_outlier_in_a_models_file_is_found(bounds):
    planted = _load(DERIVED / "models" / "Murgul.json")
    arm = next(name for name in planted["fixtures"]["expected"] if name not in units_gate.FACTOR_ARMS)
    planted["fixtures"]["expected"][arm][0] = 2500.0
    problems = units_gate.models_problems(planted, bounds, where="Murgul")
    assert len(problems) == 1 and arm in problems[0], problems


def test_the_rock_factor_arms_are_not_judged_in_metres(bounds):
    planted = _load(DERIVED / "models" / "Murgul.json")
    assert "kuznetsov-transfer" in units_gate.FACTOR_ARMS
    assert units_gate.models_problems(planted, bounds, where="Murgul") == []


# ---------------------------------------------------------------------------------------------
# The gate in the two places it runs
# ---------------------------------------------------------------------------------------------

def test_the_release_gate_stops_on_a_planted_millimetre_prediction(tmp_path):
    """A cell baked before the gate existed cannot survive: the release gate re-reads the shipped artifact.

    The digest is recomputed after the plant, so the digest check does not mask the finding: only the units
    gate can fail here.
    """
    from pipeline.stages.export import digest

    copy_root = tmp_path / "derived"
    shutil.copytree(DERIVED, copy_root)
    path = copy_root / "real-murgul" / "case.json"
    payload = _load(path)
    payload.pop("digest")
    blast, cell = _first_answer(payload, "kuznetsov")
    cell["x50_m"] *= 1000.0
    payload["digest"] = digest({k: v for k, v in payload.items()})
    path.write_text(json.dumps(payload, sort_keys=True, indent=1), encoding="utf-8")
    index_path = copy_root / "manifests" / "index.json"
    index = _load(index_path)
    entry = next(e for e in index["cases"] if e["case_id"] == "real-murgul")
    entry["digest"] = payload["digest"]
    index_path.write_text(json.dumps(index, sort_keys=True, indent=1), encoding="utf-8")

    report = validate.run(copy_root)
    assert not report.ok
    assert any("units gate" in p and f"kuznetsov/{blast}" in p for p in report.problems), report.problems


def test_the_bake_refuses_to_write_a_document_with_a_violation(bounds, murgul):
    planted = copy.deepcopy(murgul)
    _, cell = _first_answer(planted, "kuznetsov")
    cell["x50_m"] = 840.0
    with pytest.raises(units_gate.UnitsGateError) as caught:
        units_gate.assert_clean(units_gate.case_problems(planted, bounds, where="real-murgul"))
    assert "kuznetsov" in str(caught.value)


# ---------------------------------------------------------------------------------------------
# A whole case in the wrong unit, and a constant on inputs that vary
# ---------------------------------------------------------------------------------------------

def _scaled(case: dict, factor: float) -> dict:
    planted = copy.deepcopy(case)
    for row in planted["predictions"].values():
        for cell in row.values():
            if cell.get("x50_m") is not None:
                cell["x50_m"] = cell["x50_m"] * factor
            if cell.get("interval_90_m"):
                cell["interval_90_m"] = [v * factor for v in cell["interval_90_m"]]
    return planted


def test_a_whole_case_in_millimetres_fails_on_almost_every_cell(bounds, murgul):
    """Metres written as millimetres (x1000): every size above 46.08 / 1000 m = 0.046 m is found."""
    problems = units_gate.case_problems(_scaled(murgul, 1000.0), bounds, where="real-murgul")
    answered = sum(
        1 for row in murgul["predictions"].values() for c in row.values() if c.get("x50_m") is not None
    )
    assert len(problems) >= answered, (len(problems), answered)


def test_a_whole_case_in_centimetres_fails(bounds, murgul):
    """Metres written as centimetres (x100): every size above 46.08 / 100 m = 0.46 m is found. The gate is
    loose by design, so a size below that stays inside; the case as a whole still fails."""
    problems = units_gate.case_problems(_scaled(murgul, 100.0), bounds, where="real-murgul")
    above = sum(
        1
        for row in murgul["predictions"].values()
        for c in row.values()
        if c.get("x50_m") is not None and c["x50_m"] * 100.0 > bounds.high
    )
    assert above > 0 and len(problems) >= above, (len(problems), above)


def test_a_constant_learned_prediction_on_varying_inputs_is_found(bounds, murgul):
    planted = copy.deepcopy(murgul)
    row = planted["predictions"]["xgboost"]
    for cell in row.values():
        if cell.get("x50_m") is not None:
            cell["x50_m"] = 0.3
    problems = units_gate.case_problems(planted, bounds, where="real-murgul")
    assert any("xgboost" in p and "one size" in p for p in problems), problems


def test_a_constant_on_inputs_that_do_not_differ_is_not_a_violation(bounds, murgul):
    planted = copy.deepcopy(murgul)
    for blast in planted["blasts"]:
        blast["features"] = dict(planted["blasts"][0]["features"])
    for cell in planted["predictions"]["xgboost"].values():
        if cell.get("x50_m") is not None:
            cell["x50_m"] = 0.3
    assert units_gate.case_problems(planted, bounds, where="real-murgul") == []
