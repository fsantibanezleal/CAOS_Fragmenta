"""The engine 0.12.0 integration: what the App computes the next blast of a mine with, and its declared test.

The structural tests read the committed artifacts and fail on a bake of engine 0.11.0 (no ``mine_hypotheses``
object, contract 2.7.0). The product tests prove that the prior and the test are
the engine's own documents, that every fixture is the engine's answer, and that every site with a case has
facts the prior knows. That no other score moved is held by ``test_engine_0_11.py``, whose frozen table is
that of releases 0.14.000 and 0.15.000.
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

import blastfrag as bf  # noqa: E402

DERIVED = ROOT / "data" / "derived"
MINES = "mine_hypotheses"
SCHEMA = "fragmenta.mine-hypotheses/v1"


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def benchmark() -> dict:
    return _load(DERIVED / "benchmark.json")


@pytest.fixture(scope="module")
def mines(benchmark) -> dict:
    return benchmark[MINES]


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


def test_every_artifact_carries_the_stamp_of_the_pinned_engine(benchmark, mines):
    # The release of this feature was on engine 0.12.0; the pin has since moved on (0.14.0).
    stamp = bf.__version__
    assert benchmark["engine_version"] == stamp
    assert mines["engine_version"] == stamp
    assert _load(DERIVED / "manifests" / "index.json")["engine_version"] == stamp
    for path in sorted(DERIVED.glob("*/case.json")):
        assert _load(path)["provenance"]["engine"]["version"] == stamp, path.parent.name
    for path in sorted((DERIVED / "models").glob("*.json")):
        assert _load(path)["engine"]["version"] == stamp, path.name


def test_the_prior_and_the_test_are_the_engines_documents(mines):
    assert mines["schema"] == SCHEMA
    assert _differences(bf.load_mine_prior().to_dict(), mines["prior"], "prior") == []
    assert _differences(bf.load_mine_hypotheses_test(), mines["test"], "test") == []


def _blast(name: str, row: dict, size_class: str) -> bf.Blast:
    return bf.blast_from_dimensions(name, size_class=size_class, **row)


def test_every_fixture_is_the_engines_answer_and_every_branch_has_one(mines):
    model = bf.MineHypotheses()
    for f in mines["fixtures"]:
        facts = {"deposit": f["deposit"], "country": f["country"]}
        measured = [_blast(str(i), row, f["size_class"]) for i, row in enumerate(f["measured"])]
        got = model.predict([_blast("plan", f["plan"], f["size_class"])], measured, **facts)[0]
        answer = f["answer"]
        pairs = [
            (got.x50_m, answer["x50_m"]),
            *zip(got.interval_90_m, answer["interval_90_m"], strict=True),
            *(
                (got.distribution.cdf(math.log(size)), value)
                for size, value in zip(answer["cdf_at_m"], answer["cdf"], strict=True)
            ),
        ]
        for now, baked in pairs:
            assert abs(now - baked) <= 1e-9 * max(abs(now), 1e-12), (f["name"], now, baked)
        beliefs = model.beliefs(measured, **facts)
        assert set(beliefs) == set(answer["beliefs"]), f["name"]
        for table, weights in beliefs.items():
            assert list(weights) == pytest.approx(answer["beliefs"][table], abs=1e-9), (f["name"], table)
    counts = {len(f["measured"]) for f in mines["fixtures"]}
    assert {0, 1, 3, 8} <= counts, counts
    assert {f["size_class"] for f in mines["fixtures"]} == {"photographs", "fines-counted"}
    assert any(f["country"] is None for f in mines["fixtures"]), (
        "no fixture of a country the prior has not seen"
    )
    assert any(f["deposit"] is None for f in mines["fixtures"]), "no fixture of a mine of no family"


def test_every_real_site_has_its_facts_and_the_prior_knows_them(mines):
    cases = [_load(path) for path in sorted(DERIVED.glob("real-*/case.json"))]
    sites = {blast["site"] for case in cases for blast in case["blasts"]}
    assert sites and sites <= set(mines["sites"]), sorted(sites - set(mines["sites"]))
    known = {
        kind: {name for k, name in mines["prior"]["groups"] if k == kind} for kind in ("deposit", "country")
    }
    for site, facts in mines["sites"].items():
        for kind, name in facts.items():
            assert name is None or name in known[kind], (site, kind, name)


def test_the_benchmark_contract_is_2_8_0_with_mine_hypotheses_typed_optional_and_in_the_generated_types():
    schema = _load(ROOT / "docs" / "contracts" / "schemas" / "benchmark.schema.json")
    assert MINES in schema["properties"] and MINES not in schema["required"]
    # 2.8.0 added the object; the contract has since moved on (2.10.0, engine 0.14.0), so the gate holds the
    # version that added it, not the current one.
    assert "mine_hypotheses (2.8.0)" in schema["description"]
    block = schema["$defs"]["mineReport"]
    assert block["additionalProperties"] is False
    assert set(block["required"]) == {"schema", "engine_version", "prior", "test", "sites", "fixtures"}
    assert block["properties"]["schema"]["const"] == SCHEMA
    for name, definition in schema["$defs"].items():
        if name.startswith("mine"):
            for key, field in definition.get("properties", {}).items():
                assert "description" in field or "const" in field or "$ref" in field, (name, key)
    catalog = (ROOT / "docs" / "contracts" / "catalog.md").read_text(encoding="utf-8")
    assert re.search(r"^\| benchmark \| 2\.8\.0 \| 2026-12-24 \|", catalog, re.M)
    types = (ROOT / "frontend" / "src" / "lib" / "contract.gen.ts").read_text(encoding="utf-8")
    assert "mine_hypotheses?:" in types and "mineReport:" in types
    alias = (ROOT / "frontend" / "src" / "lib" / "contract.types.ts").read_text(encoding="utf-8")
    assert "export type MineHypothesesReport" in alias
