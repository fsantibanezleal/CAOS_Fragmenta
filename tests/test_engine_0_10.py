"""The engine 0.10.0 integration: the report of the two published models fitted on sieved blasts.

The structural tests read the committed artifacts and fail on a bake of engine 0.8.0 (no ``published_sieved``
object, the engine stamp 0.08.000, contract 2.5.1); they are the red run of the unit. The text tests call the
two arms of the installed engine for every reason they can return and require both languages, the Spanish
keeping every key and number of the English. The product tests prove that the document is the engine's own,
number by number, and that the engine changed no point prediction.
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
from blastfrag.types import Blast  # noqa: E402
from pipeline import reasons  # noqa: E402

DERIVED = ROOT / "data" / "derived"
FROZEN = ROOT / "tests" / "fixtures" / "points-engine-0.7.0.json"
SIEVED = "published_sieved"
SCHEMA = "blastfrag.sieved/v1"
PUBLISHED_ARMS = ("fan-energy-2023", "xp-frag-2017")
ARM_ORDER = [
    ("fan-energy-2023", "par-12"),
    ("fan-energy-2023", "par-13"),
    ("fan-energy-2023", "par-14"),
    ("xp-frag-2017", None),
]
KEY = re.compile(r"[A-Za-z]+(?:_[A-Za-z0-9]+)+")
NUMBER = re.compile(r"(?<![\w.])\d+(?:\.\d+)?(?![\w])")
#: Words of the English template that must not survive in the Spanish side of a reason.
ENGLISH_WORDS = re.compile(
    r"\b(the|needs|inputs|blast|carry|missing|finite|positive|never|imputes|them|outside|range|curve|strictly|"
    r"increasing|source|prints|licence|rows|shipped|does|not|is)\b",
    re.IGNORECASE,
)


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def benchmark() -> dict:
    return _load(DERIVED / "benchmark.json")


@pytest.fixture(scope="module")
def report() -> dict:
    return bf.sieved_report()


@pytest.fixture(scope="module")
def model_files() -> dict[str, dict]:
    return {p.stem: _load(p) for p in sorted((DERIVED / "models").glob("*.json"))}


def _is_text(value) -> bool:
    return (
        isinstance(value, dict)
        and set(value) == {"en", "es"}
        and all(isinstance(v, str) and v for v in value.values())
    )


def _walk(a, b, path, found):
    """Compare the engine's document ``a`` with the baked one ``b``: every key, every string, every number to
    1e-12 relative; a ``reason`` is the engine's text in ``en`` or both null."""
    if isinstance(a, dict):
        # the baked file sorts its keys: the key set is compared, never the order of a dict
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
        assert abs(b - a) <= 1e-12 * max(1.0, abs(a)), (path, a, b)
        found["numbers"] += 1
    else:
        assert a == b and type(a) is type(b), (path, a, b)


def _reasons_of(node, path=""):
    """Every ``reason`` of a document with its path."""
    if isinstance(node, dict):
        for key, value in node.items():
            if key == "reason":
                yield f"{path}/reason", value
            else:
                yield from _reasons_of(value, f"{path}/{key}")
    elif isinstance(node, list):
        for i, item in enumerate(node):
            yield from _reasons_of(item, f"{path}[{i}]")


def _keys_and_numbers(english: str) -> tuple[list[str], list[str]]:
    keys = KEY.findall(english)
    rest = KEY.sub(" ", english)
    return keys, NUMBER.findall(rest)


def _carries(english: str, spanish: str) -> list[str]:
    """What of the English's keys and numbers the Spanish lacks (a number with the decimal comma)."""
    keys, numbers = _keys_and_numbers(english)
    lacking = [k for k in keys if k not in spanish]
    lacking += [n for n in numbers if n.replace(".", ",") not in spanish]
    return lacking


# ---------------------------------------------------------------------------------------------
# The pin and the stamp (PS-001)
# ---------------------------------------------------------------------------------------------


def test_the_installed_engine_is_the_pinned_one():
    assert bf.__version__ == ".".join(("0", "14", "000"))  # the stamp of engine 0.14.0, never a literal


def test_every_artifact_carries_the_engine_stamp_of_the_pinned_engine(benchmark):
    assert benchmark["engine_version"] == bf.__version__
    assert _load(DERIVED / "manifests" / "index.json")["engine_version"] == bf.__version__
    for path in sorted(DERIVED.glob("*/case.json")):
        assert _load(path)["provenance"]["engine"]["version"] == bf.__version__, path.parent.name
    for path in sorted((DERIVED / "models").glob("*.json")):
        assert _load(path)["engine"]["version"] == bf.__version__, path.name


# ---------------------------------------------------------------------------------------------
# The report is the engine's own (PS-002)
# ---------------------------------------------------------------------------------------------


def test_the_benchmark_carries_the_engines_sieved_report_with_its_schema_and_four_arm_blocks_in_order(
    benchmark, report
):
    block = benchmark[SIEVED]
    assert block["schema"] == SCHEMA == report["schema"]
    assert block["engine_version"] == bf.__version__
    assert [(a["arm"], a["variant"]) for a in block["arms"]] == ARM_ORDER
    assert [s["site"] for s in block["sites"]] == [s["site"] for s in report["sites"]]
    assert len(block["sites"]) == 5 and len(block["fixtures"]) == len(report["fixtures"]) == 10
    assert [e["site"] for e in block["excluded"]] == ["Zhenjiang"]


def test_the_numbers_of_published_sieved_equal_the_engines_report_to_1e_12(benchmark, report):
    found = {"numbers": 0, "reasons": 0}
    _walk(report, benchmark[SIEVED], SIEVED, found)
    assert found["numbers"] > 1500 and found["reasons"] > 100, found


# ---------------------------------------------------------------------------------------------
# Every reason in both languages (PS-003)
# ---------------------------------------------------------------------------------------------


def test_every_reason_of_published_sieved_is_bilingual_and_the_spanish_keeps_every_key_and_number(benchmark):
    seen = {"text": 0, "null": 0}
    for path, value in _reasons_of(benchmark[SIEVED]):
        if value is None:
            seen["null"] += 1
            continue
        assert _is_text(value), f"{path}: {value!r}"
        assert value["es"] != value["en"], path
        assert not ENGLISH_WORDS.search(KEY.sub(" ", value["es"])), (path, value["es"])
        assert _carries(value["en"], value["es"]) == [], (path, value)
        seen["text"] += 1
    assert seen["text"] > 30 and seen["null"] > 30, seen


def _fan_meta(**over):
    meta = {
        "burden_m": 2.6,
        "spacing_m": 2.6,
        "bench_height_m": 16.5,
        "joint_spacing_m": 0.79,
        "joint_orientation_index": 28.3,
        "powder_factor_above_grade_kg_m3": 1.434,
        "explosive_energy_MJ_kg": 1.0,
        "p_wave_velocity_m_s": 5564.0,
        "in_row_delay_ms": 25.0,
        "ucs_MPa": 171.0,
        "youngs_modulus_GPa": 75.0,
        "total_powder_factor_kg_m3": 0.51,
        "hole_inclination_deg": 9.0,
    }
    meta.update(over)
    return meta


def _blast(meta) -> Blast:
    return Blast(
        blast_id="EA18-B1",
        site="El Aljibe",
        S_over_B=1.0,
        H_over_B=6.3,
        B_over_D=25.0,
        T_over_B=1.0,
        Pf_kg_m3=0.5,
        XB_m=1.0,
        E_GPa=float("nan"),
        x50_m=0.199,
        meta=meta,
    )


def _two_arms():
    return (bf.FanEnergy2023("par-14"), bf.XpFrag2017())


def _every_reason_the_two_arms_return() -> list[str]:
    """What the installed arms say on a blast with a key missing, one with the index out of range, and
    the engine's own text for the curves and the site that real inputs do not reach."""
    texts: list[str] = []
    for arm in _two_arms():
        for key in (k for k in _fan_meta() if k != "youngs_modulus_GPa"):
            meta = _fan_meta()
            del meta[key]
            p = arm.predict_one(_blast(meta))
            if p.abstained:
                texts.append(p.abstain_reason)
        p = arm.predict_one(_blast(_fan_meta(joint_orientation_index=45.0)))
        assert p.abstained
        texts.append(p.abstain_reason)
        p = arm.predict_one(_blast(_fan_meta(joint_orientation_index=7.5)))
        texts.append(p.abstain_reason)
        p = arm.predict_one(_blast(_fan_meta(burden_m=-1.0, in_row_delay_ms=float("nan"))))
        texts.append(p.abstain_reason)
    texts += [
        "the fan curve is not finite and strictly increasing in P for these inputs",
        "the xP-frag curve is not finite and strictly increasing in P for these inputs",
        "its source (Wang and Zhu 2020, five sieved blasts) prints no licence line, so its rows are not "
        "shipped",
    ]
    return texts


def test_every_abstention_reason_of_the_two_arms_maps_to_both_languages_and_an_unknown_one_stops_the_bake():
    texts = _every_reason_the_two_arms_return()
    assert len(set(texts)) >= 12, sorted(set(texts))
    for text in texts:
        pair = reasons.from_engine(text)
        assert pair["en"] == text and _is_text(pair), text
        assert pair["es"] != text
        assert not ENGLISH_WORDS.search(KEY.sub(" ", pair["es"])), (text, pair["es"])
        assert _carries(text, pair["es"]) == [], (text, pair["es"])
    # the keys stay verbatim as code even when the sentence around them is translated
    missing = reasons.from_engine(
        "the fan model needs inputs the blast does not carry (missing, not finite or not positive): "
        "burden_m, in_row_delay_ms; it never imputes them"
    )
    assert "burden_m" in missing["es"] and "in_row_delay_ms" in missing["es"]
    for novel in (
        "the fan model needs inputs the blast does not carry (missing, not finite or not positive): "
        "burden_m; it never invents them",
        "xP-frag needs another input",
        "the Barap site is not in the table of sieved blasts",
    ):
        with pytest.raises(reasons.UnknownReason, match=re.escape(novel)):
            reasons.from_engine(novel)


# ---------------------------------------------------------------------------------------------
# No point prediction moved, the two models are not arms of the protocols (PS-004)
# ---------------------------------------------------------------------------------------------


def test_no_point_prediction_of_any_arm_moved_from_engine_0_7_0_to_a_relative_1e_10(model_files):
    frozen = _load(FROZEN)
    assert frozen["engine"].startswith("0.07.")
    checked = 0
    for scope, payload in model_files.items():
        old = frozen["scopes"][scope]
        assert [r["blast_id"] for r in payload["fixtures"]["inputs"]] == old["blast_ids"], scope
        for arm, values in old["expected"].items():
            now = payload["fixtures"]["expected"][arm]
            for i, was in enumerate(values):
                if was is None:
                    assert now[i] is None, (scope, arm, i)
                    continue
                assert now[i] is not None and abs(now[i] - was) <= 1e-10 * abs(was), (
                    scope,
                    arm,
                    i,
                    now[i],
                    was,
                )
                checked += 1
    assert checked > 15000


def test_the_two_published_models_are_not_arms_of_any_protocol_of_the_benchmark(benchmark):
    for protocol, block in benchmark["protocols"].items():
        for arm in PUBLISHED_ARMS:
            assert arm not in block["arms"], (protocol, arm)
    assert not set(PUBLISHED_ARMS) & set(benchmark["provenance"])
    assert set(bf.default_arms()).isdisjoint(PUBLISHED_ARMS)
    for path in sorted(DERIVED.glob("*/case.json")):
        assert not set(PUBLISHED_ARMS) & set(_load(path)["predictions"]), path.parent.name


# ---------------------------------------------------------------------------------------------
# The contract (PS-005)
# ---------------------------------------------------------------------------------------------


def test_the_benchmark_contract_is_2_6_0_with_published_sieved_typed_optional_and_in_the_generated_types(
    benchmark,
):
    schema = _load(ROOT / "docs" / "contracts" / "schemas" / "benchmark.schema.json")
    assert SIEVED in schema["properties"] and SIEVED not in schema["required"]
    # 2.6.0 added the object; the contract has since moved on (2.10.0, engine 0.14.0), so the gate holds the
    # version that added it, not the current one.
    assert "published_sieved (2.6.0)" in schema["description"]
    block = schema["$defs"]["sievedReport"]
    assert block["additionalProperties"] is False
    assert set(block["required"]) == {
        "schema",
        "engine_version",
        "sites",
        "excluded",
        "arms",
        "null",
        "fixtures",
    }
    assert block["properties"]["schema"]["const"] == SCHEMA
    assert schema["$defs"]["sievedBlast"]["properties"]["reason"]["oneOf"][0] == {"$ref": "#/$defs/text"}
    catalog = (ROOT / "docs" / "contracts" / "catalog.md").read_text(encoding="utf-8")
    assert re.search(r"^\| benchmark \| 2\.6\.0 \| 2026-12-22 \|", catalog, re.M)
    types = (ROOT / "frontend" / "src" / "lib" / "contract.gen.ts").read_text(encoding="utf-8")
    assert "published_sieved?:" in types and "sievedReport:" in types
    alias = (ROOT / "frontend" / "src" / "lib" / "contract.types.ts").read_text(encoding="utf-8")
    assert "export type PublishedSieved" in alias


# ---------------------------------------------------------------------------------------------
# What the report says on the corpus and on the sites (PS-006)
# ---------------------------------------------------------------------------------------------


def test_the_corpus_coverage_of_every_arm_is_0_of_97_and_the_in_fit_flags_are_the_engines(benchmark, report):
    arms = {(a["arm"], a["variant"]): a for a in benchmark[SIEVED]["arms"]}
    for (name, _variant), arm in arms.items():
        corpus = arm["corpus"]
        assert (corpus["n"], corpus["predicted"], corpus["abstained"]) == (97, 0, 97), name
        assert corpus["missing_inputs"] and all(v == 97 for v in corpus["missing_inputs"].values()), name
    for variant in ("par-12", "par-13", "par-14"):
        flags = {s["site"]: s["in_fit"] for s in arms[("fan-energy-2023", variant)]["sites"]}
        assert all(flags.values()) and len(flags) == 5, variant
    xp = {s["site"]: s["in_fit"] for s in arms[("xp-frag-2017", None)]["sites"]}
    assert xp == {
        "Barap": True,
        "Vandle": True,
        "Langasen": True,
        "ElAljibe2018": False,
        "ElAljibe2022": False,
    }
    # the null scores the same five sites
    assert [s["site"] for s in benchmark[SIEVED]["null"]["sites"]] == [s["site"] for s in report["sites"]]
