/**
 * Legible drawings (docs/design/features/legible-drawings/, LD-002, LD-003, LD-004 and LD-008): the layout of a chart at
 * a given width, the scrolling box of an explanatory drawing, the readout that holds every content, and the labels of the
 * executive scenes on a phone.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { ARMS } from '../src/lib/artifacts';
import { DrawHistogram } from '../src/viz/Evidence';
import type { CaseArtifact } from '../src/lib/contract.types';
import { ArmPicker } from '../src/workbench/rail';
import { ArmComparison } from '../src/workbench/views';
import { chartHeight, FittedReadout, NARROW_PX, rowLayout, ScrollFigure, thinTicks } from '../src/viz/drawing';

test('a narrow box puts each row label above its marks and gives the plot the whole width', () => {
  const narrow = rowLayout(NARROW_PX - 1, 200);
  assert.ok(narrow.above);
  assert.ok(narrow.left < 20 && narrow.right > NARROW_PX - 40);
  const wide = rowLayout(900, 200);
  assert.ok(!wide.above);
  assert.equal(wide.left, 214);
  // a label column that would take more than half of the box goes above too
  assert.ok(rowLayout(700, 400).above);
});

test('a line chart keeps a height that suits its width, never under 240', () => {
  assert.equal(chartHeight(900), 330);
  assert.equal(chartHeight(1100), 330);
  assert.equal(chartHeight(300), 240);
});

test('adversarial: axis ticks thin out so that no two tick labels touch', () => {
  const ticks = [-1, -0.5, 0, 0.5, 1];
  const label = (t: number) => t.toFixed(1);
  const x = (width: number) => (t: number) => 20 + ((t + 1) / 2) * (width - 40);
  assert.deepEqual(thinTicks(ticks, x(900), label, 11), ticks);
  const few = thinTicks(ticks, x(120), label, 11);
  assert.ok(few.length < ticks.length && few.length >= 2);
  for (let i = 1; i < few.length; i += 1) assert.ok(x(120)(few[i]) - x(120)(few[i - 1]) >= 24, `${few}`);
});

test('adversarial: an explanatory drawing sits in a focusable region named after it', () => {
  const html = renderToStaticMarkup(createElement(ScrollFigure, { label: 'The bench', children: createElement('svg') }));
  assert.match(html, /role="region"/);
  assert.match(html, /tabindex="0"/);
  assert.match(html, /aria-label="The bench"/);
});

test('adversarial: the fitted readout holds a hidden copy of every content', () => {
  const html = renderToStaticMarkup(createElement(FittedReadout, { contents: ['first row', 'second row'], active: 1, idle: 'point at a row' }));
  for (const s of ['first row', 'second row', 'point at a row']) assert.ok(html.includes(s), s);
  assert.equal(html.match(/aria-hidden="true"/g)?.length, 2);
  assert.match(html, /<div data-shown="true">second row<\/div>/);
});

interface Box { x: number; y: number; w: number; h: number }

/**
 * The chips of a scene as its narrow rule redraws them. The scenes are inline in the page, so every selector carries the
 * scene's name: an unscoped `text` rule would reach every drawing of the page.
 */
function narrowChips(svg: string, name: string): Box[] {
  const rule = /@media \(max-width: 500px\) \{([\s\S]*?)\n\}/.exec(svg);
  assert.ok(rule, 'the scene has no rule for a narrow viewport');
  assert.ok(rule[1].includes(`.frx-${name} text { font-size: 26px; }`), `${name}: the letters grow`);
  assert.match(svg, new RegExp(`<svg class="frx-${name}" `));
  for (const line of rule[1].split('\n').filter((l) => l.includes('{'))) assert.match(line, new RegExp(`^\\s+\\.(frx-${name} |${name}-)`), `${name}: unscoped rule ${line}`);
  return [...rule[1].matchAll(/-c\d+ \{ x: ([\d.]+)px; y: ([\d.]+)px; width: ([\d.]+)px; height: ([\d.]+)px; \}/g)].map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] }));
}

test('adversarial: the narrow rule of each executive scene keeps every chip inside the frame and apart', () => {
  for (const name of ['pain', 'situation', 'proposal']) {
    const svg = readFileSync(join(process.cwd(), 'public', 'executive', `${name}.svg`), 'utf8');
    const chips = narrowChips(svg, name);
    assert.equal(chips.length, svg.match(/rx="8" class="[a-z]+-c\d+"/g)?.length, `${name}: a chip without a narrow place`);
    assert.ok(chips.length >= 8, name);
    for (const [i, a] of chips.entries()) {
      assert.ok(a.x >= 2 && a.y >= 2 && a.x + a.w <= 798 && a.y + a.h <= 398, `${name}: chip ${i} leaves the frame`);
      for (const b of chips.slice(i + 1)) {
        assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${name}: chips overlap at ${a.x},${a.y} and ${b.x},${b.y}`);
      }
    }
  }
});

/** The font sizes a source declares under 10.5: a 900 drawing is never drawn under 944 px, where 10.5 is 11. */
const tooSmall = (source: string) => [...source.matchAll(/fontSize[=:]\s*\{?\s*([\d.]+)/g)].map((m) => +m[1]).filter((px) => px < 10.5);

test('adversarial: no drawing declares a text under 11 px of drawn size', () => {
  assert.deepEqual(tooSmall('<text fontSize={10}>a</text> <text fontSize={9.5}>b</text>'), [10, 9.5]);
  for (const dir of ['viz', 'viz/figures', 'workbench']) {
    for (const file of readdirSync(join(process.cwd(), 'src', dir)).filter((f) => f.endsWith('.tsx'))) {
      assert.deepEqual(tooSmall(readFileSync(join(process.cwd(), 'src', dir, file), 'utf8')), [], `${dir}/${file}`);
    }
  }
});

test('adversarial: the closed model select shows the whole option text of the longest name', () => {
  const longest = [...ARMS].sort((a, b) => b.label.en.length - a.label.en.length)[0];
  const artifact = { predictions: Object.fromEntries(ARMS.map((a) => [a.id, {}])) } as unknown as Parameters<typeof ArmPicker>[0]['artifact'];
  const html = renderToStaticMarkup(createElement(ArmPicker, { artifact, armId: longest.id, onArm: () => {} }));
  const shown = /<span class="cs-select-text">([^<]*)<\/span>/.exec(html);
  assert.equal(shown?.[1].replaceAll('&#x27;', "'"), longest.label.en);
  assert.match(html, /<select data-control="arm" class="cs-select-native"/);
});

test('adversarial: every select of a documentation page is the one that shows its option whole', () => {
  const pages = readdirSync(new URL('../src/pages/', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));
  const sources = pages.map((f) => [f, readFileSync(new URL(`../src/pages/${f.replaceAll('\\', '/')}`, import.meta.url), 'utf8')] as const);
  assert.deepEqual(sources.filter(([, s]) => /<select\b/.test(s)).map(([f]) => f), []);
  assert.ok(sources.filter(([, s]) => s.includes('<WholeSelect')).length >= 2);
});

test('adversarial: every value line of the histogram has a hit area and its own readout', () => {
  const marks = [{ value: 0.2, label: 'planted median', colour: 'good' as const }, { value: 0.2, label: 'planted bound', colour: 'bad' as const }];
  const html = renderToStaticMarkup(createElement(DrawHistogram, { draws: [0.1, 0.2, 0.3], marks }));
  const hits = [...html.matchAll(/<line [^>]*data-hit=""[^>]*>/g)].map((m) => m[0]);
  assert.equal(hits.length, 2);
  for (const hit of hits) assert.ok(+(/stroke-width="([\d.]+)"/.exec(hit)?.[1] ?? 0) >= 10, hit);
  const readout = html.slice(html.indexOf('fr-readout-fitted'));
  for (const m of marks) assert.ok(readout.includes(m.label), m.label);
});

/** LD-010: the cells of a ranking that would hold it wider than a phone's card, and the rule that releases them. */
const heldWide = (html: string, css: string): string[] => {
  const phone = [...css.matchAll(/@media \(max-width: 480px\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
  const rule = (selector: string, declaration: string) => phone.split('}').some((r) => r.includes(selector) && r.includes(declaration));
  const out = [...html.matchAll(/<td(?: class="([^"]*)")?>not available<\/td>/g)].filter((m) => !(m[1] ?? '').includes('fr-na')).map(() => 'a score that is not available keeps one line');
  if (!rule('.fr-na', 'white-space: normal')) out.push('no phone rule lets "not available" wrap');
  if (!rule('.caos-col-text', 'min-width: 0')) out.push('no phone rule releases the width of the names');
  return out;
};

test('adversarial: on a phone the ranking of a case with scores that are not available gives way', () => {
  const read = (path: string) => readFileSync(join(import.meta.dirname, '..', '..', path), 'utf8').replaceAll('\r\n', '\n');
  const artifact = JSON.parse(read('data/derived/real-miami/case.json')) as CaseArtifact;
  const html = renderToStaticMarkup(createElement(ArmComparison, { artifact, armId: 'kuznetsov', onArm: () => undefined }));
  const css = read('frontend/src/fragmenta.css');
  assert.ok(html.includes('class="fr-na">not available<'), 'Miami has a score that is not available');
  assert.deepEqual(heldWide(html, css), []);
  // planted: one cell loses its class, then the styles lose each rule
  assert.equal(heldWide(html.replace(' class="fr-na"', ''), css).length, 1);
  assert.equal(heldWide(html, css.replace('white-space: normal;\n  }\n}', '}\n}')).length, 1);
  assert.equal(heldWide(html, css.replace('min-width: 0;\n  }\n\n  .fr-armtable .fr-table td.fr-na', '}\n\n  .fr-armtable .fr-table td.fr-na')).length, 1);
});
