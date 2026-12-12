"""Plants for the feature engine-0-6 (the product on blastfrag 0.6.0), one planted defect per requirement
(ADR-0075, template guard check 4). Same method as ``test_adv_engine_0_5.py``: the defect is planted in a throwaway
copy, the requirement's own gate runs on the copy, and it must fail naming what was planted. SA-008 is held by the
adversarial test of ``frontend/test/surface.test.ts``, which plants its own site mean.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from test_adv_engine_0_5 import edit
from test_adv_pipeline import BENCHMARK, DERIVED, Run, case_path, mutate, planted_copy, run_gates

pytest.importorskip("blastfrag")

ENGINE = "tests/test_engine_0_5.py::"
PIPELINE = "tests/test_pipeline.py::"
VERDICTS = "data-pipeline/pipeline/verdict_texts.py"
MODELS = "data-pipeline/pipeline/stages/models.py"

GATES: dict[str, tuple[str, ...]] = {
    "SA-001": (ENGINE + "test_the_two_anchor_arms_are_in_every_protocol_every_case_and_every_models_file",),
    "SA-002": (ENGINE + "test_each_proposed_method_is_judged_by_its_own_criterion_with_the_pinned_digest",),
    "SA-003": (
        ENGINE + "test_the_anchor_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers",
    ),
    "SA-004": (ENGINE + "test_an_anchor_arm_the_catalogue_does_not_know_stops_the_bake",),
    "SA-005": (ENGINE + "test_the_anchor_arms_abstain_at_miami_with_the_hole_diameter_reason_in_both_languages",),
    "SA-006": (PIPELINE + "test_the_portable_models_reproduce_the_fitted_models_at_every_fixture",),
    "SA-007": (ENGINE + "test_the_anchor_fixtures_are_made_from_inputs_alone_a_measured_size_never_reaches_the_arm",),
    "SA-009": (
        ENGINE + "test_the_calibration_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers",
        ENGINE + "test_the_calibration_verdict_is_in_the_benchmark_with_its_numbers_and_the_k_shot_curve_beside_it",
    ),
}

ARTIFACT = ("SA-001", "SA-002", "SA-005")
CALIBRATION_ARTIFACT = GATES["SA-009"][1]


@pytest.fixture(scope="module")
def planted(base_copy: Path, tmp_path_factory: pytest.TempPathFactory) -> Run:
    repo = planted_copy(base_copy, tmp_path_factory, "engine-0-6")

    def benchmark(b: dict) -> None:
        del b["protocols"]["dedup-random"]["arms"]["shrunk-anchor-transfer"]  # SA-001
        b["verdict"]["proposed_methods"]["shrunk-anchor-transfer"]["criterion_digest"] = "0" * 64  # SA-002
        b["verdict"]["proposed_methods"]["shrunk-anchor-calibration"]["k3_anchor_median_site_mae_log"] += 0.001  # SA-009

    mutate(repo, BENCHMARK, benchmark)

    def models(m: dict) -> None:
        del m["arms"]["shrunk-anchor"]  # SA-001

    mutate(repo, f"{DERIVED}/models/Murgul.json", models)

    def silent(a: dict) -> None:  # SA-005
        for cell in a["predictions"]["shrunk-anchor"].values():
            cell["reason"]["es"] = ""

    mutate(repo, case_path("real-miami"), silent)
    return Run(*run_gates(repo, *[g for rid in ARTIFACT for g in GATES[rid]], CALIBRATION_ARTIFACT))


def test_every_engine_0_6_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_sa_001_a_models_file_or_protocol_without_an_anchor_arm_is_found(planted: Run) -> None:
    planted.must_fail(GATES["SA-001"][0], "shrunk-anchor")


def test_sa_002_an_anchor_verdict_with_another_criterion_digest_is_found(planted: Run) -> None:
    planted.must_fail(GATES["SA-002"][0], "criterion_digest")


def test_sa_005_an_anchor_abstention_that_lost_its_spanish_reason_is_found(planted: Run) -> None:
    planted.must_fail(GATES["SA-005"][0], "shrunk-anchor")


def test_sa_006_a_fixture_that_drifted_from_the_reader_is_found(repo: Path) -> None:
    # Alone in its copy: with the anchor removed from another models file the walk would stop there first.
    def drifted(m: dict) -> None:
        m["fixtures"]["expected"]["shrunk-anchor-transfer"][0] *= 1.000001

    mutate(repo, f"{DERIVED}/models/Murgul.json", drifted)
    outcomes, out = run_gates(repo, *GATES["SA-006"])
    Run(outcomes, out).must_fail(GATES["SA-006"][0], "shrunk-anchor-transfer")


def test_sa_009_a_calibration_verdict_that_drifted_from_its_curve_is_found(planted: Run) -> None:
    planted.must_fail(CALIBRATION_ARTIFACT, "k3_anchor_median_site_mae_log")


def _source_plant(repo: Path, rid: str, rel: str, old: str, new: str, *says: str) -> None:
    edit(repo, rel, old, new)
    outcomes, out = run_gates(repo, *GATES[rid])
    Run(outcomes, out).must_fail(GATES[rid][0], *says)


def test_sa_003_an_english_anchor_sentence_that_drifted_from_the_engines_text_is_found(repo: Path) -> None:
    _source_plant(repo, "SA-003", VERDICTS, "by its criterion, declared after", "by its test, declared after", "by its test")


def test_sa_004_an_unknown_anchor_arm_that_no_longer_stops_the_bake_is_found(repo: Path) -> None:
    _source_plant(
        repo,
        "SA-004",
        VERDICTS,
        "    if v[\"arm\"] not in _ANCHOR_NAMES:",
        "    if False:",
        "KeyError: 'shrunk-anchor-new'",
    )


def test_sa_007_a_measured_size_that_reaches_the_anchor_is_found(repo: Path) -> None:
    _source_plant(
        repo,
        "SA-007",
        MODELS,
        "dataclasses.replace(blasts[i], x50_m=None)",
        "blasts[i]",
        "a measured size reached the arm",
    )


def test_sa_009_an_english_calibration_sentence_that_drifted_from_the_engines_text_is_found(repo: Path) -> None:
    _source_plant(repo, "SA-009", VERDICTS, "(needed 0.03 lower)", "(needed 0.04 lower)", "needed 0.04 lower")
