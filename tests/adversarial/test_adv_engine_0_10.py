"""Plants for the feature engine-0-10 (the product on blastfrag 0.10.0, the report of the two published models fitted on
sieved blasts), one planted defect per requirement (ADR-0075, template guard check 4). Same method as
``test_adv_engine_0_8.py``: the defect is planted in a throwaway copy, the requirement's own gate runs on the copy, and
it must fail naming what was planted. A plant never bakes and never writes into the real tree.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from test_adv_engine_0_5 import edit
from test_adv_pipeline import BENCHMARK, Run, mutate, run_gates

pytest.importorskip("blastfrag")

ENGINE = "tests/test_engine_0_5.py::"
NEW = "tests/test_engine_0_10.py::"
SCHEMA = "docs/contracts/schemas/benchmark.schema.json"
SIEVED = "published_sieved"

GATES: dict[str, tuple[str, ...]] = {
    "PS-001": (ENGINE + "test_the_engine_is_pinned_to_0_14_0_in_the_precompute_and_notebook_requirements",),
    "PS-002": (NEW + "test_the_numbers_of_published_sieved_equal_the_engines_report_to_1e_12",),
    "PS-003": (
        NEW + "test_every_reason_of_published_sieved_is_bilingual_and_the_spanish_keeps_every_key_and_number",
    ),
    "PS-004": (NEW + "test_the_two_published_models_are_not_arms_of_any_protocol_of_the_benchmark",),
    "PS-005": (
        NEW
        + "test_the_benchmark_contract_is_2_6_0_with_published_sieved_typed_optional_and_in_the_generated_types",
    ),
    "PS-006": (
        NEW + "test_the_corpus_coverage_of_every_arm_is_0_of_97_and_the_in_fit_flags_are_the_engines",
    ),
}


def _first_scored(block: dict) -> dict:
    return next(
        b for a in block["arms"] for s in a["sites"] for b in s["blasts"] if b["x50_predicted_m"] is not None
    )


def _first_reason(block: dict) -> dict:
    return next(b for a in block["arms"] for s in a["sites"] for b in s["blasts"] if b["reason"] is not None)


def test_every_engine_0_10_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_ps_001_an_engine_pin_that_is_not_0_10_0_is_found(repo: Path) -> None:
    edit(repo, "requirements-precompute.txt", "blastfrag==0.14.0", "blastfrag==0.8.0")
    outcomes, out = run_gates(repo, *GATES["PS-001"])
    Run(outcomes, out).must_fail(GATES["PS-001"][0], "0.8.0")


def test_ps_002_a_number_of_the_sieved_report_that_drifted_from_the_engine_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        _first_scored(b[SIEVED])["x50_predicted_m"] *= 1.000001

    mutate(repo, BENCHMARK, drifted)
    outcomes, out = run_gates(repo, *GATES["PS-002"])
    Run(outcomes, out).must_fail(GATES["PS-002"][0], "x50_predicted_m")


def test_ps_003_a_reason_that_is_a_plain_english_string_is_found(repo: Path) -> None:
    def plain(b: dict) -> None:
        cell = _first_reason(b[SIEVED])
        cell["reason"] = cell["reason"]["en"]

    mutate(repo, BENCHMARK, plain)
    outcomes, out = run_gates(repo, *GATES["PS-003"])
    Run(outcomes, out).must_fail(GATES["PS-003"][0], "the fan model needs inputs")


def test_ps_003_a_spanish_reason_that_lost_a_key_of_the_english_is_found(repo: Path) -> None:
    def lost(b: dict) -> None:
        cell = _first_reason(b[SIEVED])
        cell["reason"]["es"] = (
            cell["reason"]["es"]
            .replace("explosive_energy_MJ_kg", "la energia")
            .replace("powder_factor_above_grade_kg_m3", "el factor")
        )

    mutate(repo, BENCHMARK, lost)
    outcomes, out = run_gates(repo, *GATES["PS-003"])
    Run(outcomes, out).must_fail(GATES["PS-003"][0], "_kg_")


def test_ps_004_a_published_model_scored_as_an_arm_of_a_protocol_is_found(repo: Path) -> None:
    def scored(b: dict) -> None:
        arms = b["protocols"]["leave-one-site-out"]["arms"]
        arms["xp-frag-2017"] = next(iter(arms.values()))

    mutate(repo, BENCHMARK, scored)
    outcomes, out = run_gates(repo, *GATES["PS-004"])
    Run(outcomes, out).must_fail(GATES["PS-004"][0], "xp-frag-2017")


def test_ps_005_a_schema_without_the_published_sieved_object_is_found(repo: Path) -> None:
    path = repo / SCHEMA
    schema = json.loads(path.read_text(encoding="utf-8"))
    del schema["properties"][SIEVED]
    path.write_text(json.dumps(schema, indent=2) + "\n", encoding="utf-8", newline="\n")
    outcomes, out = run_gates(repo, *GATES["PS-005"])
    Run(outcomes, out).must_fail(GATES["PS-005"][0], SIEVED)


def test_ps_006_a_corpus_coverage_or_an_in_fit_flag_that_drifted_is_found(repo: Path) -> None:
    def drifted(b: dict) -> None:
        arm = b[SIEVED]["arms"][3]
        arm["corpus"]["predicted"], arm["corpus"]["abstained"] = 3, 94
        arm["sites"][3]["in_fit"] = True

    mutate(repo, BENCHMARK, drifted)
    outcomes, out = run_gates(repo, *GATES["PS-006"])
    Run(outcomes, out).must_fail(GATES["PS-006"][0], "xp-frag-2017")
