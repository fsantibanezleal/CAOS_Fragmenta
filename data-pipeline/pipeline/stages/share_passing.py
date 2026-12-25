"""The next blast of a mine that measures only the percent of its pile under one size: what the browser needs and
what the declared test found.

The engine (``blastfrag.predict_passing``, 0.13.0) reads that percent as a mean size on the Rosin-Rammler line
with one spread, runs the mine hypotheses on it and turns the answer back. A reader's mine is in no artifact,
so the App computes it in the browser (``frontend/src/engine/sharePassing.ts``). This stage writes what that
port reads and what holds it to the engine:

* ``line``: the spread, its two standard deviations and the ends a share is read at;
* ``test``: the declared test's figures and outcomes (``blastfrag.passing-test/v1``), copied, and apart from
  them what was measured after it: a page that quotes one reads it here;
* ``fixtures``: predictions of the engine, inputs and answers, which the port must reproduce.

The prior is the one of ``mine_hypotheses`` and is not written twice. The product computes no score of the
method.
"""

from __future__ import annotations

from typing import Any

import blastfrag as bf
from blastfrag.passing import CURVE_SPREAD, CURVE_SPREAD_SD, READABLE_SHARES

from .mine_hypotheses import _COUNTED, _PHOTOGRAPHS, _blast, _inputs

__all__ = ["DOCUMENT_SCHEMA", "document", "fixtures"]

DOCUMENT_SCHEMA = "fragmenta.share-passing/v1"
#: The chance of at least these shares is compared.
_AT_LEAST = (0.2, 0.5, 0.7, 0.8, 0.9, 0.97, 1.0)


def _andesite(shares: tuple[float, ...]) -> dict[str, Any]:
    """The worked example: an andesite quarry in Indonesia with a 60 cm crusher; every number is invented."""
    pattern = (3.0, 3.5, 6.0)
    hole = (76.0, 2.0)
    powder = (0.30, 0.33, 0.36)
    return {
        "size_m": 0.60,
        "deposit": "crystalline",
        "country": "Indonesia",
        "size_class": _PHOTOGRAPHS,
        "measured": [
            {**_inputs((*pattern, q, *hole)), "passing": p} for q, p in zip(powder, shares, strict=False)
        ],
        "plan": _inputs((*pattern, 0.40, *hole)),
    }


def _cases() -> list[tuple[str, dict[str, Any]]]:
    """The fixtures' inputs: the two examples of this reading first, then one per branch."""
    overburden = (8.0, 9.0, 8.0)
    seam = [(2.5, 3.0, 5.0, 0.40), (2.5, 3.0, 5.0, 0.45), (2.6, 3.0, 5.0, 0.38)]
    return [
        ("shares-alike", _andesite((0.78, 0.80, 0.82))),
        ("shares-that-differ", _andesite((0.55, 0.93, 0.76))),
        ("nothing-measured", {**_andesite(()), "measured": []}),
        (
            "a-pile-without-blocks",
            {
                "size_m": 1.0,
                "deposit": "clastic",
                "country": "Indonesia",
                "size_class": _PHOTOGRAPHS,
                "measured": [{**_inputs((*overburden, 0.18, 200.0)), "passing": 1.0}],
                "plan": _inputs((*overburden, 0.22, 200.0)),
            },
        ),
        (
            "under-a-half-of-no-family",
            {
                "size_m": 0.40,
                "deposit": None,
                "country": None,
                "size_class": _PHOTOGRAPHS,
                "measured": [
                    {**_inputs(row), "passing": p} for row, p in zip(seam, (0.35, 0.52, 0.30), strict=True)
                ],
                "plan": _inputs((2.5, 2.8, 5.0, 0.50)),
            },
        ),
        (
            "fines-counted",
            {
                "size_m": 0.25,
                "deposit": "crystalline",
                "country": "Sweden",
                "size_class": _COUNTED,
                "measured": [{**_inputs((3.0, 3.6, 14.0, 0.62, 90.0)), "passing": 0.61}],
                "plan": _inputs((3.0, 3.6, 14.0, 0.75, 90.0)),
            },
        ),
    ]


def _answer(case: dict[str, Any], model: bf.MineHypotheses) -> bf.PassingPrediction:
    def blast(name: str, row: dict[str, float | None]) -> bf.Blast:
        inputs = {key: value for key, value in row.items() if key != "passing"}
        return _blast(name, inputs, case["size_class"])

    measured = [(blast(str(i), row), row["passing"]) for i, row in enumerate(case["measured"])]
    facts = {"deposit": case["deposit"], "country": case["country"]}
    return bf.predict_passing(
        [blast("plan", case["plan"])], measured, size_m=case["size_m"], model=model, **facts
    )[0]


def fixtures() -> list[dict[str, Any]]:
    """What the engine answers on every fixture: the share, its interval, the size it implies and the chances."""
    model = bf.MineHypotheses()
    out = []
    for name, case in _cases():
        answer = _answer(case, model)
        out.append(
            {
                "name": name,
                **case,
                "answer": {
                    "passing": answer.passing,
                    "interval_90": list(answer.interval_90),
                    "x50_m": answer.x50_m,
                    "at_least": list(_AT_LEAST),
                    "chance": [answer.chance_of_at_least(share) for share in _AT_LEAST],
                },
            }
        )
    return out


def document() -> dict[str, Any]:
    """The benchmark's ``share_passing`` object."""
    between, within = CURVE_SPREAD_SD
    return {
        "schema": DOCUMENT_SCHEMA,
        "engine_version": bf.__version__,
        "line": {
            "spread": CURVE_SPREAD,
            "spread_sd_between_mines": between,
            "spread_sd_within_a_mine": within,
            "readable": list(READABLE_SHARES),
        },
        "test": bf.load_passing_test(),
        "fixtures": fixtures(),
    }
