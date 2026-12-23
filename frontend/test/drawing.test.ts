/**
 * Legible drawings (docs/design/features/legible-drawings/, LD-002, LD-003, LD-004 and LD-008): the layout of a chart at
 * a given width, the scrolling box of an explanatory drawing, the readout that holds every content, and the labels of the
 * executive scenes on a phone.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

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

test('axis ticks thin out so that no two tick labels touch', () => {
  const ticks = [-1, -0.5, 0, 0.5, 1];
  const label = (t: number) => t.toFixed(1);
  const x = (width: number) => (t: number) => 20 + ((t + 1) / 2) * (width - 40);
  assert.deepEqual(thinTicks(ticks, x(900), label, 11), ticks);
  const few = thinTicks(ticks, x(120), label, 11);
  assert.ok(few.length < ticks.length && few.length >= 2);
  for (let i = 1; i < few.length; i += 1) assert.ok(x(120)(few[i]) - x(120)(few[i - 1]) >= 24, `${few}`);
});

test('an explanatory drawing sits in a focusable region named after it', () => {
  const html = renderToStaticMarkup(createElement(ScrollFigure, { label: 'The bench', children: createElement('svg') }));
  assert.match(html, /role="region"/);
  assert.match(html, /tabindex="0"/);
  assert.match(html, /aria-label="The bench"/);
});

test('the fitted readout holds a hidden copy of every content', () => {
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

test('the narrow rule of each executive scene keeps every chip inside the frame and apart', () => {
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
