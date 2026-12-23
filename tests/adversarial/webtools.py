"""Helpers for the plants that need the installed web packages: the copy's ``frontend/node_modules`` becomes the real
one (a junction on Windows, a symlink elsewhere), as in the template suite, and is removed again before the copy goes."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path

from planting import ROOT

NODE = shutil.which("node")
NODE_MODULES = ROOT / "frontend" / "node_modules"
SHELL_INSTALLED = (NODE_MODULES / "@fasl-work" / "caos-app-shell").is_dir()


def link_node_modules(frontend: Path) -> None:
    target = frontend / "node_modules"
    if target.is_dir() and not target.is_symlink():
        shutil.rmtree(target)  # the copy holds only the executive schema the SDD guard reads (conftest add_schema)
    if os.name == "nt":
        subprocess.run(["cmd", "/c", "mklink", "/J", str(target), str(NODE_MODULES)], check=True, capture_output=True)
    else:
        target.symlink_to(NODE_MODULES, target_is_directory=True)


def unlink_node_modules(frontend: Path) -> None:
    target = frontend / "node_modules"
    if os.name == "nt":
        os.rmdir(target)  # a junction: removes the link, never the real tree
    elif target.is_symlink():
        target.unlink()  # a symlink: os.rmdir raises NotADirectoryError on it (Linux CI)


def copy_node_modules(frontend: Path) -> None:
    """Give a generator plant disposable local dependency bytes, never a borrowed writable store (template 0.15.018:
    the contract-codegen adapter refuses a linked ``node_modules`` before it patches a vendor file)."""
    frontend = frontend.resolve(strict=True)
    assert frontend != ROOT and ROOT not in frontend.parents, "dependency copies belong outside the real checkout"
    target = frontend / "node_modules"
    assert not target.is_symlink() and not target.is_junction(), "refuse a borrowed fixture dependency tree"
    assert target.resolve().is_relative_to(frontend), "fixture dependencies escape the fixture"
    assert NODE_MODULES.is_dir(), "installed frontend/node_modules is required; no install is performed by the test"
    install_is_the_locks(NODE_MODULES)
    skipped = {".bin", "__tests__"}
    size = sum(p.stat().st_size for p in NODE_MODULES.rglob("*")
               if p.is_file() and not skipped.intersection(p.relative_to(NODE_MODULES).parts))
    free = shutil.disk_usage(frontend).free
    assert free - size >= COPY_FREE_FLOOR, (f"dependency fixture exceeded its copy budget: {size} bytes would leave "
                                           f"{max(free - size, 0)} free, under {COPY_FREE_FLOOR} on the plant's drive")
    # Vendor test fixtures are not runtime dependencies and can exceed Windows path limits in a nested copy.
    shutil.copytree(NODE_MODULES, target, dirs_exist_ok=True, ignore=shutil.ignore_patterns(*skipped))


# a dependency copy never leaves its drive with less free space than this
COPY_FREE_FLOOR = 2 * 1024 ** 3


def install_is_the_locks(node_modules: Path) -> None:
    """The copied tree is what ``npm ci`` installed from the product's lock: every package npm recorded as installed
    (node_modules/.package-lock.json) is a package of package-lock.json at the same version."""
    hidden = node_modules / ".package-lock.json"
    lock = node_modules.parent / "package-lock.json"
    assert hidden.is_file() and lock.is_file(), "node_modules was not installed from a lock: run npm ci in frontend/"
    installed = json.loads(hidden.read_text(encoding="utf-8")).get("packages", {})
    locked = json.loads(lock.read_text(encoding="utf-8")).get("packages", {})
    stray = sorted(name for name, meta in installed.items()
                   if name and (name not in locked or locked[name].get("version") != meta.get("version")))
    assert not stray, f"node_modules holds packages its lock does not ({', '.join(stray[:5])}): run npm ci in frontend/"
