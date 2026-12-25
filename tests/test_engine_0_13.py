"""The engine 0.13.0 integration: the next blast of a mine that measures only the percent under one size.

The structural tests read the committed artifacts and fail on a bake of engine 0.12.0 (no ``share_passing``
object, contract 2.8.0). The product tests prove that the line and the test are the
engine's own, that every fixture is the engine's answer, and that the mine hypotheses the object stands on are
those of release 0.16.000. That no other score moved is held by ``test_engine_0_11.py``.
"""

from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

import blastfrag as bf  # noqa: E402
from blastfrag.passing import CURVE_SPREAD, CURVE_SPREAD_SD, READABLE_SHARES  # noqa: E402

DERIVED = ROOT / "data" / "derived"
SHARES = "share_passing"
SCHEMA = "fragmenta.share-passing/v1"
#: SHA-256 of the prior, the test and the site facts of ``mine_hypotheses`` as release 0.16.000 baked them.
FROZEN_MINES = "64315407fb01f154a5fb210fea6d56849017cff79b20e613a3efb7ec207dccc2"


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def benchmark() -> dict:
    return _load(DERIVED / "benchmark.json")


@pytest.fixture(scope="module")
def shares(benchmark) -> dict:
    return benchmark[SHARES]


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


def test_every_artifact_carries_the_stamp_of_the_pinned_engine(benchmark, shares):
    # The release of this feature was on engine 0.13.0; the pin has since moved on (0.14.0).
    stamp = bf.__version__
    assert benchmark["engine_version"] == stamp
    assert shares["engine_version"] == stamp
    assert _load(DERIVED / "manifests" / "index.json")["engine_version"] == stamp
    for path in sorted(DERIVED.glob("*/case.json")):
        assert _load(path)["provenance"]["engine"]["version"] == stamp, path.parent.name
    for path in sorted((DERIVED / "models").glob("*.json")):
        assert _load(path)["engine"]["version"] == stamp, path.name


def test_the_line_and_the_test_are_the_engines(shares):
    assert shares["schema"] == SCHEMA
    line = {
        "spread": CURVE_SPREAD,
        "spread_sd_between_mines": CURVE_SPREAD_SD[0],
        "spread_sd_within_a_mine": CURVE_SPREAD_SD[1],
        "readable": READABLE_SHARES,
    }
    assert _differences(line, shares["line"], "line") == []
    assert _differences(bf.load_passing_test(), shares["test"], "test") == []


def _blast(name: str, row: dict, size_class: str) -> bf.Blast:
    inputs = {key: value for key, value in row.items() if key != "passing"}
    return bf.blast_from_dimensions(name, size_class=size_class, **inputs)


def test_every_share_fixture_is_the_engines_answer_and_every_branch_has_one(shares):
    for f in shares["fixtures"]:
        measured = [
            (_blast(str(i), row, f["size_class"]), row["passing"]) for i, row in enumerate(f["measured"])
        ]
        got = bf.predict_passing(
            [_blast("plan", f["plan"], f["size_class"])],
            measured,
            size_m=f["size_m"],
            deposit=f["deposit"],
            country=f["country"],
        )[0]
        answer = f["answer"]
        pairs = [
            (got.passing, answer["passing"]),
            (got.x50_m, answer["x50_m"]),
            *zip(got.interval_90, answer["interval_90"], strict=True),
            *(
                (got.chance_of_at_least(share), chance)
                for share, chance in zip(answer["at_least"], answer["chance"], strict=True)
            ),
        ]
        for now, baked in pairs:
            assert abs(now - baked) <= 1e-9 * max(abs(now), 1e-12), (f["name"], now, baked)
    fixtures = shares["fixtures"]
    assert {0, 1, 3} <= {len(f["measured"]) for f in fixtures}
    assert {f["size_class"] for f in fixtures} == {"photographs", "fines-counted"}
    measured = [row["passing"] for f in fixtures for row in f["measured"]]
    assert max(measured) == 1.0, "no fixture of a pile without blocks"
    assert min(measured) < 0.5, "no fixture of a share under a half"
    assert any(f["country"] is None for f in fixtures), "no fixture of a country the prior has not seen"
    assert any(f["deposit"] is None for f in fixtures), "no fixture of a mine of no family"


def test_the_mine_hypotheses_did_not_move_from_release_0_16_000(benchmark):
    mines = benchmark["mine_hypotheses"]
    copied = {key: mines[key] for key in ("prior", "test", "sites")}
    text = json.dumps(copied, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
    assert digest == FROZEN_MINES, "mine_hypotheses moved from the release before this engine"


def test_the_benchmark_contract_is_2_9_0_with_share_passing_typed_optional_and_in_the_generated_types():
    schema = _load(ROOT / "docs" / "contracts" / "schemas" / "benchmark.schema.json")
    assert SHARES in schema["properties"] and SHARES not in schema["required"]
    # 2.9.0 added the object; the contract has since moved on (2.10.0, engine 0.14.0), so the gate holds the
    # version that added it, not the current one.
    assert "share_passing (2.9.0)" in schema["description"]
    block = schema["$defs"]["shareReport"]
    assert block["additionalProperties"] is False
    assert set(block["required"]) == {"schema", "engine_version", "line", "test", "fixtures"}
    assert block["properties"]["schema"]["const"] == SCHEMA
    for name, definition in schema["$defs"].items():
        if name.startswith("share"):
            for key, field in definition.get("properties", {}).items():
                assert "description" in field or "const" in field or "$ref" in field, (name, key)
    catalog = (ROOT / "docs" / "contracts" / "catalog.md").read_text(encoding="utf-8")
    assert re.search(r"^\| benchmark \| 2\.9\.0 \| 2026-12-25 \|", catalog, re.M)
    types = (ROOT / "frontend" / "src" / "lib" / "contract.gen.ts").read_text(encoding="utf-8")
    assert "share_passing?:" in types and "shareReport:" in types
    alias = (ROOT / "frontend" / "src" / "lib" / "contract.types.ts").read_text(encoding="utf-8")
    assert "export type ShareReport" in alias
