"""The next blast of a mine: what the browser needs to run the engine's mine hypotheses, and what their test
found.

The engine (``blastfrag.MineHypotheses``, 0.12.0) predicts the next blast of one mine from its measured blasts
and from what 139 other sites taught it. A reader's mine is in no artifact, so the App computes the answer in
the browser (``frontend/src/engine/mineHypotheses.ts``). This stage writes what that port reads and what holds
it to the engine:

* ``prior``: the engine's document (``blastfrag.mine-prior/v1``), copied;
* ``test``: the declared test's figures and outcomes (``blastfrag.mine-hypotheses-test/v1``), copied: a page
  that quotes an outcome reads it here and never writes one;
* ``sites``: what each site with a case works and its country, as the prior was taught them;
* ``fixtures``: predictions of the engine, inputs and answers, which the port must reproduce.

The product computes no score of the method and adds nothing to it.
"""

from __future__ import annotations

import math
from typing import Any

import blastfrag as bf

__all__ = ["DOCUMENT_SCHEMA", "SITE_FACTS", "document", "fixtures"]

DOCUMENT_SCHEMA = "fragmenta.mine-hypotheses/v1"

#: The two facts of the sites the App has a case for, as the prior was taught them (CAOS_BlastFrag,
#: docs/data/04_mine-hypotheses-sources.md). Enusa is a uranium mine in schist, of none of the five families;
#: the source of the five Granite-NE blasts names no country.
SITE_FACTS: dict[str, tuple[str | None, str | None]] = {
    "Akdaglar": ("clastic", "Turkey"),
    "Dongri-Buzurg": ("crystalline", "India"),
    "Enusa": (None, "Spain"),
    "Granite-NE": ("crystalline", None),
    "Miami": ("altered", "USA"),
    "Mrica": ("crystalline", "Indonesia"),
    "Murgul": ("crystalline", "Turkey"),
    "Ozmert": ("clastic", "Turkey"),
    "Reocin": ("carbonate", "Spain"),
    "Reocin-UG": ("carbonate", "Spain"),
    "Soma": ("carbonate", "Turkey"),
}

_KEYS = (
    "burden_m", "spacing_m", "bench_height_m", "powder_factor_kg_m3", "hole_diameter_mm", "stemming_m",
    "in_situ_block_m", "E_GPa",
)
_PHOTOGRAPHS, _COUNTED = "photographs", "fines-counted"
#: The distribution function is compared at these sizes, in metres.
_CDF_AT_M = (0.05, 0.1, 0.2, 0.3, 0.4, 0.6, 1.0)


def _inputs(values: tuple[float | None, ...], x50_m: float | None = None) -> dict[str, float | None]:
    padded = (*values, *([None] * (len(_KEYS) - len(values))))
    return {**dict(zip(_KEYS, padded, strict=True)), "x50_m": x50_m}


def _limestone(sizes: tuple[float, ...]) -> dict[str, Any]:
    """The worked example of the engine's method page: three blasts of a limestone quarry and the next one."""
    pattern = (3.0, 3.5, 10.0)
    mine = (102.0, 2.5)
    powder = (0.50, 0.55, 0.50)
    return {
        "deposit": "carbonate",
        "country": "Turkey",
        "size_class": _PHOTOGRAPHS,
        "measured": [
            _inputs((*pattern, q, *mine), x) for q, x in zip(powder, sizes, strict=False)
        ],
        "plan": _inputs((*pattern, 0.60, *mine)),
    }


def _cases() -> list[tuple[str, dict[str, Any]]]:
    """The fixtures' inputs: the two examples the App opens with first, then one per branch."""
    full = (6.5, 7.5, 15.0, 0.42, 200.0, 5.0, 0.9, 45.0)
    varied = [
        (6.5, 7.5, 15.0, 0.42, 200.0, 5.0, 0.9, 45.0, 0.31),
        (6.0, 7.0, 15.0, 0.55, 200.0, 5.0, 0.9, 45.0, 0.24),
        (7.0, 8.0, 15.0, 0.36, 200.0, 5.5, 1.1, 45.0, 0.42),
        (6.5, 7.5, 12.0, 0.47, 200.0, 4.5, 0.7, 45.0, 0.22),
        (5.5, 6.5, 15.0, 0.68, 200.0, 4.5, 0.9, 45.0, 0.19),
        (6.5, 8.0, 15.0, 0.40, 200.0, 5.0, None, None, 0.35),
        (7.0, 8.5, 15.0, 0.33, None, None, 1.2, 45.0, 0.47),
        (6.0, 7.5, 15.0, 0.50, 200.0, 5.0, 0.8, 45.0, 0.27),
    ]
    return [
        ("three-alike", _limestone((0.30, 0.29, 0.31))),
        ("three-that-differ", _limestone((0.18, 0.52, 0.27))),
        ("nothing-measured", {**_limestone(()), "measured": []}),
        ("one-measured", _limestone((0.30,))),
        (
            "eight-with-every-input",
            {
                "deposit": "altered",
                "country": "Peru",
                "size_class": _PHOTOGRAPHS,
                "measured": [_inputs(row[:-1], row[-1]) for row in varied],
                "plan": _inputs(full),
            },
        ),
        (
            "fines-counted",
            {
                "deposit": "crystalline",
                "country": "Sweden",
                "size_class": _COUNTED,
                "measured": [
                    _inputs((3.0, 3.6, 14.0, 0.62, 90.0), 0.20),
                    _inputs((3.2, 3.4, 14.0, 0.58), 0.23),
                ],
                "plan": _inputs((3.0, 3.6, 14.0, 0.75, 90.0)),
            },
        ),
        (
            "a-country-nobody-has-seen",
            {
                "deposit": "iron",
                "country": None,
                "size_class": _PHOTOGRAPHS,
                "measured": [_inputs((8.0, 9.0, 15.0, 0.9, 311.0, 7.0), 0.28)],
                "plan": _inputs((8.0, 9.0, 15.0, 1.1, 311.0, 7.0)),
            },
        ),
        (
            "of-no-family",
            {
                "deposit": None,
                "country": "Spain",
                "size_class": _PHOTOGRAPHS,
                "measured": [_inputs((3.4, 4.2, 4.5, 0.48), 0.36), _inputs((3.4, 4.2, 4.5, 0.55), 0.17)],
                "plan": _inputs((3.4, 4.2, 4.5, 0.40)),
            },
        ),
    ]


def _blast(name: str, row: dict[str, float | None], size_class: str) -> bf.Blast:
    return bf.blast_from_dimensions(name, size_class=size_class, **row)


def fixtures() -> list[dict[str, Any]]:
    """What the engine answers on every fixture: the size, its interval, the distribution and the beliefs."""
    model = bf.MineHypotheses()
    out = []
    for name, case in _cases():
        facts = {"deposit": case["deposit"], "country": case["country"]}
        measured = [_blast(str(i), row, case["size_class"]) for i, row in enumerate(case["measured"])]
        answer = model.predict([_blast("plan", case["plan"], case["size_class"])], measured, **facts)[0]
        distribution = answer.distribution
        out.append(
            {
                "name": name,
                **case,
                "answer": {
                    "x50_m": answer.x50_m,
                    "interval_90_m": list(answer.interval_90_m),
                    "cdf_at_m": list(_CDF_AT_M),
                    "cdf": [distribution.cdf(math.log(size)) for size in _CDF_AT_M],
                    "beliefs": model.beliefs(measured, **facts),
                },
            }
        )
    return out


def document() -> dict[str, Any]:
    """The benchmark's ``mine_hypotheses`` object."""
    prior = bf.load_mine_prior().to_dict()
    countries = {name for kind, name in prior["groups"] if kind == "country"}
    for site, (deposit, country) in SITE_FACTS.items():
        if deposit not in (None, *bf.DEPOSITS) or country not in (None, *countries):
            raise ValueError(f"{site}: the prior knows no {deposit!r} or no {country!r}")
    return {
        "schema": DOCUMENT_SCHEMA,
        "engine_version": bf.__version__,
        "prior": prior,
        "test": bf.load_mine_hypotheses_test(),
        "sites": {site: {"deposit": d, "country": c} for site, (d, c) in SITE_FACTS.items()},
        "fixtures": fixtures(),
    }
