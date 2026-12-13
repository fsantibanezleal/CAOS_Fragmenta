"""Plants for the feature engine-0-7 (the product on blastfrag 0.7.0, the scale-free Kuznetsov anchor and the shrunk anchor with
an imputed hole diameter), one planted defect per
requirement (ADR-0075, template guard check 4). Same method as ``test_adv_engine_0_6.py``: the defect is planted in a throwaway
copy, the requirement's own gate runs on the copy, and it must fail naming what was planted. SF-008 is held by the adversarial
tests of ``frontend/test/learned.test.ts`` and ``frontend/test/surface.test.ts``, which plant their own site means.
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
ARM = "scale-free-anchor"
IMPUTED = "shrunk-anchor-imputed"

GATES: dict[str, tuple[str, ...]] = {
    "SF-001": (ENGINE + "test_the_scale_free_arm_is_in_every_protocol_every_case_and_every_models_file",),
    "SF-002": (ENGINE + "test_each_proposed_method_is_judged_by_its_own_criterion_with_the_pinned_digest",),
    "SF-003": (
        ENGINE + "test_the_scale_free_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers",
    ),
    "SF-004": (ENGINE + "test_the_scale_free_statement_names_the_comparator_the_engine_chose",),
    "SF-005": (ENGINE + "test_the_scale_free_arm_answers_miami_everywhere_with_an_interval",),
    "SF-006": (PIPELINE + "test_the_portable_models_reproduce_the_fitted_models_at_every_fixture",),
    "SF-007": (
        ENGINE + "test_the_scale_free_fixtures_are_made_from_inputs_alone_a_measured_size_never_reaches_the_arm",
    ),
    "SF-009": (
        ENGINE + "test_the_scale_free_verdict_in_the_benchmark_names_its_comparator_and_carries_the_miami_numbers",
    ),
    "IM-001": (ENGINE + "test_the_imputed_arm_is_in_every_protocol_every_case_and_every_models_file",),
    "IM-002": (ENGINE + "test_each_proposed_method_is_judged_by_its_own_criterion_with_the_pinned_digest",),
    "IM-003": (
        ENGINE + "test_the_imputed_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers",
    ),
    "IM-004": (
        ENGINE
        + "test_the_imputed_verdict_names_its_comparator_from_the_artifact_and_supersedes_the_scale_free_anchor",
    ),
    "IM-005": (ENGINE + "test_the_imputed_arm_answers_miami_with_the_block_size_everywhere",),
    "IM-006": (PIPELINE + "test_the_portable_models_reproduce_the_fitted_models_at_every_fixture",),
    "IM-007": (
        ENGINE + "test_the_imputed_fixtures_are_made_from_inputs_alone_a_measured_size_never_reaches_the_arm",
    ),
    "IM-008": (
        ENGINE
        + "test_the_two_existing_anchors_are_unchanged_and_the_imputed_arm_equals_the_transfer_anchor_where_there_is_geometry",
    ),
}

ARTIFACT = ("SF-001", "SF-002", "SF-005", "SF-009", "IM-001", "IM-004", "IM-005")


@pytest.fixture(scope="module")
def planted(base_copy: Path, tmp_path_factory: pytest.TempPathFactory) -> Run:
    repo = planted_copy(base_copy, tmp_path_factory, "engine-0-7")

    def benchmark(b: dict) -> None:
        del b["protocols"]["dedup-random"]["arms"][ARM]  # SF-001
        b["verdict"]["proposed_methods"][ARM]["criterion_digest"] = "0" * 64  # SF-002
        b["verdict"]["proposed_methods"][ARM]["comparator"] = "a-decoy-arm"  # SF-009
        del b["protocols"]["random-8020"]["arms"][IMPUTED]  # IM-001
        b["verdict"]["proposed_methods"][IMPUTED]["comparator"] = "an-imputed-decoy"  # IM-004

    mutate(repo, BENCHMARK, benchmark)

    def miami(a: dict) -> None:  # SF-005, the arm abstains where it must answer
        for cell in a["predictions"][ARM].values():
            cell.update({"x50_m": None, "interval_90_m": None, "abstained": True})

    def miami_imputed(a: dict) -> None:  # IM-005, the imputed arm abstains where it must answer
        for cell in a["predictions"][IMPUTED].values():
            cell.update({"x50_m": None, "abstained": True})

    mutate(repo, case_path("real-miami"), miami)
    mutate(repo, case_path("real-miami"), miami_imputed)
    return Run(*run_gates(repo, *[g for rid in ARTIFACT for g in GATES[rid]]))


def test_every_engine_0_7_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_sf_001_a_protocol_without_the_scale_free_arm_is_found(planted: Run) -> None:
    planted.must_fail(GATES["SF-001"][0], "dedup-random")


def test_sf_002_a_scale_free_verdict_with_another_criterion_digest_is_found(planted: Run) -> None:
    planted.must_fail(GATES["SF-002"][0], "criterion_digest")


def test_sf_005_a_scale_free_arm_that_abstains_at_miami_is_found(planted: Run) -> None:
    planted.must_fail(GATES["SF-005"][0], "abstained at Miami")


def test_sf_009_a_verdict_naming_a_comparator_the_comparison_does_not_is_found(planted: Run) -> None:
    planted.must_fail(GATES["SF-009"][0], "names a comparator")


def test_sf_006_a_fixture_that_drifted_from_the_reader_is_found(repo: Path) -> None:
    # Alone in its copy: with the arm removed from another models file the walk would stop there first.
    def drifted(m: dict) -> None:
        m["fixtures"]["expected"][ARM][0] *= 1.000001

    mutate(repo, f"{DERIVED}/models/Murgul.json", drifted)
    outcomes, out = run_gates(repo, *GATES["SF-006"])
    Run(outcomes, out).must_fail(GATES["SF-006"][0], ARM)


def _source_plant(repo: Path, rid: str, rel: str, old: str, new: str, *says: str) -> None:
    edit(repo, rel, old, new)
    outcomes, out = run_gates(repo, *GATES[rid])
    Run(outcomes, out).must_fail(GATES[rid][0], *says)


def test_sf_003_an_english_scale_free_sentence_that_drifted_from_the_engines_text_is_found(repo: Path) -> None:
    _source_plant(repo, "SF-003", VERDICTS, "(needed lower)", "(needed much lower)", "needed much lower")


def test_sf_004_a_comparator_fixed_in_the_text_instead_of_read_from_the_verdict_is_found(repo: Path) -> None:
    _source_plant(
        repo,
        "SF-004",
        VERDICTS,
        "f\"{v['comparator_score']:.3f} for {v['comparator']}, the best arm that answers every blast, a \"",
        "f\"{v['comparator_score']:.3f} for quantile-boosting, the best arm that answers every blast, a \"",
        "quantile-boosting",
    )


def test_sf_007_a_measured_size_that_reaches_the_scale_free_arm_is_found(repo: Path) -> None:
    _source_plant(
        repo,
        "SF-007",
        MODELS,
        "dataclasses.replace(blasts[i], x50_m=None)",
        "blasts[i]",
        "a measured size reached the arm",
    )


def test_im_001_a_protocol_without_the_imputed_arm_is_found(planted: Run) -> None:
    planted.must_fail(GATES["IM-001"][0], "random-8020")


def test_im_004_a_verdict_naming_a_comparator_the_comparison_does_not_is_found(planted: Run) -> None:
    planted.must_fail(GATES["IM-004"][0], "an-imputed-decoy")


def test_im_005_an_imputed_arm_that_abstains_at_miami_is_found(planted: Run) -> None:
    planted.must_fail(GATES["IM-005"][0], "abstained")


def test_im_002_an_imputed_verdict_with_another_criterion_digest_is_found(repo: Path) -> None:
    def digest(b: dict) -> None:
        b["verdict"]["proposed_methods"][IMPUTED]["criterion_digest"] = "0" * 64

    mutate(repo, BENCHMARK, digest)
    outcomes, out = run_gates(repo, *GATES["IM-002"])
    Run(outcomes, out).must_fail(GATES["IM-002"][0], "criterion_digest")


def test_im_006_an_imputed_fixture_that_drifted_from_the_reader_is_found(repo: Path) -> None:
    def drifted(m: dict) -> None:
        m["fixtures"]["expected"][IMPUTED][0] *= 1.000001

    mutate(repo, f"{DERIVED}/models/Murgul.json", drifted)
    outcomes, out = run_gates(repo, *GATES["IM-006"])
    Run(outcomes, out).must_fail(GATES["IM-006"][0], IMPUTED)


def test_im_006b_an_imputed_site_mean_that_drifted_from_the_fixtures_is_found(repo: Path) -> None:
    def forgot(m: dict) -> None:
        m["fixtures"]["imputed_site_means"]["Murgul"][0] += 0.05  # a site with geometry: the level moves its answers

    mutate(repo, f"{DERIVED}/models/corpus.json", forgot)
    outcomes, out = run_gates(repo, *GATES["IM-006"])
    Run(outcomes, out).must_fail(GATES["IM-006"][0], IMPUTED)


def test_im_003_an_english_imputed_sentence_that_drifted_from_the_engines_text_is_found(repo: Path) -> None:
    edit(repo, VERDICTS, "and is not a method of this package, a difference", "and is not a method of this library, a difference")
    outcomes, out = run_gates(repo, *GATES["IM-003"])
    Run(outcomes, out).must_fail(GATES["IM-003"][0], "not a method of this")


def test_im_007_a_measured_size_that_reaches_the_imputed_arm_is_found(repo: Path) -> None:
    _source_plant(repo, "IM-007", MODELS, "dataclasses.replace(blasts[i], x50_m=None)", "blasts[i]", "a measured size reached the arm")


def test_im_008_an_existing_anchor_that_carries_an_imputed_level_is_found(repo: Path) -> None:
    def planted_level(m: dict) -> None:
        m["arms"]["shrunk-anchor-transfer"]["imputed_half_ln_d"] = -1.0

    mutate(repo, f"{DERIVED}/models/Murgul.json", planted_level)
    outcomes, out = run_gates(repo, *GATES["IM-008"])
    Run(outcomes, out).must_fail(GATES["IM-008"][0], "shrunk-anchor-transfer")
