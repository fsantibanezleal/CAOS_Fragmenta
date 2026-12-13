"""The engine 0.8.0 integration: the censored predictive of the three shrunk anchors.

The structural tests read the committed artifacts and fail on a bake of engine 0.7.0 (no ``predictive``
object, no anchor interval, no ``anchor-predictive`` outcome); they are the red run of the unit. The text
tests render the outcome sentence from the engine's own criterion and require the English to equal the
engine's text word for word. The product tests prove that the engine changed no point prediction and that the
portable reader's interval equals the fitted arm's.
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
from blastfrag import criteria  # noqa: E402
from pipeline import reasons, verdict_texts  # noqa: E402

DERIVED = ROOT / "data" / "derived"
ANCHORS = ("shrunk-anchor", "shrunk-anchor-transfer", "shrunk-anchor-imputed")
PREDICTIVE = "anchor-predictive"
IMPUTED = "shrunk-anchor-imputed"
FROZEN = ROOT / "tests" / "fixtures" / "points-engine-0.7.0.json"


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def benchmark() -> dict:
    return _load(DERIVED / "benchmark.json")


@pytest.fixture(scope="module")
def model_files() -> dict[str, dict]:
    return {p.stem: _load(p) for p in sorted((DERIVED / "models").glob("*.json"))}


@pytest.fixture(scope="module")
def cases() -> dict[str, dict]:
    return {p.parent.name: _load(p) for p in sorted(DERIVED.glob("*/case.json"))}


def _row(difference: float, low: float, high: float, **over) -> dict:
    return {
        "arm": IMPUTED,
        "comparator": "gaussian-process",
        "n_blasts_compared": 97,
        "score": 0.25,
        "comparator_score": 0.25 - difference,
        "difference": difference,
        "interval_90": [low, high],
        "twin_difference": difference,
        "twin_interval_90": [low, high + 0.01],
        "coverage_k0": 0.887,
        "coverage_k3": 0.925,
        "k3_geometry_score": 0.2,
        "k3_pooled_score": 0.25,
        **over,
    }


# ---------------------------------------------------------------------------------------------
# The statement of the outcome
# ---------------------------------------------------------------------------------------------


def test_the_predictive_statement_in_english_is_the_engines_text_and_the_spanish_carries_its_numbers():
    rows = (
        _row(-0.108, -0.232, 0.001),  # the measured one: the interval reaches zero, refuted
        _row(-0.108, -0.232, -0.05, twin_interval_90=[-0.24, -0.01]),  # supported when both runs clear zero
        _row(-0.108, -0.232, -0.05, twin_interval_90=[-0.24, -0.01], coverage_k0=0.80),  # partial
        _row(-0.108, -0.232, 0.001, coverage_k3=None, k3_geometry_score=None, k3_pooled_score=None),
        _row(-0.108, -0.232, 0.001, comparator="xgboost"),
    )
    seen = set()
    for row in rows:
        verdict = criteria.evaluate_predictive(row)
        seen.add(verdict["verdict"])
        engine_text = bf.benchmark._predictive_statement(verdict)
        pair = verdict_texts.render_predictive(verdict)
        assert pair["en"] == engine_text, row
        numbers = re.findall(r"-?\d+\.\d+", engine_text)
        assert numbers and all(n.replace(".", ",") in pair["es"] for n in numbers), row
        assert verdict["comparator"] in pair["es"] and re.search(r"[áéíóúñ]", pair["es"])
        assert "verdict" not in pair["en"].lower() and "veredicto" not in pair["es"].lower()
        both = verdict_texts.bilingual_verdict(PREDICTIVE, verdict)
        assert set(both["statement"]) == {"en", "es"} and both["verdict_label"]["es"]
    assert {"refuted", "supported", "partial"} <= seen, seen
    assert "for xgboost" in verdict_texts.render_predictive(criteria.evaluate_predictive(rows[-1]))["en"]


def test_the_predictive_not_evaluated_reasons_are_in_both_languages():
    skipped = {
        "criterion_id": PREDICTIVE,
        "criterion_digest": "x",
        "arm": IMPUTED,
        "verdict": "not evaluated",
        "reason": "no arm qualified as the comparator, or a difference interval could not be scored",
    }
    out = verdict_texts.bilingual_verdict(PREDICTIVE, skipped)
    assert out["reason"]["es"] and out["verdict_label"]["es"] == "no evaluado"
    skipped_reason = {**skipped, "reason": "the extensions were not run"}
    assert verdict_texts.bilingual_verdict(PREDICTIVE, skipped_reason)["reason"]["es"]
    with pytest.raises(reasons.UnknownReason):
        verdict_texts.bilingual_verdict(PREDICTIVE, {**skipped, "reason": "a new reason"})


def test_the_outcome_in_the_benchmark_is_the_engines_and_names_its_comparator_from_the_artifact(benchmark):
    verdict = benchmark["verdict"]["proposed_methods"][PREDICTIVE]
    assert verdict["criterion_id"] == criteria.PREDICTIVE_KILL["id"]
    assert verdict["criterion_digest"] == criteria.digest(criteria.PREDICTIVE_KILL)
    comparison = benchmark["extensions"]["anchor_predictive"]
    assert verdict["comparator"] == comparison["comparator"]
    assert verdict["difference"] == comparison["difference"]
    assert verdict["comparator"] in verdict["statement"]["en"]
    assert verdict["comparator"] in verdict["statement"]["es"]
    plain = {**verdict, "statement": None}
    assert verdict["statement"]["en"] == bf.benchmark._predictive_statement(plain)
    # the declared outcome is read from the artifact: the engine's own rule applied to the stored figures
    evaluated = criteria.evaluate_predictive({**comparison, "arm": verdict["arm"]})
    assert verdict["verdict"] == evaluated["verdict"]
    assert verdict["verdict"] in verdict_texts._VERDICT_ES


# ---------------------------------------------------------------------------------------------
# The three anchors in the artifacts
# ---------------------------------------------------------------------------------------------


def test_the_three_anchors_score_a_distribution_in_every_protocol_of_the_benchmark(benchmark):
    for protocol in ("random-8020", "dedup-random", "leave-one-site-out"):
        for arm in ANCHORS:
            assert arm in benchmark["protocols"][protocol]["arms"], (protocol, arm)
    grouped = benchmark["protocols"]["leave-one-site-out"]["arms"]
    for arm in ANCHORS:
        row = grouped[arm]
        assert row["supports"]["all"]["distribution"]["coverage_90"] is not None, arm
        assert row["supports"]["all"]["distribution"]["crps_ln"] is not None, arm
        answered = [b for b, v in row["predictions"].items() if v is not None]
        assert answered and set(row["intervals_90_m"]) == set(answered), arm


def test_every_models_file_carries_the_predictive_object_and_the_interval_fixtures_of_the_three_anchors(
    model_files,
):
    for scope, payload in model_files.items():
        fixtures = payload["fixtures"]
        n = len(fixtures["inputs"])
        assert fixtures["no_absolute_geometry"], scope
        for arm in ANCHORS:
            predictive = payload["arms"][arm]["predictive"]
            assert set(predictive) == {"tau2", "sig2", "n_sites", "n_rows", "imputed_var"}, (scope, arm)
            assert predictive["n_rows"] > predictive["n_sites"] > 1
            assert (predictive["imputed_var"] > 0) == (arm == IMPUTED), (scope, arm)
            intervals = fixtures["expected_interval_90_m"][arm]
            assert len(intervals) == n
            for value, interval in zip(fixtures["expected"][arm], intervals):
                assert (value is None) == (interval is None), (scope, arm)
                if value is not None:
                    low, high = interval
                    assert 0 < low <= value <= high * (1 + 1e-12), (scope, arm, value, interval)


def test_the_portable_interval_reader_reproduces_every_fixture_interval(model_files):
    """The reference reader on the committed document and site means gives the committed interval (1e-12
    relative: the bake wrote the reader's own value, and a reread through JSON changes no bit)."""
    for scope, payload in model_files.items():
        fixtures = payload["fixtures"]
        missing = set(fixtures["no_absolute_geometry"])
        for arm in ANCHORS:
            document = payload["arms"][arm]
            means = fixtures["imputed_site_means" if arm == IMPUTED else "anchor_site_means"]
            for row, want in zip(fixtures["inputs"], fixtures["expected_interval_90_m"][arm]):
                got, _ = bf.predict_portable_interval(
                    document, row["features"], site_mean=means.get(row["site"]), site=row["site"],
                    diameter_imputed=arm == IMPUTED and row["blast_id"] in missing,
                )
                if want is None:
                    assert got is None
                    continue
                assert got is not None and all(abs(g - w) <= 1e-12 * abs(w) for g, w in zip(got, want)), (
                    scope,
                    arm,
                )


def test_the_baked_anchor_intervals_equal_the_fitted_arms_grouped_interval_to_a_relative_1e_9(model_files):
    """Refit the three anchors on the corpus and compare the fitted arm's own interval, the sites' blasts
    predicted together with the measured size withheld, with the interval the bake stored (the portable
    reader's)."""
    import dataclasses

    from pipeline.stages import models

    payload = model_files["corpus"]
    blasts = models._fixture_blasts()
    assert [b.blast_id for b in blasts] == [r["blast_id"] for r in payload["fixtures"]["inputs"]]
    corpus = list(bf.load_training_corpus())
    factories = bf.benchmark.default_arms()
    checked = 0
    for name in ANCHORS:
        arm = factories[name]().fit(corpus)
        by_site: dict[str, list[int]] = {}
        for i, b in enumerate(blasts):
            by_site.setdefault(b.site, []).append(i)
        for indices in by_site.values():
            stripped = [dataclasses.replace(blasts[i], x50_m=None) for i in indices]
            for i, prediction in zip(indices, arm.predict(stripped)):
                want = payload["fixtures"]["expected_interval_90_m"][name][i]
                if prediction.interval_90_m is None:
                    assert want is None, (name, blasts[i].blast_id)
                    continue
                assert want is not None, (name, blasts[i].blast_id)
                for got, stored in zip(prediction.interval_90_m, want):
                    assert abs(got - stored) <= 1e-9 * abs(stored), (name, blasts[i].blast_id, got, stored)
                checked += 1
    assert checked > 250


def test_the_interval_fixture_is_built_by_the_portable_reader_and_a_mismatch_with_the_fitted_arm_stops_the_bake():  # noqa: E501
    from pipeline.stages import models

    corpus = list(bf.load_training_corpus())
    arm = bf.benchmark.default_arms()["shrunk-anchor-transfer"]().fit(corpus)
    document = bf.export_arm(arm)
    assert set(document["predictive"]) == {"tau2", "sig2", "n_sites", "n_rows", "imputed_var"}
    blasts = [b for b in models._fixture_blasts() if b.site == "Murgul"]
    grouped = models._grouped_predictions(arm, blasts)
    fixtures = {
        "inputs": [{"features": list(b.features())} for b in blasts],
        "anchor_site_means": models._anchor_site_means(blasts),
    }
    good = models._predictive_intervals("shrunk-anchor-transfer", document, grouped, blasts, fixtures)
    assert all(g is not None for g in good)
    predictive = document["predictive"]
    wrong = {**document, "predictive": {**predictive, "sig2": predictive["sig2"] * 2.0}}
    with pytest.raises(AssertionError, match="differs from the fitted arm"):
        models._predictive_intervals("shrunk-anchor-transfer", wrong, grouped, blasts, fixtures)


def test_the_median_of_the_predictive_is_the_point_and_a_measured_size_never_reaches_an_interval(model_files):
    """The interval is built from the inputs alone: the fixtures are made with the measured size withheld, so
    withholding it again changes nothing, and the document has no field that holds a measurement."""
    payload = model_files["corpus"]
    for arm in ANCHORS:
        document = payload["arms"][arm]
        assert not any("x50" in key and key != "plausible_x50_m" for key in document["predictive"])
        measured = {round(b.x50_m, 6) for b in bf.load_training_corpus() if b.x50_m}
        values = [v for v in document["predictive"].values() if isinstance(v, (int, float))]
        assert not any(round(v, 6) in measured for v in values)
    miami = [b for b in bf.load_training_corpus() if b.site == "Miami"][:3]
    document = payload["arms"][IMPUTED]
    means = payload["fixtures"]["imputed_site_means"]["Miami"]
    for blast in miami:
        a, _ = bf.predict_portable_interval(document, blast, site_mean=means, site="Miami")
        import dataclasses

        b, _ = bf.predict_portable_interval(
            document, dataclasses.replace(blast, x50_m=None), site_mean=means, site="Miami"
        )
        assert a == b and a is not None
        point, _ = bf.predict_portable(document, blast, site_mean=means, site="Miami")
        low, high = a
        assert low < point <= high
        assert math.isclose(high, blast.XB_m, rel_tol=1e-12) or high <= blast.XB_m


def test_the_anchor_interval_fixtures_are_made_from_inputs_alone_a_measured_size_never_reaches_an_interval(
    monkeypatch,
):
    """The arm sees every blast with its measured size withheld, and the portable reader is handed only the
    feature row of the fixture, never a blast record that could carry a measurement."""
    from pipeline.stages import models

    seen: list[object] = []

    class Recorder:
        def predict(self, blasts):
            seen.extend(b.x50_m for b in blasts)
            return [bf.Prediction(method="recorder", blast_id=b.blast_id, x50_m=1.0) for b in blasts]

    everything = list(bf.load_training_corpus())
    assert any(b.x50_m is not None for b in everything)
    models._grouped_predictions(Recorder(), everything)
    assert len(seen) == len(everything) and all(size is None for size in seen), (
        "a measured size reached the arm"
    )

    corpus = everything
    arm = bf.benchmark.default_arms()[IMPUTED]().fit(corpus)
    document = bf.export_arm(arm)
    blasts = [b for b in models._fixture_blasts() if b.site == "Miami"]
    grouped = models._grouped_predictions(arm, blasts)
    fixtures = {
        "inputs": [{"features": list(b.features())} for b in blasts],
        "imputed_site_means": models._imputed_site_means(arm, blasts),
    }
    handed: list[object] = []
    real = bf.predict_portable_interval

    def recording(doc, features, **kwargs):
        handed.append(features)
        return real(doc, features, **kwargs)

    monkeypatch.setattr(bf, "predict_portable_interval", recording)
    models._predictive_intervals(IMPUTED, document, grouped, blasts, fixtures)
    assert len(handed) == len(blasts)
    assert all(isinstance(h, list) and not isinstance(h, bf.Blast) for h in handed), (
        "a measured size reached an interval"
    )


def test_every_case_carries_the_anchor_intervals(cases):
    for name, case in cases.items():
        for arm in ANCHORS:
            for blast, cell in case["predictions"][arm].items():
                if cell["x50_m"] is not None:
                    low, high = cell["interval_90_m"]
                    assert 0.0 < low <= cell["x50_m"] <= high, (name, arm, blast)
                else:
                    assert cell["interval_90_m"] is None


# ---------------------------------------------------------------------------------------------
# No point moved
# ---------------------------------------------------------------------------------------------


def test_no_point_prediction_of_any_arm_moved_from_engine_0_7_0_to_a_relative_1e_10(model_files):
    frozen = _load(FROZEN)
    assert frozen["engine"] .startswith("0.07.")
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
