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

__all__ = ["bilingual_verdict", "render_pooled", "render_residual"]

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

_ROW_SET_ES = {"all": "todas", "geometry": "con geometría"}

TIE_FINDING_ES = "la respuesta dentro del sitio no se aprende con diez sitios"
_FAMILY = "Kuznetsov-family"
_BEST_ES = "el mejor brazo de la familia Kuznetsov"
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
    "KeyError: 'the transfer arm or the k-shot curve was not run'": (
        "no se calcularon el brazo de transferencia o la curva con k voladuras reveladas"
    ),
}


def _es(number: float, digits: int = 3) -> str:
    return f"{number:.{digits}f}".replace(".", ",")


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
        f"{_es(c['k3_gain']['transfer_k0_median_site_mae_log'])} del brazo de transferencia sin ninguna, una "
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
        es.append(
            f"En el conjunto de filas {_ROW_SET_ES.get(name, name)} obtiene {_es(row['score'])} frente a "
            f"{_es(row['best_family_score'])} de {row['best_family_arm']}, una diferencia de "
            f"{_es(row['difference'])} (intervalo de 95 por ciento de {_es(low)} a {_es(high)}): "
            f"{reading['es']}."
        )
    if v["finding"]:
        en.append(f"Finding: {v['finding']}.")
        es.append(f"Hallazgo: {TIE_FINDING_ES}.")
    return reasons.pair(" ".join(en), " ".join(es))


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
    else:
        raise reasons.UnknownReason(f"no bilingual text for the proposed method {name!r}")
    return out
