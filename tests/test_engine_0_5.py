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
ANCHOR_ARMS = ("shrunk-anchor", "shrunk-anchor-transfer")
SCALE_FREE = "scale-free-anchor"
IMPUTED = "shrunk-anchor-imputed"
PREDICTIVE = "anchor-predictive"
# engine 0.8.0: the three shrunk anchors return the interval of their censored predictive
INTERVAL_ARMS = (
    "pooled-rock-factor", "site-centred-residual", "gaussian-process", "quantile-boosting", SCALE_FREE,
    *ANCHOR_ARMS, IMPUTED,
)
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


def test_the_engine_is_pinned_to_0_14_0_in_the_precompute_and_notebook_requirements():
    for name in ("requirements-precompute.txt", "notebooks/requirements.txt"):
        assert re.search(r"^blastfrag==0\.14\.0\s*$", (ROOT / name).read_text(encoding="utf-8"), re.M), name


def test_the_installed_engine_is_the_pinned_one():
    assert bf.__version__ == ".".join(("0", "14", "000"))  # the stamp of engine 0.14.0, never a literal


def test_every_artifact_carries_the_new_engine_stamp(benchmark, cases):
    assert benchmark["engine_version"] == bf.__version__
    assert benchmark["engine_schema"] == "blastfrag.benchmark/v3.2"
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
    expected = {
        "pooled-rock-factor",
        "site-centred-residual",
        *ANCHOR_ARMS,
        SCALE_FREE,
        IMPUTED,
        PREDICTIVE,
        "shrunk-anchor-calibration",
    }
    assert set(proposed) == expected
    assert proposed["pooled-rock-factor"]["criterion_digest"] == criteria.digest(criteria.POOLED_KILL)
    assert proposed["site-centred-residual"]["criterion_digest"] == criteria.digest(criteria.RESIDUAL_KILL)
    for arm in ANCHOR_ARMS:
        assert proposed[arm]["criterion_digest"] == criteria.digest(criteria.ANCHOR_KILL), arm
    assert proposed[SCALE_FREE]["criterion_digest"] == criteria.digest(criteria.SCALE_FREE_KILL)
    assert proposed[IMPUTED]["criterion_digest"] == criteria.digest(criteria.IMPUTED_KILL)
    assert proposed[PREDICTIVE]["criterion_digest"] == criteria.digest(criteria.PREDICTIVE_KILL)
    calibration_digest = criteria.digest(criteria.CALIBRATION_KILL)
    assert proposed["shrunk-anchor-calibration"]["criterion_digest"] == calibration_digest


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
        assert pair["es"].count(verdict_texts.TIE_FINDING_ES) <= 1, args  # said once, not once per row set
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


# ---------------------------------------------------------------------------------------------
# The shrunk anchor (engine 0.6.0): two arms, one criterion
# ---------------------------------------------------------------------------------------------


def test_the_two_anchor_arms_are_in_every_protocol_every_case_and_every_models_file(benchmark, cases):
    for protocol in PROTOCOLS:
        for arm in ANCHOR_ARMS:
            assert arm in benchmark["protocols"][protocol]["arms"], (protocol, arm)
    for name, case in cases.items():
        for arm in ANCHOR_ARMS:
            assert arm in case["predictions"], (name, arm)
    for path in sorted((DERIVED / "models").glob("*.json")):
        payload = _load(path)
        for arm in ANCHOR_ARMS:
            assert arm in payload["arms"], (path.stem, arm)
            assert arm in payload["fixtures"]["expected"], (path.stem, arm)
        assert payload["fixtures"]["anchor_site_means"], path.stem


def test_the_anchor_arms_abstain_at_miami_with_the_hole_diameter_reason_in_both_languages(cases):
    for arm in ANCHOR_ARMS:
        for blast, cell in cases["real-miami"]["predictions"][arm].items():
            assert cell["x50_m"] is None and cell["abstained"] is True, (arm, blast)
            assert set(cell["reason"]) == {"en", "es"} and "diámetro" in cell["reason"]["es"], (arm, blast)


def _anchor_row(difference: float, low: float, high: float, arm: str = "shrunk-anchor") -> dict:
    return {
        "arm": arm,
        "comparator": criteria.ANCHOR_KILL["data"]["comparators"][arm],
        "score": 0.5,
        "comparator_score": 0.5 - difference,
        "difference": difference,
        "interval_90": [low, high],
    }


def test_the_anchor_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers():
    for arm in ANCHOR_ARMS:
        for args in ((0.117, 0.019, 0.336), (0.06, -0.073, 0.407), (-0.1, -0.3, -0.02)):
            verdict = criteria.evaluate_anchor(_anchor_row(*args, arm=arm))
            engine_text = bf.benchmark._anchor_statement(verdict)
            pair = verdict_texts.render_anchor(verdict)
            assert pair["en"] == engine_text, (arm, args)
            numbers = re.findall(r"\d+\.\d+", engine_text)
            assert numbers and all(n.replace(".", ",") in pair["es"] for n in numbers), (arm, args)
            both = verdict_texts.bilingual_verdict(arm, verdict)
            assert set(both["statement"]) == {"en", "es"}


def test_an_anchor_arm_the_catalogue_does_not_know_stops_the_bake():
    verdict = criteria.evaluate_anchor(_anchor_row(0.1, 0.02, 0.3))
    verdict["arm"] = "shrunk-anchor-new"
    with pytest.raises(reasons.UnknownReason):
        verdict_texts.render_anchor(verdict)


def test_the_anchor_fixtures_are_made_from_inputs_alone_a_measured_size_never_reaches_the_arm():
    """The fixtures come from each site's blasts predicted together with the measured size withheld, so no
    measurement can reach an expected value."""
    from pipeline.stages import models

    seen: list[object] = []

    class Recorder:
        def predict(self, blasts):
            seen.extend(b.x50_m for b in blasts)
            return [bf.Prediction(method="recorder", blast_id=b.blast_id, x50_m=1.0) for b in blasts]

    blasts = list(bf.load_training_corpus())
    assert any(b.x50_m is not None for b in blasts)
    expected = models._anchor_expected(Recorder(), blasts)
    assert len(seen) == len(blasts) and all(size is None for size in seen), "a measured size reached the arm"
    assert expected == [1.0] * len(blasts)


def test_the_anchor_site_means_are_the_site_means_of_ln_k1_ln_xb_and_ln_h_over_b():
    import math

    from pipeline.stages import models

    blasts = [b for b in bf.load_training_corpus() if b.site == "Murgul"]
    means = models._anchor_site_means(blasts)
    assert set(means) == {"Murgul"} and len(means["Murgul"]) == 3
    k1 = [math.log(bf.kuznetsov_x50_m(bf.reconstruct_pattern(b), 1.0)) for b in blasts]
    assert abs(means["Murgul"][0] - sum(k1) / len(k1)) < 1e-12
    assert abs(means["Murgul"][1] - sum(math.log(b.XB_m) for b in blasts) / len(blasts)) < 1e-12
    assert abs(means["Murgul"][2] - sum(math.log(b.H_over_B) for b in blasts) / len(blasts)) < 1e-12
    miami = [b for b in bf.load_training_corpus() if b.site == "Miami"]
    assert models._anchor_site_means(miami) == {}, "a site with no hole diameter has no site mean"


# ---------------------------------------------------------------------------------------------
# The calibration of a new mine by its first blasts (engine 0.6.0 after 2f53abd)
# ---------------------------------------------------------------------------------------------

CALIBRATION = "shrunk-anchor-calibration"


def _curve(anchor: dict[int, float], comparator: dict[int, float]) -> dict:
    return {
        "arm": "shrunk-anchor-transfer",
        "median_site_mae_log": {
            str(k): {"anchor": anchor[k], "comparator": comparator[k], "n_sites": 10, "skipped_sites": []}
            for k in anchor
        },
    }


_CAL_ANCHOR = {0: 0.279, 1: 0.224, 2: 0.200, 3: 0.192, 5: 0.177}
_CAL_COMPARATOR = {0: 0.308, 1: 0.277, 2: 0.241, 3: 0.235, 5: 0.219}


def test_the_calibration_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers():
    cases = (
        (_CAL_ANCHOR, _CAL_COMPARATOR, 0.230),
        (_CAL_ANCHOR, _CAL_COMPARATOR, 0.190),
        (_CAL_ANCHOR, _CAL_COMPARATOR, None),
        ({**_CAL_ANCHOR, 3: None}, _CAL_COMPARATOR, 0.230),
        ({**_CAL_ANCHOR, 3: 0.22}, _CAL_COMPARATOR, 0.230),
    )
    for anchor, comparator, pooled in cases:
        verdict = criteria.evaluate_calibration(_curve(anchor, comparator), pooled)
        engine_text = bf.benchmark._calibration_statement(verdict)
        pair = verdict_texts.render_calibration(verdict)
        assert pair["en"] == engine_text, (anchor[3], pooled)
        numbers = re.findall(r"\d+\.\d+", engine_text)
        assert numbers and all(n.replace(".", ",") in pair["es"] for n in numbers), (anchor[3], pooled)
        assert re.search(r"[áéíóúñ]", pair["es"])
        both = verdict_texts.bilingual_verdict(CALIBRATION, verdict)
        assert set(both["statement"]) == {"en", "es"} and both["verdict_label"]["es"]


def test_the_calibration_verdict_is_in_the_benchmark_with_its_numbers_and_its_k_shot_curve(benchmark):
    verdict = benchmark["verdict"]["proposed_methods"][CALIBRATION]
    assert verdict["criterion_id"] == criteria.CALIBRATION_KILL["id"]
    assert verdict["criterion_digest"] == criteria.digest(criteria.CALIBRATION_KILL)
    assert verdict["verdict"] in ("supported", "partial", "refuted")
    assert set(verdict["statement"]) == {"en", "es"}
    shot = benchmark["extensions"]["shrunk_anchor"]["k_shot"]
    assert set(shot) == set(ANCHOR_ARMS)
    curve = shot[criteria.CALIBRATION_KILL["data"]["arm"]]["median_site_mae_log"]
    assert verdict["k3_anchor_median_site_mae_log"] == curve["3"]["anchor"]
    assert verdict["k3_comparator_median_site_mae_log"] == curve["3"]["comparator"]
    pooled = benchmark["extensions"]["pooled_rock_factor"]["k_shot"]["median_site_mae_log"]
    assert verdict["k3_pooled_median_site_mae_log"] == pooled["3"]["pooled"]
    # The comparator is the pooled curve's own comparator: the same seeded draws.
    for k in ("1", "2", "3", "5"):
        assert curve[k]["comparator"] == pytest.approx(pooled[k]["comparator"], abs=1e-12), k


def test_a_calibration_the_engine_could_not_evaluate_is_named_and_an_unknown_reason_stops_the_bake():
    skipped = {
        "criterion_id": CALIBRATION,
        "criterion_digest": "x",
        "arm": "shrunk-anchor-transfer",
        "verdict": "not evaluated",
        "reason": "the extensions were not run",
    }
    out = verdict_texts.bilingual_verdict(CALIBRATION, skipped)
    assert out["reason"]["es"] and out["verdict_label"]["es"] == "no evaluado"
    with pytest.raises(reasons.UnknownReason):
        verdict_texts.bilingual_verdict(CALIBRATION, {**skipped, "reason": "a new reason"})


# ---------------------------------------------------------------------------------------------
# The scale-free anchor (engine 0.7.0): one arm, one criterion, no geometry needed
# ---------------------------------------------------------------------------------------------


def test_the_scale_free_arm_is_in_every_protocol_every_case_and_every_models_file(benchmark, cases):
    for protocol in PROTOCOLS:
        assert SCALE_FREE in benchmark["protocols"][protocol]["arms"], protocol
    for name, case in cases.items():
        assert SCALE_FREE in case["predictions"], name
    for path in sorted((DERIVED / "models").glob("*.json")):
        payload = _load(path)
        assert payload["arms"][SCALE_FREE]["kind"] == SCALE_FREE, path.stem
        assert SCALE_FREE in payload["fixtures"]["expected"], path.stem
        assert SCALE_FREE in payload["fixtures"]["expected_interval_90_m"], path.stem
        means = payload["fixtures"]["scale_free_site_means"]
        assert means and all(len(row) == 4 for row in means.values()), path.stem
        assert "Miami" in means, path.stem


def test_the_scale_free_arm_answers_miami_everywhere_with_an_interval(benchmark, cases):
    """The arm needs no geometry: Miami publishes no hole diameter and is answered like every other site."""
    cells = cases["real-miami"]["predictions"][SCALE_FREE]
    assert cells and all(
        c["x50_m"] is not None and c["abstained"] is False for c in cells.values()
    ), "the scale-free anchor abstained at Miami"
    for cell in cells.values():
        low, high = cell["interval_90_m"]
        assert 0.0 < low <= cell["x50_m"] <= high
    for name, case in cases.items():
        for blast, cell in case["predictions"][SCALE_FREE].items():
            ids = [b["blast_id"] for b in case["blasts"]]
            if not case["blasts"][ids.index(blast)].get("degenerate_reason"):
                assert cell["x50_m"] is not None, (name, blast)


def _scale_free_row(difference: float, low: float, high: float, geometry_free: bool = True) -> dict:
    return {
        "arm": SCALE_FREE,
        "comparator": "quantile-boosting",
        "score": 0.5,
        "comparator_score": 0.5 - difference,
        "difference": difference,
        "interval_90": [low, high],
        "n_blasts_compared": 97,
        "n_no_geometry": 6,
        "no_geometry_mae_log": 0.161 if geometry_free else 1.4,
        "comparator_no_geometry_mae_log": 1.361,
        "candidates": {"quantile-boosting": 0.049},
    }


def test_the_scale_free_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers():
    rows = (
        _scale_free_row(0.187, 0.048, 0.480),
        _scale_free_row(0.06, -0.07, 0.4),
        _scale_free_row(-0.1, -0.3, -0.02, geometry_free=False),
        {**_scale_free_row(0.187, 0.048, 0.480), "no_geometry_mae_log": None},
    )
    for row in rows:
        verdict = criteria.evaluate_scale_free(row)
        engine_text = bf.benchmark._scale_free_statement(verdict)
        pair = verdict_texts.render_scale_free(verdict)
        assert pair["en"] == engine_text, row["difference"]
        numbers = re.findall(r"\d+\.\d+", engine_text)
        assert numbers and all(n.replace(".", ",") in pair["es"] for n in numbers), row["difference"]
        assert verdict["comparator"] in pair["es"] and re.search(r"[áéíóúñ]", pair["es"])
        both = verdict_texts.bilingual_verdict(SCALE_FREE, verdict)
        assert set(both["statement"]) == {"en", "es"} and both["verdict_label"]["es"]


def test_the_scale_free_statement_names_the_comparator_the_engine_chose():
    verdict = criteria.evaluate_scale_free({**_scale_free_row(0.187, 0.048, 0.480), "comparator": "xgboost"})
    pair = verdict_texts.render_scale_free(verdict)
    assert "for xgboost" in pair["en"] and "de xgboost" in pair["es"]
    assert "quantile-boosting" not in pair["en"]


def test_the_scale_free_verdict_in_the_benchmark_names_its_comparator_and_carries_the_miami_numbers(
    benchmark,
):
    verdict = benchmark["verdict"]["proposed_methods"][SCALE_FREE]
    assert verdict["criterion_id"] == criteria.SCALE_FREE_KILL["id"]
    assert verdict["verdict"] in ("supported", "partial", "refuted")
    comparison = benchmark["extensions"]["scale_free_anchor"]["comparison"]
    assert verdict["comparator"] == comparison["comparator"], (
        "the verdict names a comparator the comparison does not"
    )
    assert verdict["difference"] == comparison["difference"]
    assert comparison["comparator"] in verdict["statement"]["en"], (
        "the English statement does not name the comparator"
    )
    assert comparison["comparator"] in verdict["statement"]["es"], (
        "the Spanish statement does not name the comparator"
    )
    assert verdict["no_geometry_mae_log"] == comparison["no_geometry_mae_log"]
    weights = benchmark["extensions"]["scale_free_anchor"]["full_corpus_fit"]["weights"]
    assert set(weights) >= {"diameter_free", "block"}


def test_the_scale_free_arm_not_evaluated_reasons_are_in_both_languages():
    skipped = {
        "criterion_id": SCALE_FREE,
        "criterion_digest": "x",
        "arm": SCALE_FREE,
        "verdict": "not evaluated",
        "reason": "the extensions were not run, or no arm answered every blast",
    }
    out = verdict_texts.bilingual_verdict(SCALE_FREE, skipped)
    assert out["reason"]["es"] and out["verdict_label"]["es"] == "no evaluado"
    with pytest.raises(reasons.UnknownReason):
        verdict_texts.bilingual_verdict(SCALE_FREE, {**skipped, "reason": "a new reason"})


def test_the_scale_free_fixtures_are_made_from_inputs_alone_a_measured_size_never_reaches_the_arm():
    from pipeline.stages import models

    seen: list[object] = []

    class Recorder:
        def predict(self, blasts):
            seen.extend(b.x50_m for b in blasts)
            return [bf.Prediction(method="recorder", blast_id=b.blast_id, x50_m=1.0) for b in blasts]

    blasts = list(bf.load_training_corpus())
    assert any(b.x50_m is not None for b in blasts)
    predictions = models._grouped_predictions(Recorder(), blasts)
    assert len(seen) == len(blasts) and all(size is None for size in seen), "a measured size reached the arm"
    assert [p.x50_m for p in predictions] == [1.0] * len(blasts)


def test_the_scale_free_site_means_are_over_every_blast_of_the_site_geometry_or_not():
    import math

    from blastfrag.scalefree import scale_free_term
    from pipeline.stages import models

    corpus = list(bf.load_training_corpus())
    for site in ("Murgul", "Miami"):
        rows = [b for b in corpus if b.site == site]
        means = models._scale_free_site_means(rows)
        assert set(means) == {site} and len(means[site]) == 4
        columns = (
            [scale_free_term(b) for b in rows],
            [math.log(b.E_GPa) for b in rows],
            [math.log(b.XB_m) for b in rows],
            [math.log(b.H_over_B) for b in rows],
        )
        for got, column in zip(means[site], columns):
            assert abs(got - sum(column) / len(column)) < 1e-12, (site, got)


def test_the_scale_free_fixture_values_are_the_fitted_arm_predicting_each_site_together():
    from pipeline.stages import models

    corpus = list(bf.load_training_corpus())
    arm = bf.benchmark.default_arms()[SCALE_FREE]().fit(corpus)
    blasts = [b for b in corpus if b.site in ("Murgul", "Miami")]
    expected = [p.x50_m for p in models._grouped_predictions(arm, blasts)]
    for site in ("Murgul", "Miami"):
        together = arm.predict([b for b in blasts if b.site == site])
        mine = [e for b, e in zip(blasts, expected) if b.site == site]
        assert mine == [p.x50_m for p in together]
        assert all(p.interval_90_m is not None and p.x50_m is not None for p in together)


def test_the_portable_reader_of_the_scale_free_arm_needs_four_site_means_and_declines_with_the_engine_reason(
):
    document = _load(DERIVED / "models" / "Murgul.json")["arms"][SCALE_FREE]
    features = list(bf.load_training_corpus())[0].features()
    for wrong in (None, [0.0, 0.0, 0.0]):
        value, reason = bf.predict_portable(document, features, site_mean=wrong)
        assert value is None and reason and "scale-free anchor needs site_mean" in reason


# ---------------------------------------------------------------------------------------------
# The shrunk anchor with an imputed hole diameter (engine 0.7.0): the transfer arm, answering Miami
# ---------------------------------------------------------------------------------------------


def test_the_imputed_arm_is_in_every_protocol_every_case_and_every_models_file(benchmark, cases):
    for protocol in PROTOCOLS:
        assert IMPUTED in benchmark["protocols"][protocol]["arms"], protocol
    for name, case in cases.items():
        assert IMPUTED in case["predictions"], name
    for path in sorted((DERIVED / "models").glob("*.json")):
        payload = _load(path)
        document = payload["arms"][IMPUTED]
        assert document["kind"] == "shrunk-anchor" and document["transfer"] is True, path.stem
        assert isinstance(document["imputed_half_ln_d"], float), path.stem
        for existing in ANCHOR_ARMS:
            assert payload["arms"][existing]["imputed_half_ln_d"] is None, (path.stem, existing)
        assert IMPUTED in payload["fixtures"]["expected"], path.stem
        means = payload["fixtures"]["imputed_site_means"]
        assert means and all(len(row) == 3 for row in means.values()), path.stem
        assert "Miami" in means, path.stem


def test_the_imputed_arm_answers_miami_with_the_block_size_everywhere(cases):
    """Miami publishes no hole diameter: the arm answers with the in-situ block size (the cap binds), and the
    other two shrunk anchors still abstain there."""
    case = cases["real-miami"]
    cells = case["predictions"][IMPUTED]
    assert cells and all(c["x50_m"] is not None and c["abstained"] is False for c in cells.values())
    by_id = {b["blast_id"]: b for b in case["blasts"]}
    for blast, cell in cells.items():
        block = by_id[blast]["features"]["XB_m"]
        assert abs(cell["x50_m"] - block) <= 1e-9 * block, blast
    for arm in ANCHOR_ARMS:
        assert all(c["x50_m"] is None for c in case["predictions"][arm].values()), arm
    for name, other in cases.items():
        for blast, cell in other["predictions"][IMPUTED].items():
            if not by_id.get(blast, {}).get("degenerate_reason"):
                assert cell["x50_m"] is not None or by_id.get(blast) is None, (name, blast)


def _imputed_row(difference: float, low: float, high: float, **over) -> dict:
    return {
        "arm": IMPUTED,
        "comparator": "quantile-boosting",
        "score": 0.5,
        "comparator_score": 0.5 - difference,
        "difference": difference,
        "interval_90": [low, high],
        "n_blasts_compared": 97,
        "twin_difference": 0.5,
        "twin_interval_90": [0.3, 0.9],
        "scale_free_score": 0.4,
        "n_no_geometry": 6,
        "n_no_geometry_capped": 6,
        "no_geometry_mae_log": 0.16,
        "candidates": {"quantile-boosting": 0.049},
        **over,
    }


def test_the_imputed_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers():
    rows = (
        _imputed_row(0.370, 0.187, 0.817),
        _imputed_row(0.06, -0.07, 0.4),
        _imputed_row(0.370, 0.187, 0.817, twin_interval_90=None, twin_difference=None),
        _imputed_row(0.370, 0.187, 0.817, scale_free_score=None),
        _imputed_row(0.370, 0.187, 0.817, n_no_geometry_capped=4),
        _imputed_row(0.370, 0.187, 0.817, n_no_geometry=0, n_no_geometry_capped=0),
        _imputed_row(0.370, 0.187, 0.817, comparator="xgboost"),
    )
    for row in rows:
        verdict = criteria.evaluate_imputed(row)
        engine_text = bf.benchmark._imputed_statement(verdict)
        pair = verdict_texts.render_imputed(verdict)
        assert pair["en"] == engine_text, row
        numbers = re.findall(r"\d+\.\d+", engine_text)
        assert numbers and all(n.replace(".", ",") in pair["es"] for n in numbers), row
        assert verdict["comparator"] in pair["es"] and re.search(r"[áéíóúñ]", pair["es"])
        both = verdict_texts.bilingual_verdict(IMPUTED, verdict)
        assert set(both["statement"]) == {"en", "es"} and both["verdict_label"]["es"]
    assert "for xgboost" in verdict_texts.render_imputed(criteria.evaluate_imputed(rows[-1]))["en"]


def test_the_imputed_verdict_names_its_comparator_from_the_artifact_and_supersedes_the_scale_free_anchor(
    benchmark,
):
    proposed = benchmark["verdict"]["proposed_methods"]
    verdict = proposed[IMPUTED]
    assert verdict["criterion_id"] == criteria.IMPUTED_KILL["id"]
    comparison = benchmark["extensions"]["shrunk_anchor_imputed"]["comparison"]
    assert verdict["comparator"] == comparison["comparator"]
    assert verdict["difference"] == comparison["difference"]
    assert comparison["comparator"] in verdict["statement"]["en"]
    assert comparison["comparator"] in verdict["statement"]["es"]
    assert verdict["n_no_geometry"] == comparison["n_no_geometry"]
    # In a run holding both arms the scale-free anchor's unchanged rule picks the imputed arm as its
    # comparator.
    assert proposed[SCALE_FREE]["comparator"] == IMPUTED
    assert proposed[SCALE_FREE]["verdict"] == "refuted"
    assert benchmark["extensions"]["shrunk_anchor_imputed"]["full_corpus_fit"]["imputed_diameter_mm"] > 0


def test_the_imputed_not_evaluated_reasons_are_in_both_languages():
    skipped = {
        "criterion_id": IMPUTED,
        "criterion_digest": "x",
        "arm": IMPUTED,
        "verdict": "not evaluated",
        "reason": "the extensions were not run, or no arm answered every blast",
    }
    out = verdict_texts.bilingual_verdict(IMPUTED, skipped)
    assert out["reason"]["es"] and out["verdict_label"]["es"] == "no evaluado"
    with pytest.raises(reasons.UnknownReason):
        verdict_texts.bilingual_verdict(IMPUTED, {**skipped, "reason": "a new reason"})


def test_the_imputed_site_means_impute_the_diameter_only_where_a_blast_has_no_geometry():
    import math

    from blastfrag.scalefree import scale_free_term
    from pipeline.stages import models

    corpus = list(bf.load_training_corpus())
    arm = bf.benchmark.default_arms()[IMPUTED]().fit(corpus)
    half = arm.half_ln_d
    for site in ("Murgul", "Miami"):
        rows = [b for b in corpus if b.site == site]
        means = models._imputed_site_means(arm, rows)
        assert set(means) == {site} and len(means[site]) == 3
        ln_k1 = [
            scale_free_term(b) + half
            if not bf.has_absolute_geometry(b)
            else math.log(bf.kuznetsov_x50_m(bf.reconstruct_pattern(b), 1.0))
            for b in rows
        ]
        want = [sum(ln_k1) / len(rows), sum(math.log(b.XB_m) for b in rows) / len(rows),
                sum(math.log(b.H_over_B) for b in rows) / len(rows)]
        for got, w in zip(means[site], want):
            assert abs(got - w) < 1e-12, (site, got, w)
    miami = [b for b in corpus if b.site == "Miami"]
    assert not any(bf.has_absolute_geometry(b) for b in miami)
    # the transfer arm's site means have no entry for it, the imputed arm's has one
    assert "Miami" not in models._anchor_site_means(miami)
    assert "Miami" in models._imputed_site_means(arm, miami)


def test_the_imputed_fixture_values_are_the_fitted_arm_predicting_each_site_together_from_inputs_alone():
    from pipeline.stages import models

    corpus = list(bf.load_training_corpus())
    arm = bf.benchmark.default_arms()[IMPUTED]().fit(corpus)
    blasts = [b for b in corpus if b.site in ("Murgul", "Miami")]
    expected = [p.x50_m for p in models._grouped_predictions(arm, blasts)]
    for site in ("Murgul", "Miami"):
        together = arm.predict([b for b in blasts if b.site == site])
        assert [e for b, e in zip(blasts, expected) if b.site == site] == [p.x50_m for p in together]
    assert all(e is not None for e, b in zip(expected, blasts) if b.site == "Miami")


def test_the_portable_reader_of_the_imputed_arm_needs_three_site_means_and_says_how_the_imputed_level_enters(
):
    document = _load(DERIVED / "models" / "Murgul.json")["arms"][IMPUTED]
    features = list(bf.load_training_corpus())[0].features()
    for wrong in (None, [0.0, 0.0]):
        value, reason = bf.predict_portable(document, features, site_mean=wrong)
        assert value is None and reason and "imputed_half_ln_d" in reason


def test_the_imputed_fixtures_are_made_from_inputs_alone_a_measured_size_never_reaches_the_arm():
    from pipeline.stages import models

    corpus = list(bf.load_training_corpus())
    arm = bf.benchmark.default_arms()[IMPUTED]().fit(corpus)
    seen: list[object] = []

    class Recorder:
        def predict(self, blasts):
            seen.extend(b.x50_m for b in blasts)
            return arm.predict(blasts)

    blasts = [b for b in corpus if b.site in ("Murgul", "Miami")]
    assert any(b.x50_m is not None for b in blasts)
    predictions = models._grouped_predictions(Recorder(), blasts)
    assert len(seen) == len(blasts) and all(size is None for size in seen), "a measured size reached the arm"
    assert [p.x50_m for p in predictions] == [p.x50_m for p in models._grouped_predictions(arm, blasts)]


def test_the_two_existing_anchors_are_unchanged_and_the_imputed_arm_equals_the_transfer_anchor_where_there_is_geometry(  # noqa: E501
    cases,
):
    for path in sorted((DERIVED / "models").glob("*.json")):
        payload = _load(path)
        for existing in ANCHOR_ARMS:
            assert payload["arms"][existing]["imputed_half_ln_d"] is None, (path.stem, existing)
        assert "Miami" not in payload["fixtures"]["anchor_site_means"], path.stem
    checked = 0
    for name, case in cases.items():
        for blast in case["blasts"]:
            if not blast["has_geometry"]:
                continue
            imputed = case["predictions"][IMPUTED][blast["blast_id"]]["x50_m"]
            transfer = case["predictions"]["shrunk-anchor-transfer"][blast["blast_id"]]["x50_m"]
            assert imputed == transfer, (name, blast["blast_id"], imputed, transfer)
            checked += 1
    assert checked > 90, checked
