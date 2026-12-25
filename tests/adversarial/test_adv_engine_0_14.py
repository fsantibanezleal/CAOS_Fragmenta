"""Plants for the feature size-curve (the product on blastfrag 0.14.0, the whole size curve), one planted defect
per requirement the pipeline holds (ADR-0075, template guard check 4). Same method as
``test_adv_engine_0_13.py``: the defect is planted in a throwaway copy, the requirement's own gate runs on the
copy, and it must fail naming what was planted. A plant never bakes and never writes into the real tree. The
requirements of the App are planted in the front end's own tests (``frontend/test``).
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from test_adv_engine_0_5 import edit
from test_adv_pipeline import BENCHMARK, Run, mutate, run_gates

pytest.importorskip("blastfrag")

ENGINE = "tests/test_engine_0_5.py::"
NEW = "tests/test_engine_0_14.py::"
SCHEMA = "docs/contracts/schemas/benchmark.schema.json"
CURVES = "size_curve"

GATES: dict[str, tuple[str, ...]] = {
    "SZ-001": (
        ENGINE + "test_the_engine_is_pinned_to_0_14_0_in_the_precompute_and_notebook_requirements",
        NEW + "test_every_artifact_carries_the_engine_stamp_0_14_000",
    ),
    "SZ-002": (NEW + "test_the_spreads_the_usual_ratios_and_the_test_are_the_engines",),
    "SZ-003": (NEW + "test_every_curve_fixture_is_the_engines_answer_and_every_branch_has_one",),
    "SZ-004": (NEW + "test_the_two_objects_the_curve_stands_beside_did_not_move_from_release_0_17_000",),
    "SZ-005": (
        NEW + "test_the_benchmark_contract_is_2_10_0_with_size_curve_typed_optional_and_in_the_generated_types",
    ),
}


def _refuse(repo: Path, requirement: str, named: str, gate: int = 0) -> None:
    outcomes, out = run_gates(repo, *GATES[requirement])
    Run(outcomes, out).must_fail(GATES[requirement][gate], named)


def test_every_engine_0_14_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_sz_001_an_engine_pin_that_is_not_0_14_0_is_found(repo: Path) -> None:
    edit(repo, "requirements-precompute.txt", "blastfrag==0.14.0", "blastfrag==0.13.0")
    _refuse(repo, "SZ-001", "requirements-precompute.txt")


def test_sz_001_an_artifact_of_the_older_engine_is_found(repo: Path) -> None:
    mutate(repo, BENCHMARK, lambda b: b.update(engine_version=".".join(("0", "13", "000"))))
    _refuse(repo, "SZ-001", "13.000", gate=1)


def test_sz_002_an_outcome_that_is_not_the_engines_is_found(repo: Path) -> None:
    def turned(b: dict) -> None:
        next(q for q in b[CURVES]["test"]["claims"] if q["id"] == "predictive")["outcome_by_paper"] = "supported"

    mutate(repo, BENCHMARK, turned)
    _refuse(repo, "SZ-002", "outcome_by_paper: 'not supported' is not 'supported'")


def test_sz_002_a_spread_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        b[CURVES]["shape"]["fine"]["between"] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    _refuse(repo, "SZ-002", "shape/fine/between")


def test_sz_002_a_usual_ratio_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        b[CURVES]["usual"]["bench_height_over_burden"] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    _refuse(repo, "SZ-002", "usual/bench_height_over_burden")


def test_sz_003_an_answer_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        b[CURVES]["fixtures"][0]["answer"]["interval_90_m"][5][1] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    _refuse(repo, "SZ-003", "curves-alike")


def test_sz_003_a_branch_without_a_fixture_is_found(repo: Path) -> None:
    def dropped(b: dict) -> None:
        b[CURVES]["fixtures"] = [f for f in b[CURVES]["fixtures"] if not any(f["answer"]["filled"])]

    mutate(repo, BENCHMARK, dropped)
    _refuse(repo, "SZ-003", "no fixture of a")


def test_sz_004_a_moved_object_of_the_release_before_is_found(repo: Path) -> None:
    def moved(b: dict) -> None:
        b["share_passing"]["line"]["spread"] *= 1.000001

    mutate(repo, BENCHMARK, moved)
    _refuse(repo, "SZ-004", "share_passing moved from the release before this engine")


def test_sz_005_a_schema_without_size_curve_is_found(repo: Path) -> None:
    path = repo / SCHEMA
    schema = json.loads(path.read_text(encoding="utf-8"))
    del schema["properties"][CURVES]
    path.write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8", newline="\n")
    _refuse(repo, "SZ-005", CURVES)
