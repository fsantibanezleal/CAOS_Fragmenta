// Fragmenta's part of the prebuild copy (the product hook of the shared copier, copy-data.mjs): the files the site serves
// beyond the index, the manifests and the artifacts they name, which are the benchmark document and every models file
// the live lane loads. The index declares them (`benchmark.path`, default `benchmark.json`, and `models[].path`).
//
// A file the readiness document lists as absent in the `missing` of a `partial` row is reported absent (the shared copier
// prints the WARN line: the site says "not available yet" for it). Any other absent file is a problem and stops the build.
// An index that lists no models is a failed bake: a case whose models file did not ship would render its replayed numbers
// and silently show nothing in the What-if tab.
import { cpSync, mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { declaredAbsent, INDEX_REL, requireDistinctPaths, sourceFile } from './declared.mjs';

export default function copyProductFiles({ derived, out }) {
  const copied = [];
  const absent = [];
  const problems = [];
  const physicalRoot = realpathSync(derived);
  const index = JSON.parse(readFileSync(sourceFile(physicalRoot, INDEX_REL), 'utf8'));
  if (!Array.isArray(index.models) || !index.models.length) {
    return { copied, absent, problems: ['models missing: the index lists none'] };
  }
  const declared = [...new Set([index.benchmark?.path ?? 'benchmark.json', ...index.models.map((m) => m.path)])];
  try {
    requireDistinctPaths(declared);
  } catch (error) {
    return { copied, absent, problems: [error.message] };
  }
  const allowed = new Set(declaredAbsent(derived));
  const missing = [];
  for (const rel of declared) {
    let at;
    try {
      at = sourceFile(physicalRoot, rel);
    } catch (error) {
      problems.push(error.message);
      continue;
    }
    if (at === null) {
      (allowed.has(rel) ? absent : missing).push(rel);
      continue;
    }
    mkdirSync(dirname(join(out, rel)), { recursive: true });
    cpSync(at, join(out, rel), { dereference: true });
    copied.push(rel);
  }
  if (missing.length) problems.push(`declared but missing under ${derived}:\n  ${missing.join('\n  ')}`);
  return { copied, absent, problems };
}
