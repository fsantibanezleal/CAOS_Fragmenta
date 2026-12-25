"""Plants for the feature share-passing (the product on blastfrag 0.13.0, the percent under one size), one planted
defect per requirement the pipeline holds (ADR-0075, template guard check 4). Same method as
``test_adv_engine_0_12.py``: the defect is planted in a throwaway copy, the requirement's own gate runs on the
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
NEW = "tests/test_engine_0_13.py::"
SCHEMA = "docs/contracts/schemas/benchmark.schema.json"
SHARES = "share_passing"

GATES: dict[str, tuple[str, ...]] = {
    "SH-001": (
        ENGINE + "test_the_engine_is_pinned_to_0_14_0_in_the_precompute_and_notebook_requirements",
        NEW + "test_every_artifact_carries_the_stamp_of_the_pinned_engine",
    ),
    "SH-002": (NEW + "test_the_line_and_the_test_are_the_engines",),
    "SH-003": (NEW + "test_every_share_fixture_is_the_engines_answer_and_every_branch_has_one",),
    "SH-004": (NEW + "test_the_mine_hypotheses_did_not_move_from_release_0_16_000",),
    "SH-005": (
        NEW + "test_the_benchmark_contract_is_2_9_0_with_share_passing_typed_optional_and_in_the_generated_types",
    ),
}


def _refuse(repo: Path, requirement: str, named: str, gate: int = 0) -> None:
    outcomes, out = run_gates(repo, *GATES[requirement])
    Run(outcomes, out).must_fail(GATES[requirement][gate], named)


def test_every_engine_0_13_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_sh_001_an_engine_pin_that_is_not_the_release_s_is_found(repo: Path) -> None:
    edit(repo, "requirements-precompute.txt", "blastfrag==0.14.0", "blastfrag==0.12.0")
    _refuse(repo, "SH-001", "requirements-precompute.txt")


def test_sh_001_an_artifact_of_the_older_engine_is_found(repo: Path) -> None:
    mutate(repo, BENCHMARK, lambda b: b.update(engine_version=".".join(("0", "12", "000"))))
    _refuse(repo, "SH-001", "12.000", gate=1)


def test_sh_002_an_outcome_that_is_not_the_engines_is_found(repo: Path) -> None:
    def turned(b: dict) -> None:
        next(q for q in b[SHARES]["test"]["questions"] if q["id"] == "predictive")["outcome"] = "supported"

    mutate(repo, BENCHMARK, turned)
    _refuse(repo, "SH-002", "outcome: 'refuted' is not 'supported'")


def test_sh_002_a_spread_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        b[SHARES]["line"]["spread"] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    _refuse(repo, "SH-002", "line/spread")


def test_sh_003_an_answer_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        b[SHARES]["fixtures"][0]["answer"]["interval_90"][0] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    _refuse(repo, "SH-003", "shares-alike")


def test_sh_003_a_branch_without_a_fixture_is_found(repo: Path) -> None:
    def dropped(b: dict) -> None:
        b[SHARES]["fixtures"] = [
            f for f in b[SHARES]["fixtures"] if all(row["passing"] < 1 for row in f["measured"])
        ]

    mutate(repo, BENCHMARK, dropped)
    _refuse(repo, "SH-003", "no fixture of a pile without blocks")


def test_sh_004_a_moved_mine_hypotheses_object_is_found(repo: Path) -> None:
    def moved(b: dict) -> None:
        weights = b["mine_hypotheses"]["prior"]["weights"]
        weights[next(iter(weights))][0] *= 1.000001

    mutate(repo, BENCHMARK, moved)
    _refuse(repo, "SH-004", "mine_hypotheses moved from the release before this engine")


def test_sh_005_a_schema_without_share_passing_is_found(repo: Path) -> None:
    path = repo / SCHEMA
    schema = json.loads(path.read_text(encoding="utf-8"))
    del schema["properties"][SHARES]
    path.write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8", newline="\n")
    _refuse(repo, "SH-005", SHARES)
