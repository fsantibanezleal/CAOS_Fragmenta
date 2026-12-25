"""Plants for the feature engine-0-12 (the product on blastfrag 0.12.0, the next blast of a mine), one planted
defect per requirement (ADR-0075, template guard check 4). Same method as ``test_adv_engine_0_11.py``: the
defect is planted in a throwaway copy, the requirement's own gate runs on the copy, and it must fail naming
what was planted. A plant never bakes and never writes into the real tree.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from test_adv_engine_0_5 import edit
from test_adv_pipeline import BENCHMARK, Run, mutate, run_gates

pytest.importorskip("blastfrag")

ENGINE = "tests/test_engine_0_5.py::"
SCORES = "tests/test_engine_0_11.py::"
NEW = "tests/test_engine_0_12.py::"
SCHEMA = "docs/contracts/schemas/benchmark.schema.json"
MINES = "mine_hypotheses"

GATES: dict[str, tuple[str, ...]] = {
    "MH-001": (ENGINE + "test_the_engine_is_pinned_to_0_14_0_in_the_precompute_and_notebook_requirements",),
    "MH-002": (NEW + "test_the_prior_and_the_test_are_the_engines_documents",),
    "MH-003": (NEW + "test_every_fixture_is_the_engines_answer_and_every_branch_has_one",),
    "MH-004": (NEW + "test_every_real_site_has_its_facts_and_the_prior_knows_them",),
    "MH-005": (SCORES + "test_no_score_of_any_protocol_and_no_model_point_moved_from_release_0_14_000",),
    "MH-006": (
        NEW
        + "test_the_benchmark_contract_is_2_8_0_with_mine_hypotheses_typed_optional_and_in_the_generated_types",
    ),
}


def _refuse(repo: Path, requirement: str, named: str) -> None:
    outcomes, out = run_gates(repo, *GATES[requirement])
    Run(outcomes, out).must_fail(GATES[requirement][0], named)


def test_every_engine_0_12_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_mh_001_an_engine_pin_that_is_not_0_12_0_is_found(repo: Path) -> None:
    edit(repo, "requirements-precompute.txt", "blastfrag==0.14.0", "blastfrag==0.11.0")
    _refuse(repo, "MH-001", "requirements-precompute.txt")


def test_mh_002_an_outcome_that_is_not_the_engines_is_found(repo: Path) -> None:
    def turned(b: dict) -> None:
        next(q for q in b[MINES]["test"]["questions"] if q["id"] == "few")["outcome"] = "supported"

    mutate(repo, BENCHMARK, turned)
    _refuse(repo, "MH-002", "outcome: 'refuted' is not 'supported'")


def test_mh_002_a_weight_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        weights = b[MINES]["prior"]["weights"]
        weights[next(iter(weights))][0] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    _refuse(repo, "MH-002", "prior/weights")


def test_mh_003_an_answer_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        b[MINES]["fixtures"][0]["answer"]["x50_m"] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    _refuse(repo, "MH-003", "three-alike")


def test_mh_003_a_branch_without_a_fixture_is_found(repo: Path) -> None:
    def dropped(b: dict) -> None:
        b[MINES]["fixtures"] = [f for f in b[MINES]["fixtures"] if f["country"] is not None]

    mutate(repo, BENCHMARK, dropped)
    _refuse(repo, "MH-003", "no fixture of a country the prior has not seen")


def test_mh_004_a_site_without_its_facts_is_found(repo: Path) -> None:
    mutate(repo, BENCHMARK, lambda b: b[MINES]["sites"].pop("Murgul"))
    _refuse(repo, "MH-004", "Murgul")


def test_mh_005_a_moved_score_is_found(repo: Path) -> None:
    def moved(b: dict) -> None:
        b["protocols"]["leave-one-site-out"]["arms"]["shrunk-anchor"]["rmse_m"] *= 1.001

    mutate(repo, BENCHMARK, moved)
    _refuse(repo, "MH-005", "shrunk-anchor")


def test_mh_006_a_schema_without_mine_hypotheses_is_found(repo: Path) -> None:
    path = repo / SCHEMA
    schema = json.loads(path.read_text(encoding="utf-8"))
    del schema["properties"][MINES]
    path.write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8", newline="\n")
    _refuse(repo, "MH-006", MINES)
