#!/usr/bin/env python3
"""Compare the committed numbers of two git revisions, path by path (BL-057, the engine 0.5.0 integration).

``compare_bakes.py`` re-bakes and compares with the committed tree; this compares two COMMITTED trees, so a
release can state, from git alone, which numbers of the previous release moved. It reads ``data/derived/**``
(the case artifacts, their manifests, the models files, the benchmark and the index) at ``OLD`` and at
``NEW``, flattens each JSON document to ``path -> leaf`` and sorts every difference into one class:

- ``added``: a path that only ``NEW`` has (a new arm, a new field). Allowed.
- ``stamp``: a version stamp or a content address, which moves with every re-bake (``engine_version``,
  ``app_version``, every ``digest``, the models digest a case points at, the size in bytes of a file).
  Allowed.
- ``expected``: a path the release declares it may move, given with ``--allow PATTERN`` (an ``fnmatch``
  pattern over ``file:path``; the default patterns are the ones engine 0.5.0 moves: the verdict fields the
  two added published interval methods change, and the lists that name arms).
- ``moved``: any other path whose value differs (a number of an arm of the previous release that changed).
  Never allowed.
- ``removed``: a path only ``OLD`` has. Never allowed (an additive change removes nothing); a list that is
  shorter is a removed index. A null of ``OLD`` that ``NEW`` replaces by a list or an object is an addition.

The exit code is 0 when no path is ``moved`` or ``removed``, 1 otherwise; ``--list`` prints every path of
every class.

Usage: ``python scripts/compare_committed_numbers.py OLD NEW [--allow PATTERN ...] [--list] [--repo DIR]``.
"""

from __future__ import annotations

import argparse
import fnmatch
import json
import math
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

#: Leaf names that are version stamps or content addresses: they move with every re-bake of the same numbers.
STAMP_LEAVES = ("engine_version", "app_version", "digest", "bytes")
STAMP_SUFFIXES = ("_bytes", "engine.version")

#: The paths engine 0.5.0 declares it moves (see the 0.11.000 entry of ``CHANGELOG.md``): the verdict of the
#: criterion on the published learned predictors, whose arm set gained the Gaussian process and quantile
#: boosting, and the lists of arms.
DEFAULT_ALLOWED = (
    # the outcome sentence, its structured fields and the lists that name arms
    "benchmark.json:verdict.outcome",
    "benchmark.json:verdict.best_learned_*",
    "benchmark.json:verdict.margin_over_null",
    "benchmark.json:verdict.n_learned_arms*",
    "benchmark.json:verdict.generalises_across_sites",
    "benchmark.json:verdict.depends_on_support",
    "benchmark.json:verdict.sites_outside_geometry_support*",
    "benchmark.json:verdict.supports.*",
    "benchmark.json:verdict.arms_with_*",
    "benchmark.json:verdict.intervals_95.*",
    "benchmark.json:verdict.protocol_gap_*",
    "benchmark.json:verdict.median_protocol_gap*",
    "benchmark.json:verdict.dedup_minus_random_median.*",
    "benchmark.json:verdict.site_constant_arms*",
    "benchmark.json:verdict.in_sample_arms*",
    # the arms a case points at in its models file
    "*/case.json:live_models.arms*",
    "manifests/index.json:models[*].arms*",
    "manifests/index.json:benchmark.verdict",
    # the models file lists the arms it carries; the fixtures keep the order of the arms
    "models/*.json:arms",
    # engine texts that name the arms or say what a portable value is, reworded for the new arms
    "models/*.json:arms.*.note",
    "models/*.json:fixtures.note",
    # the control counts the predictions of every arm it examined, and the arms are four more
    "*:controls.extrapolation_control.n_predictions",
    # the readiness document records the contract versions and the catalog digest
    "readiness.json:*",
)


def git(repo: Path, *args: str) -> str:
    done = subprocess.run(["git", *args], cwd=repo, capture_output=True, encoding="utf-8", errors="replace")
    if done.returncode != 0:
        raise SystemExit(f"git {' '.join(args)}: {done.stderr.strip()}")
    return done.stdout


def documents(repo: Path, ref: str) -> dict[str, dict]:
    """Every JSON file under ``data/derived`` at ``ref``, keyed by its path relative to ``data/derived``."""
    names = [
        n
        for n in git(repo, "ls-tree", "-r", "--name-only", ref, "--", "data/derived").splitlines()
        if n.endswith(".json")
    ]
    return {n[len("data/derived/") :]: json.loads(git(repo, "show", f"{ref}:{n}")) for n in names}


def walk(node: object, path: str = "") -> dict[str, object]:
    """Flatten a document to leaf path to value; an empty dict or list is a leaf of its own."""
    if isinstance(node, dict) and node:
        flat: dict[str, object] = {}
        for key, value in node.items():
            flat.update(walk(value, f"{path}.{key}" if path else str(key)))
        return flat
    if isinstance(node, list) and node and all(isinstance(item, str) for item in node):
        return {path: node}  # a list of names (the arms of a protocol) is compared as a set
    if isinstance(node, list) and node:
        flat = {}
        for index, value in enumerate(node):
            flat.update(walk(value, f"{path}[{index}]"))
        return flat
    return {path: node}


def is_stamp(path: str) -> bool:
    leaf = path.rsplit(".", 1)[-1].split("[")[0]
    return leaf in STAMP_LEAVES or path.endswith(STAMP_SUFFIXES)


def same(a: object, b: object) -> bool:
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return a == b or (isinstance(a, float) and isinstance(b, float) and math.isnan(a) and math.isnan(b))
    return a == b


def classify(
    old: dict[str, dict], new: dict[str, dict], allowed: tuple[str, ...]
) -> dict[str, list[tuple[str, object, object]]]:
    out: dict[str, list[tuple[str, object, object]]] = {
        "added": [],
        "stamp": [],
        "expected": [],
        "moved": [],
        "removed": [],
    }
    for name in sorted(set(old) | set(new)):
        if name not in new:
            out["removed"].append((name, "file", None))
            continue
        if name not in old:
            out["added"].append((name, None, "file"))
            continue
        left, right = walk(old[name]), walk(new[name])
        for path in sorted(set(left) | set(right)):
            where = f"{name}:{path}"
            if path not in left:
                out["added"].append((where, None, right[path]))
            elif path not in right:
                if left[path] is None and any(k.startswith((f"{path}[", f"{path}.")) for k in right):
                    out["added"].append((where, None, "now a document"))  # a null that became a value
                else:
                    out["removed"].append((where, left[path], None))
            elif isinstance(left[path], list) and isinstance(right[path], list):
                # lists of names: a vanished name is a removal, new names are additions, order is not a number
                if set(left[path]) - set(right[path]):
                    out["removed"].append((where, left[path], right[path]))
                elif set(right[path]) != set(left[path]):
                    out["added"].append((where, left[path], right[path]))
            elif not same(left[path], right[path]):
                if is_stamp(path):
                    out["stamp"].append((where, left[path], right[path]))
                elif any(fnmatch.fnmatchcase(where, pattern) for pattern in allowed):
                    out["expected"].append((where, left[path], right[path]))
                else:
                    out["moved"].append((where, left[path], right[path]))
    return out


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("old", help="the previous revision, a tag or a commit")
    parser.add_argument("new", help="the revision under review, e.g. HEAD")
    parser.add_argument(
        "--allow", action="append", default=[], help="a path pattern, file:path, that may differ"
    )
    parser.add_argument("--no-default-allow", action="store_true", help="drop the engine 0.5.0 patterns")
    parser.add_argument("--list", action="store_true", help="print every path of every class")
    parser.add_argument("--repo", type=Path, default=ROOT)
    args = parser.parse_args(argv)

    allowed = tuple(args.allow) + (() if args.no_default_allow else DEFAULT_ALLOWED)
    old, new = documents(args.repo, args.old), documents(args.repo, args.new)
    result = classify(old, new, allowed)

    print(f"{args.old} against {args.new}: {len(old)} and {len(new)} documents under data/derived")
    for kind in ("added", "stamp", "expected", "moved", "removed"):
        print(f"  {kind}: {len(result[kind])} paths")
    for kind in ("expected", "moved", "removed") if not args.list else tuple(result):
        rows = result[kind]
        if not rows:
            continue
        print(f"{kind.upper()}")
        by_file = Counter(row[0].split(":", 1)[0] for row in rows)
        for name, count in sorted(by_file.items()):
            print(f"  {name}: {count}")
        for where, a, b in rows if (args.list or kind != "added") else rows[:0]:
            print(f"    {where}: {str(a)[:70]} -> {str(b)[:70]}")
    bad = len(result["moved"]) + len(result["removed"])
    print(
        "every difference is an added path, a stamp or a declared one"
        if not bad
        else f"{bad} path(s) moved or removed"
    )
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
