"""Plants for the feature engine-0-8 (the product on blastfrag 0.8.0, the censored Student-t predictive of the three
shrunk anchors), one planted defect per requirement (ADR-0075, template guard check 4). Same method as
``test_adv_engine_0_7.py``: the defect is planted in a throwaway copy, the requirement's own gate runs on the copy, and
it must fail naming what was planted. The browser requirements (PI-007 to PI-012) are held by the adversarial tests of
``frontend/test/studentT.test.ts``, ``learned.test.ts``, ``surface.test.ts``, ``benchmark.test.ts`` and
``intervals.test.ts``, which plant their own tables, documents and artifacts.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from test_adv_engine_0_5 import edit
from test_adv_pipeline import BENCHMARK, DERIVED, Run, case_path, mutate, planted_copy, run_gates

pytest.importorskip("blastfrag")

ENGINE = "tests/test_engine_0_5.py::"
NEW = "tests/test_engine_0_8.py::"
VERDICTS = "data-pipeline/pipeline/verdict_texts.py"
MODELS = "data-pipeline/pipeline/stages/models.py"
IMPUTED = "shrunk-anchor-imputed"
PREDICTIVE = "anchor-predictive"

GATES: dict[str, tuple[str, ...]] = {
    "PI-001": (ENGINE + "test_the_engine_is_pinned_to_0_10_0_in_the_precompute_and_notebook_requirements",),
    "PI-002": (
        NEW + "test_the_three_anchors_score_a_distribution_in_every_protocol_of_the_benchmark",
        NEW + "test_the_outcome_in_the_benchmark_is_the_engines_and_names_its_comparator_from_the_artifact",
    ),
    "PI-003": (
        NEW + "test_the_predictive_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers",
    ),
    "PI-004": (
        NEW + "test_the_predictive_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers",
    ),
    "PI-005": (
        NEW + "test_the_portable_interval_reader_reproduces_every_fixture_interval",
        NEW + "test_the_interval_fixture_is_built_by_the_portable_reader_and_a_mismatch_with_the_fitted_arm_stops_the_bake",
    ),
    "PI-006": (NEW + "test_every_case_carries_the_anchor_intervals",),
    "PI-013": (
        NEW + "test_the_anchor_interval_fixtures_are_made_from_inputs_alone_a_measured_size_never_reaches_an_interval",
    ),
}

ARTIFACT = ("PI-002",)


@pytest.fixture(scope="module")
def planted(base_copy: Path, tmp_path_factory: pytest.TempPathFactory) -> Run:
    repo = planted_copy(base_copy, tmp_path_factory, "engine-0-8")

    def benchmark(b: dict) -> None:
        distribution = b["protocols"]["leave-one-site-out"]["arms"][IMPUTED]["supports"]["all"]["distribution"]
        distribution["crps_ln"] = None  # PI-002, an anchor that does not score a distribution
        b["verdict"]["proposed_methods"][PREDICTIVE]["comparator"] = "a-decoy-arm"  # PI-002

    mutate(repo, BENCHMARK, benchmark)
    return Run(*run_gates(repo, *[g for rid in ARTIFACT for g in GATES[rid]]))


def test_every_engine_0_8_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_pi_001_an_engine_pin_that_is_not_0_8_0_is_found(repo: Path) -> None:
    edit(repo, "requirements-precompute.txt", "blastfrag==0.10.0", "blastfrag==0.7.0")
    outcomes, out = run_gates(repo, *GATES["PI-001"])
    Run(outcomes, out).must_fail(GATES["PI-001"][0], "0.7.0")


def test_pi_002_an_anchor_that_does_not_score_a_distribution_is_found(planted: Run) -> None:
    planted.must_fail(GATES["PI-002"][0], IMPUTED)


def test_pi_002_an_outcome_naming_a_comparator_the_comparison_does_not_is_found(planted: Run) -> None:
    planted.must_fail(GATES["PI-002"][1], "a-decoy-arm")


def test_pi_002_an_outcome_with_another_criterion_digest_is_found(repo: Path) -> None:
    def digest(b: dict) -> None:
        b["verdict"]["proposed_methods"][PREDICTIVE]["criterion_digest"] = "0" * 64

    mutate(repo, BENCHMARK, digest)
    outcomes, out = run_gates(repo, GATES["PI-002"][1])
    Run(outcomes, out).must_fail(GATES["PI-002"][1], "criterion_digest")


def test_pi_003_an_english_predictive_sentence_that_drifted_from_the_engines_text_is_found(repo: Path) -> None:
    edit(repo, VERDICTS, "the arm with the lowest such score among those", "the arm with the best such score among those")
    outcomes, out = run_gates(repo, *GATES["PI-003"])
    Run(outcomes, out).must_fail(GATES["PI-003"][0], "lowest such score")


def test_pi_004_a_comparator_fixed_in_the_text_instead_of_read_from_the_outcome_is_found(repo: Path) -> None:
    edit(
        repo,
        VERDICTS,
        "f\"{v['comparator_score']:.3f} for {v['comparator']}, the arm with the lowest such score among those \"",
        "f\"{v['comparator_score']:.3f} for gaussian-process, the arm with the lowest such score among those \"",
    )
    outcomes, out = run_gates(repo, *GATES["PI-004"])
    Run(outcomes, out).must_fail(GATES["PI-004"][0], "xgboost")


def test_pi_005_a_fixture_interval_that_drifted_from_the_reader_is_found(repo: Path) -> None:
    def drifted(m: dict) -> None:
        m["fixtures"]["expected_interval_90_m"][IMPUTED][0][1] *= 1.000001

    mutate(repo, f"{DERIVED}/models/Murgul.json", drifted)
    outcomes, out = run_gates(repo, GATES["PI-005"][0])
    Run(outcomes, out).must_fail(GATES["PI-005"][0], IMPUTED)


def test_pi_005_a_predictive_object_that_drifted_from_the_fitted_arm_is_found(repo: Path) -> None:
    def drifted(m: dict) -> None:
        m["arms"][IMPUTED]["predictive"]["sig2"] *= 2.0

    mutate(repo, f"{DERIVED}/models/Murgul.json", drifted)
    outcomes, out = run_gates(repo, GATES["PI-005"][0])
    Run(outcomes, out).must_fail(GATES["PI-005"][0], IMPUTED)


def test_pi_005_a_bake_that_no_longer_stops_on_a_mismatch_is_found(repo: Path) -> None:
    edit(repo, MODELS, "INTERVAL_PARITY = 1e-9", "INTERVAL_PARITY = 1e9")
    outcomes, out = run_gates(repo, GATES["PI-005"][1])
    Run(outcomes, out).must_fail(GATES["PI-005"][1], "DID NOT RAISE")


def test_pi_006_a_case_interval_that_does_not_hold_its_point_is_found(repo: Path) -> None:
    def planted_interval(a: dict) -> None:
        cell = next(c for c in a["predictions"][IMPUTED].values() if c["x50_m"] is not None)
        cell["interval_90_m"] = [cell["x50_m"] * 2.0, cell["x50_m"] * 3.0]

    mutate(repo, case_path("real-miami"), planted_interval)
    outcomes, out = run_gates(repo, *GATES["PI-006"])
    Run(outcomes, out).must_fail(GATES["PI-006"][0], "real-miami")


def test_pi_013_a_measured_size_that_reaches_an_interval_is_found(repo: Path) -> None:
    edit(repo, MODELS, "            row[\"features\"],\n            site_mean=means.get(blast.site),", "            blast,\n            site_mean=means.get(blast.site),")
    outcomes, out = run_gates(repo, *GATES["PI-013"])
    Run(outcomes, out).must_fail(GATES["PI-013"][0], "a measured size reached an interval")
