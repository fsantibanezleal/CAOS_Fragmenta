"""The engine 0.14.0 integration: the whole size curve of the next blast of a mine that measures its curves.

The structural tests read the committed artifacts and fail on a bake of engine 0.13.0 (no ``size_curve``
object, the engine stamp 0.13.000, contract 2.9.0). The product tests prove that the spreads, the usual ratios
and the test are the engine's own, that every fixture is the engine's answer, and that the two objects the
curve stands beside are those of release 0.17.000. That no other score moved is held by
``test_engine_0_11.py``.
"""

from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

import blastfrag as bf  # noqa: E402
from blastfrag.partial import USUAL  # noqa: E402
from blastfrag.sizecurve import _READ, COARSE, FINE, SHARES  # noqa: E402

DERIVED = ROOT / "data" / "derived"
CURVES = "size_curve"
SCHEMA = "fragmenta.size-curve/v1"
#: SHA-256 of what release 0.17.000 baked: the prior, the test and the site facts of ``mine_hypotheses``, and
#: the line and the test of ``share_passing``.
FROZEN = {
    "mine_hypotheses": "64315407fb01f154a5fb210fea6d56849017cff79b20e613a3efb7ec207dccc2",
    "share_passing": "3c6b208c346d4c124c5eb5a3d1dee6f9b04eb6fb9c1bd55a81bf387c8aa4f7a2",
}
COPIED = {"mine_hypotheses": ("prior", "test", "sites"), "share_passing": ("line", "test")}


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def benchmark() -> dict:
    return _load(DERIVED / "benchmark.json")


@pytest.fixture(scope="module")
def curves(benchmark) -> dict:
    return benchmark[CURVES]


def _differences(a, b, path: str = "") -> list[str]:
    """Where the engine's document ``a`` and the baked ``b`` differ: keys, texts and numbers (to 1e-12)."""
    if isinstance(a, dict):
        if not isinstance(b, dict) or set(a) != set(b):
            return [f"{path}: keys"]
        return [d for key in a for d in _differences(a[key], b[key], f"{path}/{key}")]
    if isinstance(a, (list, tuple)):
        if not isinstance(b, list) or len(a) != len(b):
            return [f"{path}: length"]
        return [
            d for i, (x, y) in enumerate(zip(a, b, strict=True)) for d in _differences(x, y, f"{path}[{i}]")
        ]
    if isinstance(a, float) and isinstance(b, (int, float)):
        return [] if abs(a - b) <= 1e-12 * max(abs(a), 1e-12) else [f"{path}: {a} is not {b}"]
    return [] if a == b else [f"{path}: {a!r} is not {b!r}"]


def test_every_artifact_carries_the_engine_stamp_0_14_000(benchmark, curves):
    stamp = ".".join(("0", "14", "000"))  # the stamp of engine 0.14.0, never a literal
    assert bf.__version__ == stamp
    assert benchmark["engine_version"] == stamp
    assert curves["engine_version"] == stamp
    assert _load(DERIVED / "manifests" / "index.json")["engine_version"] == stamp
    for path in sorted(DERIVED.glob("*/case.json")):
        assert _load(path)["provenance"]["engine"]["version"] == stamp, path.parent.name
    for path in sorted((DERIVED / "models").glob("*.json")):
        assert _load(path)["engine"]["version"] == stamp, path.name


def test_the_spreads_the_usual_ratios_and_the_test_are_the_engines(curves):
    assert curves["schema"] == SCHEMA
    shape = {"coarse": COARSE._asdict(), "fine": FINE._asdict(), "shares": SHARES, "read": _READ}
    assert _differences(shape, curves["shape"], "shape") == []
    usual = {key.replace(" ", "_"): value for key, value in USUAL.items()}
    assert _differences(usual, curves["usual"], "usual") == []
    assert _differences(bf.load_curve_test(), curves["test"], "test") == []


def _pairs(fixture: dict) -> list[tuple[float, float]]:
    """The engine's answer to a fixture's inputs, number by number, beside the baked one."""
    rows = [*fixture["measured"], fixture["plan"]]
    lengths = [{k: v for k, v in r.items() if k != "curve"} for r in rows]
    designs = [
        {"blast_id": str(i), "size_class": fixture["size_class"], **row} for i, row in enumerate(lengths)
    ]
    blasts = bf.blasts_from_partial_dimensions(designs)
    curves = [{p: x for p, x in r["curve"]} for r in fixture["measured"]]
    got = bf.predict_curve(
        blasts[-1:],
        list(zip(blasts[:-1], curves, strict=True)),
        deposit=fixture["deposit"],
        country=fixture["country"],
    )[0]
    answer = fixture["answer"]
    assert [list(b.meta.get("imputed", ())) for b in blasts] == answer["filled"], fixture["name"]
    pairs = [(got.size_m(p), size) for p, size in zip(answer["shares"], answer["size_m"], strict=True)]
    for p, ends in zip(answer["shares"], answer["interval_90_m"], strict=True):
        pairs += zip(got.interval_90_m(p), ends, strict=True)
    pairs += [(got.chance(c["share"], c["size_m"]), c["chance"]) for c in answer["chance"]]
    for side in ("coarse", "fine"):
        mine = getattr(got, side)
        pairs += [(mine.value, answer[side]["value"]), (mine.variance, answer[side]["variance"])]
        assert mine.curves == answer[side]["curves"], (fixture["name"], side)
    return pairs


def test_every_curve_fixture_is_the_engines_answer_and_every_branch_has_one(curves):
    fixtures = curves["fixtures"]
    for f in fixtures:
        for now, baked in _pairs(f):
            assert abs(now - baked) <= 1e-9 * max(abs(now), 1e-12), (f["name"], now, baked)
    assert {f["size_class"] for f in fixtures} == {"photographs", "fines-counted"}
    assert any(names for f in fixtures for names in f["answer"]["filled"]), "no fixture of a filled length"
    silent = [
        side
        for f in fixtures
        for side in ("coarse", "fine")
        if f["answer"][side]["curves"] < len(f["measured"])
    ]
    assert {"coarse", "fine"} <= set(silent), "no fixture of a curve that says nothing of one side"
    assert any(f["country"] is None for f in fixtures), "no fixture of a country the prior has not seen"
    assert any(f["deposit"] is None for f in fixtures), "no fixture of a mine of no family"
    counts = {len(f["measured"]) for f in fixtures}
    assert {0, 1, 2, 3} <= counts, "a number of measured curves has no fixture"


def test_the_two_objects_the_curve_stands_beside_did_not_move_from_release_0_17_000(benchmark):
    for name, keys in COPIED.items():
        copied = {key: benchmark[name][key] for key in keys}
        text = json.dumps(copied, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
        digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
        assert digest == FROZEN[name], f"{name} moved from the release before this engine"


def test_the_benchmark_contract_is_2_10_0_with_size_curve_typed_optional_and_in_the_generated_types():
    schema = _load(ROOT / "docs" / "contracts" / "schemas" / "benchmark.schema.json")
    assert CURVES in schema["properties"] and CURVES not in schema["required"]
    assert "benchmark 2.10.0" in schema["description"]
    block = schema["$defs"]["curveReport"]
    assert block["additionalProperties"] is False
    assert set(block["required"]) == {"schema", "engine_version", "shape", "usual", "test", "fixtures"}
    assert block["properties"]["schema"]["const"] == SCHEMA
    for name, definition in schema["$defs"].items():
        if name.startswith("curve"):
            for key, field in definition.get("properties", {}).items():
                assert "description" in field or "const" in field or "$ref" in field, (name, key)
    catalog = (ROOT / "docs" / "contracts" / "catalog.md").read_text(encoding="utf-8")
    assert re.search(r"^\| benchmark \| 2\.10\.0 \| data-pipeline", catalog, re.M)
    assert re.search(r"^\| benchmark \| 2\.10\.0 \| 2026-12-25 \|", catalog, re.M)
    types = (ROOT / "frontend" / "src" / "lib" / "contract.gen.ts").read_text(encoding="utf-8")
    assert "size_curve?:" in types and "curveReport:" in types
    alias = (ROOT / "frontend" / "src" / "lib" / "contract.types.ts").read_text(encoding="utf-8")
    assert "export type CurveReport" in alias
