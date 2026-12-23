"""Plants for the feature engine-0-5 (the product on blastfrag 0.5.0), one planted defect per requirement
(ADR-0075, template guard check 4).

Each test plants the defect its requirement forbids in a throwaway copy of the committed documents or of the
pipeline's source, runs the requirement's OWN gate on the copy (a pytest subprocess whose ROOT is the copy) and
asserts that the gate fails AND that its failure text names what was planted. The clean copy passes every one of
these gates (``test_every_engine_0_5_gate_passes_on_the_clean_copy``), so a failure is the plant's. The artifact
plants share one copy, each in a key that only its own gate reads; the source plants each get a copy of their own.
A plant never bakes and never writes into the real tree.
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest
from planting import edit as _plain_edit
from test_adv_pipeline import (
    BENCHMARK,
    DERIVED,
    Run,
    case_path,
    first_answered,
    mutate,
    planted_copy,
    run_gates,
)

pytest.importorskip("blastfrag")

ENGINE = "tests/test_engine_0_5.py::"
UNITS = "tests/test_units_gate.py::"
VERDICTS = "data-pipeline/pipeline/verdict_texts.py"
UNITS_GATE = "data-pipeline/pipeline/core/units_gate.py"

GATES: dict[str, tuple[str, ...]] = {
    "EF-001": (ENGINE + "test_the_engine_is_pinned_to_0_10_0_in_the_precompute_and_notebook_requirements",),
    "EF-002": (ENGINE + "test_the_four_arms_are_in_every_protocol_of_the_benchmark",),
    "EF-003": (ENGINE + "test_the_arms_that_return_an_interval_carry_it_and_its_distribution_scores",),
    "EF-004": (ENGINE + "test_every_case_predicts_with_the_four_arms_and_the_interval_arms_carry_theirs",),
    "EF-005": (ENGINE + "test_the_models_files_carry_the_arms_the_browser_re_scores",),
    "EF-006": (ENGINE + "test_each_proposed_method_is_judged_by_its_own_criterion_with_the_pinned_digest",),
    "EF-007": (ENGINE + "test_every_sentence_of_a_proposed_verdict_is_in_both_languages",),
    "EF-008": (ENGINE + "test_the_extensions_carry_the_curve_the_sweep_the_check_and_the_twin_run",),
    "EF-009": (ENGINE + "test_every_site_has_its_pooled_rock_factor_with_an_interval_around_the_median",),
    "EF-010": (ENGINE + "test_miami_abstains_in_the_two_proposed_arms_with_the_reason_in_both_languages",),
    "EF-011": (
        ENGINE
        + "test_the_pooled_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers",
    ),
    "EF-012": (ENGINE + "test_an_engine_reason_or_reading_the_catalogue_does_not_know_stops_the_bake",),
    "EF-013": (ENGINE + "test_a_verdict_the_engine_could_not_evaluate_is_named_never_silent",),
    "EF-014": (UNITS + "test_every_committed_case_artifact_is_in_the_observable",),
    "EF-015": (UNITS + "test_the_bake_refuses_to_write_a_document_with_a_violation",),
    "EF-016": (UNITS + "test_an_interval_bound_in_millimetres_is_found",),
    "EF-017": (ENGINE + "test_the_k_shot_curve_lists_the_sites_it_skipped_because_they_have_too_few_blasts",),
}

ARTIFACT = (
    "EF-001",
    "EF-002",
    "EF-003",
    "EF-004",
    "EF-005",
    "EF-006",
    "EF-007",
    "EF-008",
    "EF-009",
    "EF-010",
    "EF-014",
    "EF-017",
)


def edit(repo: Path, rel: str, old: str, new: str, *, count: int = 1) -> None:
    """The planting edit, for a source file whose lines end in CRLF in a Windows checkout."""
    if b"\r\n" in (repo / rel).read_bytes():
        old, new = old.replace("\n", "\r\n"), new.replace("\n", "\r\n")
    _plain_edit(repo, rel, old, new, count=count)


def _pin(repo: Path) -> None:
    edit(repo, "requirements-precompute.txt", "blastfrag==0.10.0", "blastfrag==0.4.0")


def _benchmark(repo: Path) -> None:
    def plant(b: dict) -> None:
        del b["protocols"]["dedup-random"]["arms"]["gaussian-process"]  # EF-002
        row = b["protocols"]["leave-one-site-out"]["arms"]["quantile-boosting"]  # EF-003
        row["intervals_90_m"].pop(next(iter(row["intervals_90_m"])))
        proposed = b["verdict"]["proposed_methods"]
        proposed["pooled-rock-factor"]["criterion_digest"] = "0" * 64  # EF-006
        proposed["site-centred-residual"]["statement"]["es"] = ""  # EF-007
        shot = b["extensions"]["pooled_rock_factor"]["k_shot"]  # EF-017, a site listed as skipped that was scored
        shot["by_k"][-1]["skipped_sites"].append("Murgul")
        del shot["median_site_mae_log"]  # EF-008, the curve lost its summary
        pooled = b["site_meta"]["Murgul"]["rock_factor_pooled"]  # EF-009
        pooled["median"] = pooled["low_90"] / 2.0
        b["engine_version"] = "engine-stamp-old"  # EF-001, the stamp

    mutate(repo, BENCHMARK, plant)


def _case(repo: Path) -> None:
    def interval(a: dict) -> None:  # EF-004: the interval no longer holds its point
        cells = a["predictions"]["site-centred-residual"]
        cell = cells[first_answered(cells)]
        low, high = cell["interval_90_m"]
        cell["interval_90_m"] = [high, high * 1.1]

    mutate(repo, case_path("real-murgul"), interval)

    def silent(a: dict) -> None:  # EF-010: a refusal that lost its Spanish
        for cell in a["predictions"]["pooled-rock-factor"].values():
            cell["reason"]["es"] = ""

    mutate(repo, case_path("real-miami"), silent)

    def millimetres(a: dict) -> None:  # EF-014: a size in millimetres
        cells = a["predictions"]["kuznetsov"]
        cells[first_answered(cells)]["x50_m"] *= 1000.0

    mutate(repo, case_path("real-akdaglar"), millimetres)


def _models(repo: Path) -> None:
    def plant(m: dict) -> None:  # EF-005
        del m["arms"]["quantile-boosting"]

    mutate(repo, f"{DERIVED}/models/Murgul.json", plant)


@pytest.fixture(scope="module")
def planted(base_copy: Path, tmp_path_factory: pytest.TempPathFactory) -> Run:
    repo = planted_copy(base_copy, tmp_path_factory, "engine-0-5")
    for plant in (_pin, _benchmark, _case, _models):
        plant(repo)
    return Run(*run_gates(repo, *[g for rid in ARTIFACT for g in GATES[rid]]))


def test_every_engine_0_5_gate_passes_on_the_clean_copy(repo: Path) -> None:
    gates = tuple(g for names in GATES.values() for g in names)
    outcomes, out = run_gates(repo, *gates)
    failing = {g: o for g, o in outcomes.items() if g in gates and o != "PASSED"}
    assert not failing, f"{failing}\n{out[-2500:]}"


def test_e5_001_an_engine_pin_that_moved_back_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-001"][0], "requirements-precompute.txt")


def test_e5_002_a_protocol_without_one_of_the_four_arms_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-002"][0], "gaussian-process")


def test_e5_003_an_interval_arm_with_a_blast_missing_its_interval_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-003"][0], "quantile-boosting")


def test_e5_004_an_interval_that_does_not_hold_its_point_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-004"][0], "site-centred-residual")


def test_e5_005_a_models_file_without_one_of_the_four_arms_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-005"][0], "Murgul")


def test_e5_006_a_proposed_verdict_with_another_criterion_digest_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-006"][0], "criterion_digest")


def test_e5_007_a_proposed_verdict_sentence_without_its_spanish_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-007"][0], "statement")


def test_e5_008_an_extension_block_that_lost_the_k_shot_curve_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-008"][0], "median_site_mae_log")


def test_e5_009_a_site_factor_whose_median_left_its_interval_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-009"][0], "Murgul")


def test_e5_010_an_abstention_that_lost_its_spanish_reason_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-010"][0], "pooled-rock-factor")


def test_e5_014_a_millimetre_prediction_in_a_shipped_case_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-014"][0], "real-akdaglar")


def test_e5_017_a_skipped_site_the_k_shot_curve_no_longer_lists_is_found(planted: Run) -> None:
    planted.must_fail(GATES["EF-017"][0], "skipped_sites")


def _source_plant(repo: Path, rid: str, rel: str, old: str, new: str, *says: str) -> None:
    edit(repo, rel, old, new)
    outcomes, out = run_gates(repo, *GATES[rid])
    Run(outcomes, out).must_fail(GATES[rid][0], *says)


def test_e5_011_an_english_sentence_that_drifted_from_the_engines_text_is_found(repo: Path) -> None:
    _source_plant(
        repo,
        "EF-011",
        VERDICTS,
        "by its declared criterion. At zero",
        "by its declared test. At zero",
        "declared test",
    )


def test_e5_012_a_reading_the_catalogue_does_not_know_that_no_longer_stops_the_bake_is_found(
    repo: Path,
) -> None:
    _source_plant(repo, "EF-012", VERDICTS, "    if text not in _READINGS:", "    if False:", "a new reading")


def test_e5_013_a_not_evaluated_verdict_without_its_spanish_reason_is_found(repo: Path) -> None:
    _source_plant(
        repo,
        "EF-013",
        VERDICTS,
        '"the extensions were not run": "no se calcularon las extensiones"',
        '"the extensions were not run": ""',
        "reason",
    )


def test_e5_015_a_units_gate_that_no_longer_stops_the_bake_is_found(repo: Path) -> None:
    _source_plant(
        repo,
        "EF-015",
        UNITS_GATE,
        "    if problems:\n        shown",
        "    if False:\n        shown",
        "DID NOT RAISE",
    )


def test_e5_016_an_interval_check_that_stopped_looking_is_found(repo: Path) -> None:
    edit(repo, UNITS_GATE, "    if interval is None:\n        return []", "    if True:\n        return []")
    outcomes, out = run_gates(repo, *GATES["EF-016"])
    Run(outcomes, out).must_fail(GATES["EF-016"][0], "problems")


def test_e5_018_a_moved_number_of_the_previous_release_is_found_by_the_comparison(tmp_path: Path) -> None:
    """The comparison of two committed trees exits 1 when a number of an arm of the previous release moved."""
    root = Path(__file__).resolve().parents[2]
    repo = tmp_path / "repo"
    derived = repo / "data" / "derived"
    derived.mkdir(parents=True)
    shutil.copy2(root / DERIVED / "benchmark.json", derived / "benchmark.json")
    git = [
        "git",
        "-c",
        "user.email=plant@example.invalid",
        "-c",
        "user.name=plant",
        "-c",
        "core.autocrlf=false",
    ]
    subprocess.run(["git", "init", "-q"], cwd=repo, check=True)
    subprocess.run(["git", "add", "-A"], cwd=repo, check=True, capture_output=True)
    subprocess.run([*git, "commit", "-q", "-m", "old"], cwd=repo, check=True, capture_output=True)
    document = json.loads((derived / "benchmark.json").read_text(encoding="utf-8"))
    score = document["protocols"]["leave-one-site-out"]["arms"]["random-forest"]
    score["rmse_m"] = score["rmse_m"] + 0.001
    (derived / "benchmark.json").write_text(json.dumps(document), encoding="utf-8")
    subprocess.run(["git", "add", "-A"], cwd=repo, check=True, capture_output=True)
    subprocess.run([*git, "commit", "-q", "-m", "moved"], cwd=repo, check=True, capture_output=True)
    done = subprocess.run(
        [
            sys.executable,
            str(root / "scripts" / "compare_committed_numbers.py"),
            "HEAD~1",
            "HEAD",
            "--repo",
            str(repo),
        ],
        capture_output=True,
        encoding="utf-8",
        errors="replace",
    )
    assert done.returncode == 1 and "random-forest.rmse_m" in done.stdout, done.stdout + done.stderr
