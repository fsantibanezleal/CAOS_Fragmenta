"""The engine 0.5.0 integration: the pin, the four added arms in every artifact, the two proposed methods'
verdicts and the bilingual texts of those verdicts.

Two kinds of test live here. The structural ones read the committed artifacts and fail on a bake of the
previous engine (the arms are absent, the version stamp is old); they are the red run of the unit. The
text ones render the verdict sentences from the engine's own criteria and require the English to equal the
engine's text word for word, so a change of wording in a later engine fails here, not on a Spanish page.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "data-pipeline"))

import blastfrag as bf  # noqa: E402
from blastfrag import criteria  # noqa: E402
from pipeline import reasons, verdict_texts  # noqa: E402

DERIVED = ROOT / "data" / "derived"
NEW_ARMS = ("pooled-rock-factor", "site-centred-residual", "gaussian-process", "quantile-boosting")
INTERVAL_ARMS = ("pooled-rock-factor", "site-centred-residual", "gaussian-process", "quantile-boosting")
PROTOCOLS = ("random-8020", "dedup-random", "leave-one-site-out")


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def benchmark() -> dict:
    return _load(DERIVED / "benchmark.json")


@pytest.fixture(scope="module")
def cases() -> dict[str, dict]:
    return {p.parent.name: _load(p) for p in sorted(DERIVED.glob("*/case.json"))}


# ---------------------------------------------------------------------------------------------
# The pin
# ---------------------------------------------------------------------------------------------


def test_the_engine_is_pinned_to_0_5_0_in_the_precompute_and_notebook_requirements():
    for name in ("requirements-precompute.txt", "notebooks/requirements.txt"):
        assert re.search(r"^blastfrag==0\.5\.0\s*$", (ROOT / name).read_text(encoding="utf-8"), re.M), name


def test_the_installed_engine_is_the_pinned_one():
    assert bf.__version__ == ".".join(("0", "05", "000"))  # the stamp of engine 0.5.0, never a literal


def test_every_artifact_carries_the_new_engine_stamp(benchmark, cases):
    assert benchmark["engine_version"] == bf.__version__
    assert benchmark["engine_schema"] == "blastfrag.benchmark/v3.1"
    assert _load(DERIVED / "manifests" / "index.json")["engine_version"] == bf.__version__
    for name, case in cases.items():
        assert case["provenance"]["engine"]["version"] == bf.__version__, name


# ---------------------------------------------------------------------------------------------
# The four arms
# ---------------------------------------------------------------------------------------------


def test_the_four_arms_are_in_every_protocol_of_the_benchmark(benchmark):
    for protocol in PROTOCOLS:
        arms = benchmark["protocols"][protocol]["arms"]
        for arm in NEW_ARMS:
            assert arm in arms, (protocol, arm)
    assert set(NEW_ARMS) <= set(benchmark["provenance"])


def test_the_arms_that_return_an_interval_carry_it_and_its_distribution_scores(benchmark):
    grouped = benchmark["protocols"]["leave-one-site-out"]["arms"]
    for arm in INTERVAL_ARMS:
        row = grouped[arm]
        answered = [b for b, v in row["predictions"].items() if v is not None]
        assert answered and set(row["intervals_90_m"]) == set(answered), arm
        for support in ("all", "geometry"):
            assert row["supports"][support]["distribution"]["coverage_90"] is not None, (arm, support)


def test_every_case_predicts_with_the_four_arms_and_the_interval_arms_carry_theirs(cases):
    for name, case in cases.items():
        for arm in NEW_ARMS:
            assert arm in case["predictions"], (name, arm)
        for arm in INTERVAL_ARMS:
            for blast, cell in case["predictions"][arm].items():
                if cell["x50_m"] is not None:
                    low, high = cell["interval_90_m"]
                    assert 0.0 < low <= cell["x50_m"] <= high, (name, arm, blast)


def test_the_models_files_carry_the_arms_the_browser_re_scores():
    for path in sorted((DERIVED / "models").glob("*.json")):
        if path.stem == "corpus":
            continue
        arms = _load(path)["arms"]
        for arm in NEW_ARMS:
            assert arm in arms, (path.stem, arm)


def test_miami_abstains_in_the_two_proposed_arms_with_the_reason_in_both_languages(cases):
    """Miami publishes no hole diameter: the arms that need the rock volume refuse, the two published interval
    methods answer from the standardised inputs, and a refusal never carries an interval."""
    for arm in ("pooled-rock-factor", "site-centred-residual"):
        for blast, cell in cases["real-miami"]["predictions"][arm].items():
            assert cell["x50_m"] is None and cell["interval_90_m"] is None, (arm, blast)
            assert cell["abstained"] is True, (arm, blast)
            assert set(cell["reason"]) == {"en", "es"} and all(cell["reason"].values()), (arm, blast)
            assert "diámetro" in cell["reason"]["es"], (arm, blast)
    for arm in ("gaussian-process", "quantile-boosting"):
        assert any(c["x50_m"] is not None for c in cases["real-miami"]["predictions"][arm].values()), arm


# ---------------------------------------------------------------------------------------------
# The two proposed methods
# ---------------------------------------------------------------------------------------------


def test_each_proposed_method_is_judged_by_its_own_criterion_with_the_pinned_digest(benchmark):
    proposed = benchmark["verdict"]["proposed_methods"]
    assert set(proposed) == {"pooled-rock-factor", "site-centred-residual"}
    assert proposed["pooled-rock-factor"]["criterion_digest"] == criteria.digest(criteria.POOLED_KILL)
    assert proposed["site-centred-residual"]["criterion_digest"] == criteria.digest(criteria.RESIDUAL_KILL)


def test_every_sentence_of_a_proposed_verdict_is_in_both_languages(benchmark):
    for name, verdict in benchmark["verdict"]["proposed_methods"].items():
        assert verdict["verdict"] != "not evaluated", name
        for key in ("statement", "verdict_label"):
            assert set(verdict[key]) == {"en", "es"} and all(verdict[key].values()), (name, key)
    residual = benchmark["verdict"]["proposed_methods"]["site-centred-residual"]
    for support in residual["supports"].values():
        assert set(support["reading"]) == {"en", "es"}


def test_the_extensions_carry_the_curve_the_sweep_the_check_and_the_twin_run(benchmark):
    extensions = benchmark["extensions"]
    pooled = extensions["pooled_rock_factor"]
    assert {"k_shot", "prior_sensitivity", "posterior_predictive_check", "full_corpus_fit"} <= set(pooled)
    assert {"0", "3"} <= set(pooled["k_shot"]["median_site_mae_log"])
    residual = extensions["site_centred_residual"]
    assert {"full_corpus_fit", "search", "partial_dependence", "comparison"} <= set(residual)
    assert set(extensions["twin_excluded"]["arms"]) == set(bf.benchmark.TWIN_ARMS)


def test_the_k_shot_curve_lists_the_sites_it_skipped_because_they_have_too_few_blasts(benchmark):
    """A site with fewer than k plus one resolvable blasts is skipped for that k; the artifact names it."""
    resolvable: dict[str, int] = {}
    for blast in bf.load_training_corpus():
        if bf.has_absolute_geometry(blast):
            resolvable[blast.site] = resolvable.get(blast.site, 0) + 1
    shot = benchmark["extensions"]["pooled_rock_factor"]["k_shot"]
    for row in shot["by_k"]:
        k = row["k"]
        expected = sorted(site for site, n in resolvable.items() if n < k + 1)
        assert sorted(row["skipped_sites"]) == expected, (k, row["skipped_sites"], expected)
        for site, by_k in shot["per_site"].items():
            if site in resolvable:
                assert by_k[str(k)]["skipped"] == (site in expected), (k, site)


def test_every_site_has_its_pooled_rock_factor_with_an_interval_around_the_median(benchmark):
    for site, meta in benchmark["site_meta"].items():
        pooled = meta["rock_factor_pooled"]
        assert 0.0 < pooled["low_90"] <= pooled["median"] <= pooled["high_90"], site


# ---------------------------------------------------------------------------------------------
# The texts (no artifact needed)
# ---------------------------------------------------------------------------------------------


def _pooled(**over) -> dict:
    kw = {
        "k0_score": 0.40,
        "transfer_score": 0.30,
        "coverage_90": 0.91,
        "k3_median_site_mae": 0.10,
        "transfer_k0_median_site_mae": 0.30,
    }
    kw.update(over)
    return criteria.evaluate_pooled(**kw)


def test_the_pooled_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers():
    for over in ({}, {"k3_median_site_mae": 0.29}, {"coverage_90": 0.5}, {"k0_score": 0.1}):
        verdict = _pooled(**over)
        engine_text = bf.benchmark._pooled_statement(verdict)
        pair = verdict_texts.render_pooled(verdict)
        assert pair["en"] == engine_text, over
        numbers = re.findall(r"\d+\.\d+", engine_text)
        assert numbers and all(n.replace(".", ",") in pair["es"] for n in numbers), over
        assert re.search(r"[áéíóúñ]", pair["es"]), over


def _residual(difference: float, low: float, high: float) -> dict:
    row = {
        "score": 0.5,
        "best_family_score": 0.5 - difference,
        "best_family_arm": "kuznetsov-transfer",
        "difference": difference,
        "interval_95": [low, high],
    }
    return criteria.evaluate_residual({"all": row, "geometry": row})


def test_the_residual_statement_in_english_is_the_engines_text_and_every_reading_is_translated():
    for args in ((0.0, -0.2, 0.2), (0.3, 0.1, 0.5), (-0.4, -0.6, -0.1), (0.02, 0.01, 0.04)):
        verdict = _residual(*args)
        engine_text = bf.benchmark._residual_statement(verdict)
        pair = verdict_texts.render_residual(verdict)
        assert pair["en"] == engine_text, args
        assert "Hallazgo" in pair["es"] or verdict["finding"] is None, args
        both = verdict_texts.bilingual_verdict("site-centred-residual", verdict)
        for key, row in verdict["supports"].items():
            assert row["reading"] in verdict_texts._READINGS, args
            assert both["supports"][key]["reading"]["es"], args


def test_a_verdict_the_engine_could_not_evaluate_is_named_never_silent():
    skipped = {
        "criterion_id": "site-centred-residual",
        "criterion_digest": "x",
        "verdict": "not evaluated",
        "reason": "the extensions were not run",
    }
    out = verdict_texts.bilingual_verdict("site-centred-residual", skipped)
    assert out["reason"]["es"] and out["verdict_label"] == {"en": "not evaluated", "es": "no evaluado"}


def test_an_engine_reason_or_reading_the_catalogue_does_not_know_stops_the_bake():
    unknown = {"criterion_id": "x", "criterion_digest": "x", "verdict": "not evaluated", "reason": "new text"}
    with pytest.raises(reasons.UnknownReason):
        verdict_texts.bilingual_verdict("pooled-rock-factor", unknown)
    evaluated = _residual(0.0, -0.2, 0.2)
    evaluated["supports"]["all"]["reading"] = "a new reading"
    with pytest.raises(reasons.UnknownReason):
        verdict_texts.render_residual(evaluated)
