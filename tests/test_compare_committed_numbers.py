"""``scripts/compare_committed_numbers.py``: every difference between two committed trees falls in exactly one
class, and only a path that was declared, a stamp or a new path is allowed. The script is how a release shows
that the numbers of the previous release did not move; these tests plant each kind of difference in two small
documents."""

from __future__ import annotations

import importlib.util
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "compare_committed_numbers", ROOT / "scripts" / "compare_committed_numbers.py"
)
compare = importlib.util.module_from_spec(spec)
sys.modules["compare_committed_numbers"] = compare
spec.loader.exec_module(compare)  # type: ignore[union-attr]

OLD = {
    "b.json": {
        "engine_version": "engine-stamp-old",
        "digest": "aa",
        "arms": {"kuznetsov": {"r2": 0.25, "n": 91}},
        "tail": [1, 2, 3],
    }
}


def _classes(new: dict, allowed: tuple[str, ...] = ()) -> dict[str, list[str]]:
    result = compare.classify(OLD, new, allowed)
    return {kind: [row[0] for row in rows] for kind, rows in result.items()}


def _new(**changes) -> dict:
    doc = {
        "engine_version": "engine-stamp-old",
        "digest": "aa",
        "arms": {"kuznetsov": {"r2": 0.25, "n": 91}},
        "tail": [1, 2, 3],
    }
    for key, value in changes.items():
        doc[key] = value
    return {"b.json": doc}


def test_an_unchanged_document_has_no_difference():
    assert all(not paths for paths in _classes(_new()).values())


def test_a_new_arm_and_a_new_field_are_added_paths():
    new = _new()
    new["b.json"]["arms"]["gaussian-process"] = {"r2": 0.1}
    new["b.json"]["extensions"] = {"k_shot": [0]}
    added = _classes(new)["added"]
    assert "b.json:arms.gaussian-process.r2" in added and "b.json:extensions.k_shot[0]" in added


def test_a_version_stamp_and_a_digest_are_stamps_not_moves():
    new = _new(engine_version="engine-stamp", digest="bb")
    classes = _classes(new)
    assert sorted(classes["stamp"]) == ["b.json:digest", "b.json:engine_version"]
    assert not classes["moved"]


def test_a_number_of_an_old_arm_that_changed_is_a_move():
    new = _new()
    new["b.json"]["arms"]["kuznetsov"]["r2"] = 0.2500001
    assert _classes(new)["moved"] == ["b.json:arms.kuznetsov.r2"]


def test_a_declared_pattern_turns_a_move_into_an_expected_difference():
    new = _new()
    new["b.json"]["arms"]["kuznetsov"]["n"] = 90
    assert _classes(new, ("b.json:arms.kuznetsov.n",))["expected"] == ["b.json:arms.kuznetsov.n"]
    assert not _classes(new, ("b.json:arms.kuznetsov.n",))["moved"]


def test_a_shorter_list_and_a_dropped_arm_and_a_dropped_file_are_removals():
    new = _new(tail=[1, 2])
    del new["b.json"]["arms"]["kuznetsov"]
    assert {"b.json:tail[2]", "b.json:arms.kuznetsov.r2"} <= set(_classes(new)["removed"])
    assert _classes({})["removed"] == ["b.json"]


def test_a_bool_is_not_equal_to_a_number_and_a_nan_equals_a_nan():
    assert not compare.same(True, 1) and not compare.same(False, 0)
    assert compare.same(float("nan"), float("nan")) and compare.same(1, 1.0)


def test_the_script_exits_one_on_a_move_and_zero_on_an_added_path(tmp_path):
    repo = tmp_path / "repo"
    derived = repo / "data" / "derived"
    derived.mkdir(parents=True)
    git = ["git", "-c", "user.email=t@example.invalid", "-c", "user.name=t", "-c", "core.autocrlf=false"]
    subprocess.run(["git", "init", "-q"], cwd=repo, check=True)
    (derived / "b.json").write_text('{"arms": {"kuznetsov": {"r2": 0.25}}}', encoding="utf-8")
    subprocess.run(["git", "add", "-A"], cwd=repo, check=True)
    subprocess.run([*git, "commit", "-q", "-m", "old"], cwd=repo, check=True)
    (derived / "b.json").write_text(
        '{"arms": {"kuznetsov": {"r2": 0.25}, "svr": {"r2": 0.1}}}', encoding="utf-8"
    )
    subprocess.run(["git", "add", "-A"], cwd=repo, check=True)
    subprocess.run([*git, "commit", "-q", "-m", "added"], cwd=repo, check=True)
    (derived / "b.json").write_text(
        '{"arms": {"kuznetsov": {"r2": 0.26}, "svr": {"r2": 0.1}}}', encoding="utf-8"
    )
    subprocess.run(["git", "add", "-A"], cwd=repo, check=True)
    subprocess.run([*git, "commit", "-q", "-m", "moved"], cwd=repo, check=True)
    script = str(ROOT / "scripts" / "compare_committed_numbers.py")
    added = subprocess.run(
        [sys.executable, script, "HEAD~2", "HEAD~1", "--repo", str(repo)], capture_output=True, text=True
    )
    moved = subprocess.run(
        [sys.executable, script, "HEAD~2", "HEAD", "--repo", str(repo)], capture_output=True, text=True
    )
    assert added.returncode == 0, added.stdout + added.stderr
    assert moved.returncode == 1 and "arms.kuznetsov.r2" in moved.stdout, moved.stdout + moved.stderr


def test_a_null_that_became_a_list_is_an_addition_not_a_removal():
    result = compare.classify(
        {"b.json": {"interval_90_m": None}}, {"b.json": {"interval_90_m": [1.0, 2.0]}}, ()
    )
    assert not result["removed"] and not result["moved"]
    assert [row[0] for row in result["added"]][0] == "b.json:interval_90_m"
