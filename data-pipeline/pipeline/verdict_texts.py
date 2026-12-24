"""The bilingual texts of the two proposed methods' verdicts (engine 0.5.0, ``verdict["proposed_methods"]``).

The engine decides each verdict from its declared, hash-pinned criterion and writes English sentences around
the numbers. The product ships both languages, so every sentence is rendered here from the structured fields
the engine returns, in English and in Spanish, with the same numbers. The English is the engine's own text: a
test (``tests/test_engine_0_5.py``) asserts that the English rendered here equals the engine's ``statement``
and ``reading``, so a change of wording in a new engine version fails there instead of drifting silently. A
``reason`` the engine writes for a verdict it could not evaluate is matched here, and an unknown one stops the
bake like every other engine reason.
"""

from __future__ import annotations

from typing import Any

from . import reasons

__all__ = [
    "bilingual_verdict",
    "render_anchor",
    "render_calibration",
    "render_imputed",
    "render_pooled",
    "render_predictive",
    "render_residual",
    "render_scale_free",
]

#: The finding the residual criterion reports on a refutation with an interval through zero.
TIE_FINDING = "the within-site response is not learnable from ten sites"

_VERDICT_ES = {
    "supported": "respaldado",
    "partial": "parcial",
    "refuted": "refutado",
    "not refuted": "no refutado",
    "depends on the row set": "depende del conjunto de filas",
    "not evaluated": "no evaluado",
}

_ROW_SET_ES = {"all": "todas las voladuras", "geometry": "las voladuras con geometría"}

TIE_FINDING_ES = "la respuesta dentro del sitio no se aprende con diez sitios"
_FAMILY = "Kuznetsov-family"
_BEST_ES = "el mejor predictor de la familia Kuznetsov"
_READINGS: dict[str, str] = {
    f"{TIE_FINDING}: the interval of the difference includes zero": (
        f"{TIE_FINDING_ES}: el intervalo de la diferencia incluye el cero"
    ),
    f"the margin over the best {_FAMILY} arm is met": f"se cumple el margen sobre {_BEST_ES}",
    f"worse than the best {_FAMILY} arm, the interval of the difference is below zero": (
        f"peor que {_BEST_ES}, el intervalo de la diferencia queda bajo cero"
    ),
    f"better than the best {_FAMILY} arm by less than the margin, interval above zero": (
        f"mejor que {_BEST_ES} por menos del margen, el intervalo queda sobre cero"
    ),
}

#: The reasons of a verdict that was not evaluated, as the engine writes them when a run skips the extensions
#: (the bake always runs them). An engine text not listed here stops the bake.
_NOT_EVALUATED: dict[str, str] = {
    "the extensions were not run": "no se calcularon las extensiones",
    "the comparison could not be scored": "no se pudo puntuar la comparación",
    "no arm qualified as the comparator, or a difference interval could not be scored": (
        "ningún predictor cumplió las condiciones del comparador, o no se pudo puntuar el intervalo de la "
        "diferencia"
    ),
    "the extensions were not run, or no arm answered every blast": (
        "no se calcularon las extensiones, o ningún predictor respondió a todas las voladuras"
    ),
    "KeyError: 'the transfer arm or the k-shot curve was not run'": (
        "no se calcularon el predictor de transferencia o la curva con k voladuras reveladas"
    ),
}


def _es(number: float, digits: int = 3) -> str:
    return f"{number:.{digits}f}".replace(".", ",")


#: The verdict words in the feminine, for a sentence whose subject is "el ancla" or "la calibración".
_VERDICT_ES_F = {"supported": "respaldada", "partial": "parcial", "refuted": "refutada"}
#: The same in the masculine, for "el predictivo".
_VERDICT_ES_M = {"supported": "respaldado", "partial": "parcial", "refuted": "refutado"}


def _verdict_pair(verdict: str) -> reasons.Reason:
    if verdict not in _VERDICT_ES:
        raise reasons.UnknownReason(f"the engine produced a verdict the catalogue does not know: {verdict!r}")
    return reasons.pair(verdict, _VERDICT_ES[verdict])


def render_pooled(v: dict[str, Any]) -> reasons.Reason:
    """The statement of the partially pooled rock factor's verdict, in both languages."""
    c = v["clauses"]
    word = _verdict_pair(v["verdict"])
    en = (
        f"The partially pooled rock factor is {word['en']} by its declared criterion. At zero revealed "
        f"blasts it scores {c['k0_score']['value']:.3f} against a floor of {c['k0_score']['floor']:.3f}, "
        f"and its 90 percent intervals cover {c['coverage_90']['value']:.3f} of the held-out blasts "
        f"(floor {c['coverage_90']['floor']:.2f}). At three revealed blasts the median site's absolute log "
        f"error is {c['k3_gain']['k3_median_site_mae_log']:.3f} against "
        f"{c['k3_gain']['transfer_k0_median_site_mae_log']:.3f} for the transfer arm with none, a gain of "
        f"{c['k3_gain']['value']:.3f} (needed {c['k3_gain']['floor']:.2f})."
    )
    es = (
        f"El factor de roca parcialmente agrupado queda {word['es']} según su criterio declarado. Con cero "
        f"voladuras reveladas obtiene {_es(c['k0_score']['value'])} frente a un piso de "
        f"{_es(c['k0_score']['floor'])}, y sus intervalos de 90 por ciento cubren "
        f"{_es(c['coverage_90']['value'])} de las voladuras reservadas "
        f"(piso {_es(c['coverage_90']['floor'], 2)}). "
        f"Con tres voladuras reveladas el error logarítmico absoluto del sitio mediano es "
        f"{_es(c['k3_gain']['k3_median_site_mae_log'])} frente a "
        f"{_es(c['k3_gain']['transfer_k0_median_site_mae_log'])} del predictor de transferencia sin ninguna, una "
        f"ganancia de {_es(c['k3_gain']['value'])} (se necesitaba {_es(c['k3_gain']['floor'], 2)})."
    )
    if v["verdict"] == "partial":
        en += (
            " The intervals are calibrated and the point score holds, but three blasts did not "
            "measurably help."
        )
        es += (
            " Los intervalos están calibrados y el puntaje puntual se sostiene, pero tres voladuras no "
            "ayudaron de forma medible."
        )
    return reasons.pair(en, es)


def _reading(text: str) -> reasons.Reason:
    if text not in _READINGS:
        raise reasons.UnknownReason(f"the engine produced a reading the catalogue does not know: {text!r}")
    return reasons.pair(text, _READINGS[text])


def render_residual(v: dict[str, Any]) -> reasons.Reason:
    """The statement of the site-centred residual learner's verdict, in both languages."""
    word = _verdict_pair(v["verdict"])
    en = [f"The site-centred residual learner is {word['en']} by its declared criterion."]
    es = [f"El aprendiz de residuo centrado por sitio queda {word['es']} según su criterio declarado."]
    for name, row in v["supports"].items():
        if not row.get("evaluated"):
            continue
        low, high = row["interval_95"]
        reading = _reading(row["reading"])
        en.append(
            f"On the {name} row set it scores {row['score']:.3f} against {row['best_family_score']:.3f} "
            f"for {row['best_family_arm']}, a difference of {row['difference']:.3f} "
            f"(95 percent interval {low:.3f} to {high:.3f}): {reading['en']}."
        )
        # The finding closes the statement, so a reading that repeats it keeps only what the interval says.
        said = reading["es"].removeprefix(f"{TIE_FINDING_ES}: ") if v["finding"] else reading["es"]
        es.append(
            f"Sobre {_ROW_SET_ES.get(name, name)} obtiene {_es(row['score'])} frente a "
            f"{_es(row['best_family_score'])} de {row['best_family_arm']}, una diferencia de "
            f"{_es(row['difference'])} (intervalo de 95 por ciento de {_es(low)} a {_es(high)}): "
            f"{said}."
        )
    if v["finding"]:
        en.append(f"Finding: {v['finding']}.")
        es.append(f"Hallazgo: {TIE_FINDING_ES}.")
    return reasons.pair(" ".join(en), " ".join(es))


#: The names of the two shrunk-anchor arms (engine 0.6.0), as the engine writes them, with their Spanish.
_ANCHOR_NAMES: dict[str, tuple[str, str]] = {
    "shrunk-anchor": (
        "The shrunk Kuznetsov anchor with the site's published rock factor",
        "El ancla de Kuznetsov contraída con el factor de roca publicado del sitio",
    ),
    "shrunk-anchor-transfer": (
        "The shrunk Kuznetsov anchor with the rock factor predicted from Young's modulus",
        "El ancla de Kuznetsov contraída con el factor de roca predicho desde el módulo de Young",
    ),
}


def render_anchor(v: dict[str, Any]) -> reasons.Reason:
    """The statement of one shrunk-anchor arm's verdict, in both languages."""
    if v["arm"] not in _ANCHOR_NAMES:
        raise reasons.UnknownReason(
            f"the engine produced an anchor arm the catalogue does not know: {v['arm']!r}"
        )
    name_en, name_es = _ANCHOR_NAMES[v["arm"]]
    word = _verdict_pair(v["verdict"])
    low, high = v["interval_90"]
    en = (
        f"{name_en} is {word['en']} by its criterion, declared after the exploration that found it. On the "
        f"blasts with resolvable geometry it scores {v['score']:.3f} against {v['comparator_score']:.3f} for "
        f"{v['comparator']}, a difference of {v['difference']:.3f} (90 percent site-resampled interval "
        f"{low:.3f} to {high:.3f}; needed 0.05 and an interval above zero)."
    )
    es = (
        f"{name_es} queda {_VERDICT_ES_F[v['verdict']]} según su criterio, declarado después de la "
        f"exploración que la encontró. "
        f"En las voladuras con geometría resoluble obtiene {_es(v['score'])} frente a "
        f"{_es(v['comparator_score'])} de {v['comparator']}, una diferencia de {_es(v['difference'])} "
        f"(intervalo de 90 por ciento por remuestreo de sitios de {_es(low)} a {_es(high)}; se necesitaba "
        f"0,05 y un intervalo sobre cero)."
    )
    return reasons.pair(en, es)


def render_scale_free(v: dict[str, Any]) -> reasons.Reason:
    """The statement of the scale-free anchor's verdict, in both languages. The comparator is the arm the
    engine chose and wrote into the verdict; it is named from there, never fixed here."""
    word = _verdict_pair(v["verdict"])
    low, high = v["interval_90"]

    def mae(value: float | None, spanish: bool) -> str:
        if value is None:
            return "no puntuado" if spanish else "not scored"
        return _es(value) if spanish else f"{value:.3f}"

    en = (
        f"The scale-free Kuznetsov anchor is {word['en']} by its criterion, declared after the exploration "
        f"that found it. Over all {v['n_blasts_compared']} blasts it scores {v['score']:.3f} against "
        f"{v['comparator_score']:.3f} for {v['comparator']}, the best arm that answers every blast, a "
        f"difference of {v['difference']:.3f} (90 percent site-resampled interval {low:.3f} to {high:.3f}; "
        f"needed 0.05 and an interval above zero). On the {v['n_no_geometry']} blasts without absolute "
        f"geometry its mean absolute log error is {mae(v['no_geometry_mae_log'], False)} against "
        f"{mae(v['comparator_no_geometry_mae_log'], False)} for {v['comparator']} (needed lower)."
    )
    es = (
        f"El ancla de Kuznetsov sin escala queda {_VERDICT_ES_F[v['verdict']]} según su criterio, declarado "
        f"después de la exploración que la encontró. Sobre las {v['n_blasts_compared']} voladuras obtiene "
        f"{_es(v['score'])} frente a {_es(v['comparator_score'])} de {v['comparator']}, el mejor predictor "
        f"que responde a todas las voladuras, una diferencia de {_es(v['difference'])} (intervalo de 90 por "
        f"ciento por remuestreo de sitios de {_es(low)} a {_es(high)}; se necesitaba 0,05 y un intervalo "
        f"sobre cero). En las {v['n_no_geometry']} voladuras sin geometría absoluta su error logarítmico "
        f"absoluto medio es {mae(v['no_geometry_mae_log'], True)} frente a "
        f"{mae(v['comparator_no_geometry_mae_log'], True)} de {v['comparator']} (se necesitaba menor)."
    )
    return reasons.pair(en, es)


def render_imputed(v: dict[str, Any]) -> reasons.Reason:
    """The statement of the imputed-diameter anchor's verdict, in both languages. The comparator is the arm
    the engine chose and wrote into the verdict, and the scale-free score is the one it measured on the same
    blasts; both are read from the verdict, never fixed here."""
    word = _verdict_pair(v["verdict"])
    low, high = v["interval_90"]
    twin = v.get("twin_interval_90")
    sf = v.get("scale_free_score")
    n = v.get("n_no_geometry") or 0
    capped = v.get("n_no_geometry_capped") or 0
    en = [
        f"The shrunk Kuznetsov anchor with an imputed hole diameter is {word['en']} by its criterion, "
        f"declared after the exploration that found it. Over all {v['n_blasts_compared']} blasts it scores "
        f"{v['score']:.3f} against {v['comparator_score']:.3f} for {v['comparator']}, the best arm that "
        f"answers every blast and is not a method of this package, a difference of {v['difference']:.3f} "
        f"(90 percent site-resampled interval {low:.3f} to {high:.3f}; needed 0.05 and an interval "
        "above zero)."
    ]
    es = [
        "El ancla de Kuznetsov contraída con diámetro de barreno imputado queda "
        f"{_VERDICT_ES_F[v['verdict']]} "
        f"según su criterio, declarado después de la exploración que la encontró. Sobre las "
        f"{v['n_blasts_compared']} voladuras obtiene {_es(v['score'])} frente a {_es(v['comparator_score'])} "
        "de "
        f"{v['comparator']}, el mejor predictor que responde a todas las voladuras y no es un método de este "
        f"paquete, una diferencia de {_es(v['difference'])} (intervalo de 90 por ciento por remuestreo de "
        f"sitios de {_es(low)} a {_es(high)}; se necesitaba 0,05 y un intervalo sobre cero)."
    ]
    if twin is None:
        en.append("The twin-excluded run could not be scored.")
        es.append("No se pudo puntuar la corrida sin el gemelo.")
    else:
        en.append(
            f"In the twin-excluded run, with the twin of each held-out site removed from training, the "
            f"difference is {v['twin_difference']:.3f} (interval {twin[0]:.3f} to {twin[1]:.3f}; needed "
            "above zero)."
        )
        es.append(
            f"En la corrida sin el gemelo, con el gemelo de cada sitio reservado retirado del entrenamiento, "
            f"la diferencia es {_es(v['twin_difference'])} (intervalo de {_es(twin[0])} a {_es(twin[1])}; "
            "se necesitaba sobre cero)."
        )
    if sf is None:
        en.append("The scale-free anchor did not answer the same blasts, so that clause is not evaluated.")
        es.append(
            "El ancla de Kuznetsov sin escala no respondió a las mismas voladuras, "
            "así que esa cláusula no se evalúa."
        )
    else:
        en.append(
            f"The scale-free anchor scores {sf:.3f} on the same blasts; this arm needs a score not below it."
        )
        es.append(
            f"El ancla de Kuznetsov sin escala obtiene {_es(sf)} sobre las mismas voladuras; este predictor "
            "necesita un puntaje no inferior."
        )
    if n:
        tail_en = (
            ", so for them the prediction is the in-situ block size and not a fitted level"
            if capped == n
            else ""
        )
        tail_es = (
            ", así que para ellas la predicción es el tamaño de bloque in situ y no un nivel ajustado"
            if capped == n
            else ""
        )
        en.append(
            f"The {n} blasts without absolute geometry take the imputed diameter, and {capped} of them are "
            f"answered by the cap at the in-situ block size{tail_en}."
        )
        es.append(
            f"Las {n} voladuras sin geometría absoluta toman el diámetro imputado, y {capped} de ellas las "
            f"responde el tope en el tamaño de bloque in situ{tail_es}."
        )
    return reasons.pair(" ".join(en), " ".join(es))


def render_predictive(v: dict[str, Any]) -> reasons.Reason:
    """The statement of the censored predictive's verdict (engine 0.8.0), in both languages. The comparator is
    the arm the engine chose by its declared rule and wrote into the verdict; every figure is read from the
    verdict, never fixed here. The English equals the engine's own statement word for word."""
    word = _verdict_pair(v["verdict"])
    low, high = v["interval_90"]
    twin = v["twin_interval_90"]
    c = v["clauses"]

    def at(value: float | None, spanish: bool = False) -> str:
        if value is None:
            return "no puntuado" if spanish else "not scored"
        return _es(value) if spanish else f"{value:.3f}"

    crps = c["crps_margin_and_interval_both_runs"]["floor"]
    cov = c["coverage_floor_k0_and_k3"]["floor"]
    below = c["below_pooled_at_k3"]["floor"]
    en = " ".join(
        [
            f"The censored predictive of the shrunk anchor with an imputed hole diameter is {word['en']} by "
            f"its criterion, declared after the exploration that found it. Over all {v['n_blasts_compared']} "
            f"blasts its mean continuous ranked probability score of ln x50 is {v['score']:.3f} against "
            f"{v['comparator_score']:.3f} for {v['comparator']}, the arm with the lowest such score among "
            "those "
            "that answer every blast with a distribution and are not methods of this package: a difference "
            "of "
            f"{v['difference']:.3f} (90 percent site-resampled interval {low:.3f} to {high:.3f}; needed "
            f"{crps:.2f} lower and an interval below zero). In the "
            f"twin-excluded run the difference is {v['twin_difference']:.3f} (interval {twin[0]:.3f} to "
            f"{twin[1]:.3f}).",
            f"Its 90 percent intervals cover {at(v['coverage_k0'])} of the blasts at zero revealed blasts "
            "and "
            f"{at(v['coverage_k3'])} at three (needed {cov:.2f} at both).",
            f"On the blasts with resolvable geometry at three revealed blasts its score is "
            f"{at(v['k3_geometry_score'])} against {at(v['k3_pooled_score'])} for the pooled rock factor "
            "under "
            f"the same draws (needed "
            f"{below:.2f} lower).",
        ]
    )
    es = " ".join(
        [
            "El predictivo censurado del ancla de Kuznetsov contraída con diámetro de barreno imputado "
            "queda "
            f"{_VERDICT_ES_M[v['verdict']]} según su criterio, declarado "
            f"después de la exploración que lo encontró. Sobre las {v['n_blasts_compared']} voladuras, su "
            f"puntaje medio de probabilidad ordenada continua de ln x50 es {_es(v['score'])} frente a "
            f"{_es(v['comparator_score'])} de {v['comparator']}, el predictor con el menor puntaje entre los "
            "que "
            f"responden a todas las voladuras con una distribución y no son métodos de este paquete: una "
            f"diferencia de {_es(v['difference'])} (intervalo de 90 por ciento por remuestreo de sitios de "
            f"{_es(low)} a {_es(high)}; se necesitaba {_es(crps, 2)} menos y un intervalo bajo cero). En la "
            f"corrida sin el gemelo la diferencia es {_es(v['twin_difference'])} (intervalo de "
            f"{_es(twin[0])} a "
            f"{_es(twin[1])}).",
            f"Sus intervalos de 90 por ciento cubren {at(v['coverage_k0'], True)} de las voladuras con cero "
            f"voladuras reveladas y {at(v['coverage_k3'], True)} con tres (se necesitaba {_es(cov, 2)} en "
            "ambos "
            f"casos).",
            f"Sobre las voladuras con geometría resoluble y tres reveladas, su puntaje es "
            f"{at(v['k3_geometry_score'], True)} frente a {at(v['k3_pooled_score'], True)} del factor de "
            "roca "
            f"agrupado con los mismos sorteos (se necesitaba {_es(below, 2)} menos).",
        ]
    )
    return reasons.pair(en, es)


def render_calibration(v: dict[str, Any]) -> reasons.Reason:
    """The statement of the calibration's verdict (a new mine's first blasts), in both languages."""
    word = _verdict_pair(v["verdict"])

    def at3(value: float | None, spanish: bool) -> str:
        if value is None:
            return "no puntuado" if spanish else "not scored"
        return _es(value) if spanish else f"{value:.3f}"

    gains = v["gains_over_comparator"]
    gains_en = ", ".join(f"{g:.3f} at {k}" for k, g in gains.items()) or "none scored"
    gains_es = ", ".join(f"{_es(g)} con {k}" for k, g in gains.items()) or "ninguna puntuada"
    en = (
        f"The calibration of the shrunk anchor by a new mine's first blasts is {word['en']} by its "
        f"criterion, declared after the exploration that found it. With three blasts revealed, the median "
        f"site's mean absolute log error is {at3(v['k3_anchor_median_site_mae_log'], False)}, against "
        f"{at3(v['k3_comparator_median_site_mae_log'], False)} for the rock factor back-solved from those "
        f"blasts (needed 0.03 lower) and {at3(v['k3_pooled_median_site_mae_log'], False)} for the pooled "
        f"rock factor. Gain over the back-solved factor by revealed count: {gains_en}."
    )
    es = (
        f"La calibración del ancla contraída con las primeras voladuras de una mina nueva queda "
        f"{_VERDICT_ES_F[v['verdict']]} según su criterio, declarado después de la exploración que la "
        f"encontró. Con tres voladuras reveladas, el error logarítmico absoluto medio del sitio mediano es "
        f"{at3(v['k3_anchor_median_site_mae_log'], True)}, frente a "
        f"{at3(v['k3_comparator_median_site_mae_log'], True)} del factor de roca despejado de esas voladuras "
        f"(se necesitaba 0,03 menos) y {at3(v['k3_pooled_median_site_mae_log'], True)} del factor de roca "
        f"agrupado. Ganancia sobre el factor despejado según las voladuras reveladas: {gains_es}."
    )
    return reasons.pair(en, es)


def bilingual_verdict(name: str, v: dict[str, Any]) -> dict[str, Any]:
    """One proposed method's engine verdict, every sentence in both languages (the rest of it kept)."""
    out = dict(v)
    out["verdict_label"] = _verdict_pair(v["verdict"])
    if v["verdict"] == "not evaluated":
        reason = v.get("reason")
        if reason not in _NOT_EVALUATED:
            raise reasons.UnknownReason(
                f"the engine could not evaluate {name}, with a reason the catalogue does not know: {reason!r}"
            )
        out["reason"] = reasons.pair(reason, _NOT_EVALUATED[reason])
        return out
    if name == "pooled-rock-factor":
        out["statement"] = render_pooled(v)
    elif name == "site-centred-residual":
        out["statement"] = render_residual(v)
        out["supports"] = {
            key: {**row, "reading": _reading(row["reading"])} if row.get("evaluated") else row
            for key, row in v["supports"].items()
        }
        if v["finding"]:
            out["finding"] = reasons.pair(v["finding"], TIE_FINDING_ES)
    elif name in _ANCHOR_NAMES:
        out["statement"] = render_anchor(v)
    elif name == "scale-free-anchor":
        out["statement"] = render_scale_free(v)
    elif name == "shrunk-anchor-imputed":
        out["statement"] = render_imputed(v)
    elif name == "anchor-predictive":
        out["statement"] = render_predictive(v)
    elif name == "shrunk-anchor-calibration":
        out["statement"] = render_calibration(v)
    else:
        raise reasons.UnknownReason(f"no bilingual text for the proposed method {name!r}")
    return out
