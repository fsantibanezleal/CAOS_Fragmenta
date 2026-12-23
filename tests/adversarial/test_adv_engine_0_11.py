"""Plants for the feature engine-0-11 (the product on blastfrag 0.11.0, the report of every benchmark arm on the
five fines-counted external sites), one planted defect per requirement (ADR-0075, template guard check 4). Same
method as ``test_adv_engine_0_10.py``: the defect is planted in a throwaway copy, the requirement's own gate runs
on the copy, and it must fail naming what was planted. A plant never bakes and never writes into the real tree.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from test_adv_engine_0_5 import edit
from test_adv_pipeline import BENCHMARK, Run, mutate, run_gates

pytest.importorskip("blastfrag")

ENGINE = "tests/test_engine_0_5.py::"
NEW = "tests/test_engine_0_11.py::"
SCHEMA = "docs/contracts/schemas/benchmark.schema.json"
EXTERNAL = "external_methods"

GATES: dict[str, tuple[str, ...]] = {
    "XR-001": (ENGINE + "test_the_engine_is_pinned_to_0_11_0_in_the_precompute_and_notebook_requirements",),
    "XR-002": (NEW + "test_external_methods_is_the_engines_report_number_by_number",),
    "XR-003": (
        NEW + "test_every_reason_of_external_methods_is_bilingual_and_the_spanish_keeps_every_number_and_name",
    ),
    "XR-004": (NEW + "test_no_score_of_any_protocol_and_no_model_point_moved_from_release_0_14_000",),
    "XR-005": (
        NEW
        + "test_the_benchmark_contract_is_2_7_0_with_external_methods_typed_optional_and_in_the_generated_types",
    ),
    "XR-006": (NEW + "test_the_two_cases_are_present_and_in_order",),
    "XR-007": (NEW + "test_the_sites_the_excluded_site_and_the_null_equal_those_of_published_sieved",),
}


def _blasts(block: dict):
    return (b for c in block["cases"] for a in c["arms"] for s in a["sites"] for b in s["blasts"])


def _reason_of(block: dict, start: str) -> dict:
    return next(b for b in _blasts(block) if b["reason"] is not None and b["reason"]["en"].startswith(start))


def test_every_engine_0_11_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_xr_001_an_engine_pin_that_is_not_0_11_0_is_found(repo: Path) -> None:
    edit(repo, "requirements-precompute.txt", "blastfrag==0.11.0", "blastfrag==0.10.0")
    outcomes, out = run_gates(repo, *GATES["XR-001"])
    Run(outcomes, out).must_fail(GATES["XR-001"][0], "0.10.0")


def test_xr_002_a_number_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        next(x for x in _blasts(b[EXTERNAL]) if x["x50_predicted_m"] is not None)["x50_predicted_m"] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    outcomes, out = run_gates(repo, *GATES["XR-002"])
    Run(outcomes, out).must_fail(GATES["XR-002"][0], "x50_predicted_m")


def test_xr_003_a_reason_that_is_a_plain_english_string_is_found(repo: Path) -> None:
    def plain(b: dict) -> None:
        cell = _reason_of(b[EXTERNAL], "no rock factor")
        cell["reason"] = cell["reason"]["en"]

    mutate(repo, BENCHMARK, plain)
    outcomes, out = run_gates(repo, *GATES["XR-003"])
    Run(outcomes, out).must_fail(GATES["XR-003"][0], "no rock factor")


def test_xr_003_a_spanish_reason_that_lost_the_site_is_found(repo: Path) -> None:
    def lost(b: dict) -> None:
        cell = _reason_of(b[EXTERNAL], "no rock factor")
        cell["reason"]["es"] = cell["reason"]["es"].replace("Barap", "el sitio")

    mutate(repo, BENCHMARK, lost)
    outcomes, out = run_gates(repo, *GATES["XR-003"])
    Run(outcomes, out).must_fail(GATES["XR-003"][0], "Barap")


def test_xr_004_a_moved_score_is_found(repo: Path) -> None:
    def moved(b: dict) -> None:
        b["protocols"]["leave-one-site-out"]["arms"]["xgboost"]["rmse_m"] *= 1.001

    mutate(repo, BENCHMARK, moved)
    outcomes, out = run_gates(repo, *GATES["XR-004"])
    Run(outcomes, out).must_fail(GATES["XR-004"][0], "xgboost")


def test_xr_005_a_schema_without_external_methods_is_found(repo: Path) -> None:
    path = repo / SCHEMA
    schema = json.loads(path.read_text(encoding="utf-8"))
    del schema["properties"][EXTERNAL]
    path.write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8", newline="\n")
    outcomes, out = run_gates(repo, *GATES["XR-005"])
    Run(outcomes, out).must_fail(GATES["XR-005"][0], EXTERNAL)


def test_xr_006_swapped_cases_are_found(repo: Path) -> None:
    mutate(repo, BENCHMARK, lambda b: b[EXTERNAL]["cases"].reverse())
    outcomes, out = run_gates(repo, *GATES["XR-006"])
    Run(outcomes, out).must_fail(GATES["XR-006"][0], "withheld")


def test_xr_007_a_null_that_differs_from_published_sieved_is_found(repo: Path) -> None:
    def moved(b: dict) -> None:
        b[EXTERNAL]["null"]["sites"][0]["mae_log"] += 0.001

    mutate(repo, BENCHMARK, moved)
    outcomes, out = run_gates(repo, *GATES["XR-007"])
    Run(outcomes, out).must_fail(GATES["XR-007"][0], "null")
