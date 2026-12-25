"""The whole size curve of the next blast of a mine that has measured a few: what the browser needs and what
the declared test found.

The engine (``blastfrag.predict_curve``, 0.14.0) takes the mean size of the mine hypotheses and gives it one
spread above and one under it, each drawn from the mean of other mines (61 above, 55 under) towards the curves
the mine measured. A reader's mine is in no artifact, so the App computes it in the browser
(``frontend/src/engine/sizeCurve.ts``). This stage writes what that port reads and what holds it to the
engine:

* ``shape``: the four moments of each spread, the shares a curve is read at and the ends of what is read;
* ``usual``: the ratios that fill a length of the pattern nobody wrote down;
* ``test``: the declared test's figures and outcomes (``blastfrag.curve-test/v1``), copied, and apart from
  them the same scores by group, computed after it;
* ``fixtures``: predictions of the engine, inputs and answers, which the port must reproduce.

The prior is the one of ``mine_hypotheses`` and is not written twice. The product computes no score of the
method.
"""

from __future__ import annotations

from typing import Any

import blastfrag as bf
from blastfrag.partial import USUAL
from blastfrag.sizecurve import _READ, COARSE, FINE, SHARES

from .mine_hypotheses import _COUNTED, _PHOTOGRAPHS

__all__ = ["DOCUMENT_SCHEMA", "document", "fixtures"]

DOCUMENT_SCHEMA = "fragmenta.size-curve/v1"
_KEYS = ("burden_m", "spacing_m", "bench_height_m", "powder_factor_kg_m3", "hole_diameter_mm", "stemming_m")
#: The chance that these shares pass these sizes, in metres, is compared.
_CHANCES = ((0.2, 0.15), (0.5, 0.4), (0.8, 0.6), (0.8, 0.8), (0.9, 1.2))


def _design(*values: float | None) -> dict[str, float | None]:
    row = dict(zip(_KEYS, (*values, None, None)[:6], strict=True))
    return {**row, "in_situ_block_m": None, "E_GPa": None}


def _granite(curves: tuple[tuple[float, ...], ...]) -> dict[str, Any]:
    """The worked example: a pit in granite in Ghana, whose crusher takes 80 cm; every number is invented."""
    pattern, hole = (5.0, 5.8, 10.0), (165.0, 4.0)
    return {
        "deposit": "crystalline",
        "country": "Ghana",
        "size_class": _PHOTOGRAPHS,
        "measured": [
            {
                **_design(*pattern, q, *hole),
                "curve": [list(p) for p in zip((0.2, 0.5, 0.8), curve, strict=True)],
            }
            for q, curve in zip((0.62, 0.66, 0.70), curves, strict=False)
        ],
        "plan": _design(*pattern, 0.80, *hole),
    }


def _cases() -> list[tuple[str, dict[str, Any]]]:
    """The fixtures' inputs: the two examples of this reading first, then one per branch."""
    alike = ((0.17, 0.42, 0.80), (0.16, 0.40, 0.76), (0.15, 0.39, 0.73))
    differ = ((0.24, 0.44, 0.71), (0.09, 0.31, 0.92), (0.17, 0.52, 1.10))
    whole = [
        (0.10, 0.06),
        (0.25, 0.14),
        (0.40, 0.24),
        (0.50, 0.31),
        (0.60, 0.40),
        (0.75, 0.55),
        (0.95, 0.98),
        (1.0, 1.40),
    ]
    coarse = [(0.50, 0.28), (0.80, 0.61), (0.99, 1.50)]
    around = [(0.30, 0.20), (0.62, 0.37)]
    return [
        ("curves-alike", _granite(alike)),
        ("curves-that-differ", _granite(differ)),
        ("nothing-measured", {**_granite(()), "measured": []}),
        (
            "two-lengths-nobody-wrote-down",
            {
                "deposit": "clastic",
                "country": "Indonesia",
                "size_class": _PHOTOGRAPHS,
                "measured": [
                    {
                        **_design(None, 9.0, None, 0.21, 200.0),
                        "curve": [[0.2, 0.09], [0.5, 0.30], [0.8, 0.72]],
                    },
                    {
                        **_design(8.0, 9.0, None, 0.24, 200.0),
                        "curve": [[0.2, 0.07], [0.5, 0.26], [0.8, 0.60]],
                    },
                ],
                "plan": _design(None, None, None, 0.28, 200.0),
            },
        ),
        (
            "one-side-of-a-curve",
            {
                "deposit": "carbonate",
                "country": None,
                "size_class": _PHOTOGRAPHS,
                "measured": [
                    {**_design(3.0, 3.5, 10.0, 0.45), "curve": [list(p) for p in whole]},
                    {**_design(3.0, 3.5, 10.0, 0.50), "curve": [list(p) for p in coarse]},
                    {**_design(3.0, 3.5, 10.0, 0.48), "curve": [list(p) for p in around]},
                ],
                "plan": _design(3.0, 3.5, 10.0, 0.60),
            },
        ),
        (
            "fines-counted-of-no-family",
            {
                "deposit": None,
                "country": "Sweden",
                "size_class": _COUNTED,
                "measured": [
                    {**_design(3.0, 3.6, 14.0, 0.62, 90.0), "curve": [[0.2, 0.04], [0.5, 0.21], [0.8, 0.47]]}
                ],
                "plan": _design(3.0, 3.6, 14.0, 0.75, 90.0),
            },
        ),
    ]


def _answer(case: dict[str, Any], model: bf.MineHypotheses) -> tuple[bf.CurvePrediction, list[list[str]]]:
    """The engine's answer, and what it filled in each measured blast and in the plan, last."""
    designs = [
        {
            "blast_id": str(i),
            "size_class": case["size_class"],
            **{k: v for k, v in row.items() if k != "curve"},
        }
        for i, row in enumerate([*case["measured"], case["plan"]])
    ]
    blasts = bf.blasts_from_partial_dimensions(designs)
    curves = [{p: x for p, x in row["curve"]} for row in case["measured"]]
    facts = {"deposit": case["deposit"], "country": case["country"]}
    known = list(zip(blasts[:-1], curves, strict=True))
    answer = bf.predict_curve(blasts[-1:], known, model=model, **facts)[0]
    return answer, [list(b.meta.get("imputed", ())) for b in blasts]


def _side(side: bf.SideSpread) -> dict[str, float | int]:
    return {"value": side.value, "variance": side.variance, "curves": side.curves}


def fixtures() -> list[dict[str, Any]]:
    """What the engine answers on every fixture: the sizes, their intervals, the spreads and the chances."""
    model = bf.MineHypotheses()
    out = []
    for name, case in _cases():
        answer, filled = _answer(case, model)
        out.append(
            {
                "name": name,
                **case,
                "answer": {
                    "filled": filled,
                    "shares": list(SHARES),
                    "size_m": [answer.size_m(p) for p in SHARES],
                    "interval_90_m": [list(answer.interval_90_m(p)) for p in SHARES],
                    "coarse": _side(answer.coarse),
                    "fine": _side(answer.fine),
                    "chance": [{"share": p, "size_m": x, "chance": answer.chance(p, x)} for p, x in _CHANCES],
                },
            }
        )
    return out


def document() -> dict[str, Any]:
    """The benchmark's ``size_curve`` object."""
    return {
        "schema": DOCUMENT_SCHEMA,
        "engine_version": bf.__version__,
        "shape": {
            "coarse": COARSE._asdict(),
            "fine": FINE._asdict(),
            "shares": list(SHARES),
            "read": list(_READ),
        },
        "usual": {key.replace(" ", "_"): value for key, value in USUAL.items()},
        "test": bf.load_curve_test(),
        "fixtures": fixtures(),
    }
