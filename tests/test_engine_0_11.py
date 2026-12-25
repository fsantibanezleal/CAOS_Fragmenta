"""The engine 0.11.0 integration: the report of every benchmark arm on the five fines-counted external sites.

The structural tests read the committed artifacts and fail on a bake of engine 0.10.0 (no ``external_methods``
object, the engine stamp 0.10.000, contract 2.6.0); they are the red run of the unit. The product tests prove
that the document is the engine's own, number by number (the learned arms are refitted here, so to 1e-9), that
every reason is bilingual, and that no score of release 0.14.000 moved (the frozen table below is that
release's).
"""

from __future__ import annotations

import json
import math
import re
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "data-pipeline"))

import blastfrag as bf  # noqa: E402
from pipeline import reasons  # noqa: E402

DERIVED = ROOT / "data" / "derived"
FROZEN_POINTS = ROOT / "tests" / "fixtures" / "points-engine-0.7.0.json"
EXTERNAL = "external_methods"
SCHEMA = "blastfrag.external/v1"
SITES = ["Barap", "Vandle", "Langasen", "ElAljibe2018", "ElAljibe2022"]
NUMBER = re.compile(r"(?<![\w.])\d+(?:\.\d+)?(?![\w])")
ENGLISH_WORDS = re.compile(
    r"\b(the|blast|publishes|hole|diameter|rock|available|arm|assigns|rather|than|fragment|size|model|"
    r"returned|which|outside|range|leaving|domain|not|prediction|is|its|source|prints|licence|rows|shipped)\b",
    re.IGNORECASE,
)

#: Release 0.14.000: (r2_identity,) under the random protocols, (r2_identity, rmse_m) held out by site.
FROZEN_SCORES: dict[str, dict[str, tuple]] = {
    "dedup-random": {
        "gaussian-process": (0.6908508604971624,),
        "group-discriminant": (None,),
        "kuznetsov": (0.31018523368027534,),
        "kuznetsov-capped": (0.3602248795297437,),
        "kuznetsov-transfer": (0.3306672911080603,),
        "null": (-0.04910670339418799,),
        "oracle": (1.0,),
        "pooled-rock-factor": (0.6518971806016688,),
        "published-neural-net": (0.18271611023963247,),
        "published-regression": (0.8373251165911,),
        "quantile-boosting": (0.7289764184673359,),
        "random-forest": (0.7525431686209244,),
        "refitted-regression": (0.7145569894913573,),
        "scale-free-anchor": (0.3535550859737779,),
        "shrunk-anchor": (0.5303184305286949,),
        "shrunk-anchor-imputed": (0.5260077746234806,),
        "shrunk-anchor-transfer": (0.46231620420314007,),
        "site-centred-residual": (0.6732351015646846,),
        "stacking": (0.6994922538432056,),
        "svr-poly": (0.39594440286616456,),
        "svr-rbf": (0.6507919153002838,),
        "xgboost": (0.7024450553890427,),
    },
    "leave-one-site-out": {
        "gaussian-process": (-0.025648854068802684, 0.18980301084458223),
        "group-discriminant": (None, None),
        "kuznetsov": (0.31122736550787145, 0.15282274166623336),
        "kuznetsov-capped": (0.3522832747779876, 0.14819808798370987),
        "kuznetsov-transfer": (0.2981897485344972, 0.15426233423757255),
        "null": (-0.21625443386057186, 0.20668833465435987),
        "oracle": (1.0, 0.0),
        "pooled-rock-factor": (0.17667813873161264, 0.16708400177660565),
        "published-neural-net": (-0.6255607003621662, 0.2389490693537159),
        "published-regression": (0.801830217968021, 0.08343004227353847),
        "quantile-boosting": (0.049323008511445554, 0.18273436961342768),
        "random-forest": (-0.23147984052740944, 0.20797800174330897),
        "refitted-regression": (-4.074591549034062, 0.43057645820735185),
        "scale-free-anchor": (0.23645477676093718, 0.1637650152781081),
        "shrunk-anchor": (0.480880239992159, 0.1326733896410714),
        "shrunk-anchor-imputed": (0.4196433890503525, 0.14277468667387366),
        "shrunk-anchor-transfer": (0.36096744386347124, 0.14720126320893315),
        "site-centred-residual": (0.2004672777405191, 0.16465243817393313),
        "stacking": (-0.03454220079774961, 0.19062412064867734),
        "svr-poly": (-4.54571300559865, 0.43175202935007806),
        "svr-rbf": (-0.386787542598203, 0.22097854875745948),
        "xgboost": (-0.0341857956443965, 0.1905912823211162),
    },
    "random-8020": {
        "gaussian-process": (0.6264817168113964,),
        "group-discriminant": (None,),
        "kuznetsov": (0.30258089799602594,),
        "kuznetsov-capped": (0.3993244545663923,),
        "kuznetsov-transfer": (0.3121915110307724,),
        "null": (-0.03620700039671254,),
        "oracle": (1.0,),
        "pooled-rock-factor": (0.6224518575206426,),
        "published-neural-net": (0.3622547992459485,),
        "published-regression": (0.8051138261041517,),
        "quantile-boosting": (0.7284539081294051,),
        "random-forest": (0.7493619915101679,),
        "refitted-regression": (0.6856155827270034,),
        "scale-free-anchor": (0.32118762942654117,),
        "shrunk-anchor": (0.5444916606803696,),
        "shrunk-anchor-imputed": (0.4988530466006379,),
        "shrunk-anchor-transfer": (0.45930605513388395,),
        "site-centred-residual": (0.6475779910789962,),
        "stacking": (0.7033326867589952,),
        "svr-poly": (0.39471368974894394,),
        "svr-rbf": (0.6654028965547055,),
        "xgboost": (0.7040180302713414,),
    },
}


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def benchmark() -> dict:
    return _load(DERIVED / "benchmark.json")


@pytest.fixture(scope="module")
def report() -> dict:
    return bf.external_report()


def _is_text(value) -> bool:
    return (
        isinstance(value, dict)
        and set(value) == {"en", "es"}
        and all(isinstance(v, str) and v for v in value.values())
    )


def _walk(a, b, path, found):
    """The engine's document ``a`` against the baked one ``b``: every key, string and number (floats to 1e-9
    relative); a ``reason`` is the engine's text in ``en`` or both null."""
    if isinstance(a, dict):
        shown = sorted(b) if isinstance(b, dict) else b
        assert isinstance(b, dict) and set(a) == set(b), (path, sorted(a), shown)
        for key in a:
            if key == "reason":
                if a[key] is None:
                    assert b[key] is None, (path, b[key])
                else:
                    assert _is_text(b[key]) and b[key]["en"] == a[key], (path, b[key])
                found["reasons"] += 1
            else:
                _walk(a[key], b[key], f"{path}/{key}", found)
    elif isinstance(a, list):
        assert isinstance(b, list) and len(a) == len(b), (path, len(a))
        for i, (x, y) in enumerate(zip(a, b, strict=True)):
            _walk(x, y, f"{path}[{i}]", found)
    elif isinstance(a, float):
        assert isinstance(b, (int, float)) and math.isfinite(b), (path, b)
        assert abs(b - a) <= 1e-9 * max(abs(a), 1e-12), (path, a, b)
        found["numbers"] += 1
    else:
        assert a == b and type(a) is type(b), (path, a, b)


def _reasons_of(node, path=""):
    if isinstance(node, dict):
        for key, value in node.items():
            if key == "reason":
                yield f"{path}/reason", value
            else:
                yield from _reasons_of(value, f"{path}/{key}")
    elif isinstance(node, list):
        for i, item in enumerate(node):
            yield from _reasons_of(item, f"{path}[{i}]")


def _lacking(english: str, spanish: str) -> list[str]:
    """What of the English's numbers (with the decimal comma) and site names the Spanish lacks."""
    lacking = [s for s in SITES if s in english and s not in spanish]
    return lacking + [n for n in NUMBER.findall(english) if n.replace(".", ",") not in spanish]


def test_every_artifact_carries_the_stamp_of_the_pinned_engine(benchmark):
    # The release of this feature was on engine 0.11.0; the pin has since moved on (0.14.0).
    stamp = bf.__version__
    assert benchmark["engine_version"] == stamp
    assert benchmark[EXTERNAL]["engine_version"] == stamp
    assert _load(DERIVED / "manifests" / "index.json")["engine_version"] == stamp
    for path in sorted(DERIVED.glob("*/case.json")):
        assert _load(path)["provenance"]["engine"]["version"] == stamp, path.parent.name
    for path in sorted((DERIVED / "models").glob("*.json")):
        assert _load(path)["engine"]["version"] == stamp, path.name


def test_external_methods_is_the_engines_report_number_by_number(benchmark, report):
    assert benchmark[EXTERNAL]["schema"] == SCHEMA == report["schema"]
    found = {"numbers": 0, "reasons": 0}
    _walk(report, benchmark[EXTERNAL], EXTERNAL, found)
    assert found["numbers"] > 3000 and found["reasons"] > 500, found


def test_every_reason_of_external_methods_is_bilingual_and_the_spanish_keeps_every_number_and_name(benchmark):
    seen = {"text": 0, "null": 0}
    for path, value in _reasons_of(benchmark[EXTERNAL]):
        if value is None:
            seen["null"] += 1
            continue
        assert _is_text(value), f"{path}: {value!r}"
        assert value["es"] != value["en"], path
        assert not ENGLISH_WORDS.search(value["es"]), (path, value["es"])
        assert _lacking(value["en"], value["es"]) == [], (path, value)
        seen["text"] += 1
    assert seen["text"] > 100 and seen["null"] > 100, seen


def test_every_reason_the_engine_returns_maps_to_both_languages_and_an_unknown_one_stops_the_bake(report):
    texts = {value for _path, value in _reasons_of(report) if value is not None}
    kinds = {
        "rock factor": "no rock factor is available for ",
        "group": "this arm assigns a rock-stiffness group",
        "range": "which is outside the plausible fragment range",
        "diameter": " publishes no hole diameter",
    }
    for kind, marker in kinds.items():
        assert any(marker in t for t in texts), kind
    for text in texts:
        pair = reasons.from_engine(text)
        assert pair["en"] == text and _is_text(pair) and pair["es"] != text, text
        assert not ENGLISH_WORDS.search(pair["es"]), (text, pair["es"])
        assert _lacking(text, pair["es"]) == [], (text, pair["es"])
    for novel in ("no rock factor can be found for Barap", "Barap has no hole diameter"):
        with pytest.raises(reasons.UnknownReason, match=re.escape(novel)):
            reasons.from_engine(novel)


def _close(was: float, now: float) -> bool:
    return abs(now - was) <= 1e-10 * max(abs(was), 1e-12)


def test_no_score_of_any_protocol_and_no_model_point_moved_from_release_0_14_000(benchmark):
    for protocol, arms in FROZEN_SCORES.items():
        cells = benchmark["protocols"][protocol]["arms"]
        assert set(cells) == set(arms), protocol
        for arm, values in arms.items():
            for key, was in zip(("r2_identity", "rmse_m"), values, strict=False):
                now = cells[arm][key]
                assert (now is None) if was is None else _close(was, now), (protocol, arm, key, was, now)
    frozen = _load(FROZEN_POINTS)
    checked = 0
    for path in sorted((DERIVED / "models").glob("*.json")):
        payload = _load(path)
        old = frozen["scopes"][path.stem]
        for arm, values in old["expected"].items():
            now = payload["fixtures"]["expected"][arm]
            for i, was in enumerate(values):
                assert (now[i] is None) if was is None else _close(was, now[i]), (path.stem, arm, i)
                checked += 1
    assert checked > 15000


def test_the_benchmark_contract_is_2_7_0_with_external_methods_typed_optional_and_in_the_generated_types(
    benchmark,
):
    schema = _load(ROOT / "docs" / "contracts" / "schemas" / "benchmark.schema.json")
    assert EXTERNAL in schema["properties"] and EXTERNAL not in schema["required"]
    # 2.7.0 added the object; the contract has since moved on (2.10.0, engine 0.14.0), so the gate holds the
    # version that added it, not the current one.
    assert "external_methods (2.7.0)" in schema["description"]
    block = schema["$defs"]["externalReport"]
    assert block["additionalProperties"] is False
    assert set(block["required"]) == {"schema", "engine_version", "sites", "excluded", "null", "cases"}
    assert block["properties"]["schema"]["const"] == SCHEMA
    for name, definition in schema["$defs"].items():
        if name.startswith("external"):
            for key, field in definition.get("properties", {}).items():
                assert "description" in field or "const" in field or "$ref" in field, (name, key)
    catalog = (ROOT / "docs" / "contracts" / "catalog.md").read_text(encoding="utf-8")
    assert re.search(r"^\| benchmark \| 2\.7\.0 \| 2026-12-23 \|", catalog, re.M)
    types = (ROOT / "frontend" / "src" / "lib" / "contract.gen.ts").read_text(encoding="utf-8")
    assert "external_methods?:" in types and "externalReport:" in types
    alias = (ROOT / "frontend" / "src" / "lib" / "contract.types.ts").read_text(encoding="utf-8")
    assert "export type ExternalMethods" in alias


def test_the_two_cases_are_present_and_in_order(benchmark):
    cases = benchmark[EXTERNAL]["cases"]
    assert [c["diameter"] for c in cases] == ["printed", "withheld"]
    assert all(c["arms"] and c["calibration"] for c in cases)


def test_the_sites_the_excluded_site_and_the_null_equal_those_of_published_sieved(benchmark):
    mine, sieved = benchmark[EXTERNAL], benchmark["published_sieved"]
    for key in ("sites", "excluded", "null"):
        assert mine[key] == sieved[key], key
    assert [s["site"] for s in mine["sites"]] == SITES
