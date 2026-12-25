// The browser gate: does the built site actually WORK, in every theme and both languages.
//
// It lives here, in the product, rather than in a shared screenshot harness, because a gate written
// against another product's DOM passes by accident and proves nothing.
//
// It earned itself on its first run. The deployed site had been serving 200 on every route while
// rendering a completely blank page: two copies of react-router were installed, the shell's
// useLocation read a different context than the app's BrowserRouter provided, and every route threw
// before painting a character. Nothing in the pipeline noticed, because every check upstream of the
// browser was green and the HTTP status was 200. A 200 on an SPA says the file was served, and
// nothing whatsoever about whether the application mounted.
//
// The second thing it caught, once the first was fixed: a chart was passed `hooks.draw: undefined`,
// which uPlot copies onto its hook table and then calls .forEach on, taking three views to a blank
// page.
//
// What it asserts, per route, per theme, per language:
//   - the page loaded with no console error and no failed request;
//   - the document does not scroll horizontally at any of three viewports;
//   - no panel fell into its error boundary;
//   - every chart on screen DECLARES what it drew, and the declaration is non-zero. The renderer
//     sets data-chart-* itself, because sampling pixels cannot tell an empty canvas from a canvas
//     that never mounted;
//   - the workbench opens every group and sub-tab and each one renders the views it owns; the Design
//     group's surface declares its grid and cells, and moving its marker moves the distribution (0.07.000);
//   - the idle page is at rest: no chart rebuilding itself when nobody is touching it;
//   - on every documentation route, the footer is ONE line at 1600 px (ADR-0016 section 2), and
//     every sub-tab is opened by a pointer click and every figure in it MEASURED: no text on another
//     text, no text crossing a box it does not belong to, no text outside the drawing. Until
//     0.05.000 the gate never clicked a documentation sub-tab and never measured a figure, which is
//     how a note running through the Group 2 box of the router diagram shipped;
//   - the architecture modal's drawings, measured the same way.
//   - every size column states one unit, the rail leaves no empty band above its last control, and
//     the Benchmark's published-reproductions sub-tab carries the width sweep, drawn (0.06.000);
//   - every drawn view of the App measured as a figure is (no label outside its drawing, none on
//     another), and the App again at 390 and 768 px in both languages: no table cut, no text cut
//     without a title, no label fault in a drawing (0.07.000);
//   - the next blast of a mine: its example, three sizes that differ, the open case, eight blasts and nothing typed, each
//     answered or refused as it must be and measured for its fit, and on the largest screen for how much of its card the
//     answer covers (0.16.000, docs/design/features/next-blast/);
//   - the same view for a mine that measures only the percent of its pile under one size: the two examples, a percent that is
//     not one, eight blasts, the size left out and nothing typed, and every value of the rail's fields seen whole
//     (0.17.000, docs/design/features/share-passing/);
//   - the same view for a mine that keeps the size curve of its piles: the two examples, sizes that do not grow with the percent,
//     eight blasts, the three panels of the rail, a spacing nobody typed, no powder factor and nothing typed
//     (0.18.000, docs/design/features/size-curve/);
//   - every text of every drawing in <main> drawn at 11 px or more, the documentation routes also at 390, 768, 1024
//     and 1280 px, every value of a readout seen, no internal arm id printed, a value line of the histogram named under
//     the pointer (0.15.000, docs/design/features/legible-drawings/).
//
// Usage:
//   npm run build && npx vite preview --port 4173 &
//   node scripts/browser-gate.mjs --url http://localhost:4173
//   node scripts/browser-gate.mjs --url https://fragmenta.fasl-work.com --shots ./out
//   GATE_FONTS=dejavu node scripts/browser-gate.mjs --url http://localhost:4173   (the runner's fonts)
//   node scripts/browser-gate.mjs --url http://localhost:4173 --part 1/4   (with 2/4, 3/4 and 4/4 at the same time: the whole gate)
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { gatePart } from './gate-part.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]?.startsWith('--') ? true : all[i + 1]]);
    return acc;
  }, []),
);
const BASE = (args.url || 'https://fragmenta.fasl-work.com').replace(/\/$/, '');
const SHOTS = args.shots || null;
const PART = gatePart(args.part);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// Both forms of every deep route, and the trailing slash is not padding.
//
// GitHub Pages serves a route as a directory, so it redirects /benchmark to /benchmark/ and the
// page's base URL gains a path segment. Any relative fetch then resolves UNDER the route: a
// `data/benchmark.json` becomes `/benchmark/data/benchmark.json` and 404s. A local preview server
// answers /benchmark directly with no redirect, so the base URL stays at the root, the relative
// path resolves correctly and the bug is invisible until it is in production. It was: the site
// 404ed its data on every route except the landing page while every local check passed.
//
// Since 0.08.000 (shell 0.15.0) the App is at /app and the root is the landing: it opens the Introduction. The root
// is walked for that redirect (and the page it lands on), the App for everything it was measured on at the root.
const ROUTES = [
  '/',
  '/app',
  '/app/',
  '/introduction',
  '/introduction/',
  '/methodology/',
  '/implementation/',
  '/experiments',
  '/experiments/',
  '/benchmark',
  '/benchmark/',
  // The guided story (ADR-0082): a step is a stage the shell gate measures in depth (G21); here it must load clean.
  '/story/measure',
  '/story/predict',
  '/story/distribute',
  '/story/decide',
];
// An old link of the product, and where it has to arrive (0.08.000): the root with a query is the old App link, and
// /focus/<id> was the product's own focus page, now the shell's Focus mode on the App.
const LEGACY_CASE = 'real-murgul';
const TABS = ['predict', 'distribution', 'design', 'rock', 'compare', 'context'];
// ADR-0071 rule 8 (the drawn views cover half the viewport) is measured by the base's own gate, caos-shell-gate G6,
// through frontend/scripts/gate.mjs. Until 0.07.000 this gate held the largest single drawing to 0.25 of the
// viewport instead, because the App's square parity plot could not reach 0.50 alone; on the shell's workbench the
// views of a group share the instrument and G6 counts their union.

const VIEWPORTS = [
  [1280, 800],
  [1600, 900],
  [2560, 1440],
];

// Noise from the host page rather than from this product. Anything else is a failure.
// The favicon is NOT exempt any more. It used to be, and the exemption hid that the site had no
// favicon at all: every first visit logged a 404 and every tab showed a blank icon. The headless
// build never asked for one, so nothing noticed until the gate ran on a full Chrome.
const IGNORE = [/Download the React DevTools/i, /ResizeObserver loop/i];

// The hyphenated arm ids, read from the product's catalogue: none may be printed (LD-007).
const ARM_IDS = [...readFileSync(new URL('../src/lib/artifacts.ts', import.meta.url), 'utf8').matchAll(/id: '([a-z0-9-]+)',\r?\n\s+tier:/g)]
  .map((m) => m[1])
  .filter((id) => id.includes('-'))
  .sort((a, b) => b.length - a.length);
if (ARM_IDS.length < 10) throw new Error(`only ${ARM_IDS.length} hyphenated arm ids read from the catalogue`);

let failures = 0;
const report = [];

function fail(where, message) {
  failures++;
  report.push(`FAIL ${where}: ${message}`);
  console.log(`  FAIL ${where}: ${message}`);
}

function pass(where, detail) {
  report.push(`ok   ${where}${detail ? ': ' + detail : ''}`);
  console.log(`  ok   ${where}${detail ? ': ' + detail : ''}`);
}

/**
 * Every figure on screen, measured. Returns a list of human-readable hits.
 *
 * Text inside a `[data-figure-box]` group must stay inside that group's own rect. Any other text (a
 * free label, the notes band) must not intersect any box rect. No two texts may intersect, and no
 * text may leave its SVG. One pixel of tolerance, because text bounding boxes are rounded.
 */
async function measureFigures(page, scope = 'figure svg, .arch-modal svg, [role="dialog"] svg') {
  return page.evaluate((selector) => {
    const hits = [];
    const svgs = [...document.querySelectorAll(selector)].filter((svg) => {
      const r = svg.getBoundingClientRect();
      return r.width > 40 && r.height > 20;
    });
    const inter = (a, b, t = 1) => a.left < b.right - t && b.left < a.right - t && a.top < b.bottom - t && b.top < a.bottom - t;
    const inside = (a, b, t = 1.5) => a.left >= b.left - t && a.right <= b.right + t && a.top >= b.top - t && a.bottom <= b.bottom + t;
    svgs.forEach((svg, k) => {
      const name = svg.getAttribute('aria-label') || `figure ${k + 1}`;
      const frame = svg.getBoundingClientRect();
      // A text that is not rendered (the other language's layout, display:none) reports a zero box
      // at the page origin and is not on screen; only rendered text is measured.
      const texts = [...svg.querySelectorAll('text')]
        .filter((t) => (t.textContent || '').trim() && t.getClientRects().length > 0 && t.getBoundingClientRect().width > 0)
        .map((t) => ({ el: t, s: (t.textContent || '').trim().slice(0, 40), b: t.getBoundingClientRect(), own: t.closest('[data-figure-box]') }));
      const boxes = [...svg.querySelectorAll('[data-figure-box] > rect')].map((r) => ({ g: r.parentElement, b: r.getBoundingClientRect() }));
      // Generic rects for drawings that are not built from the layout helper (the modal's files).
      const anyRects = boxes.length ? [] : [...svg.querySelectorAll('rect')].map((r) => r.getBoundingClientRect()).filter((b) => b.width > 30 && b.height > 18 && b.width < frame.width * 0.95);
      for (let i = 0; i < texts.length; i += 1) {
        const a = texts[i];
        if (a.b.left < frame.left - 1 || a.b.right > frame.right + 1 || a.b.top < frame.top - 1 || a.b.bottom > frame.bottom + 1) hits.push(`${name}: "${a.s}" leaves the drawing`);
        for (let j = i + 1; j < texts.length; j += 1) {
          if (inter(a.b, texts[j].b)) hits.push(`${name}: "${a.s}" overlaps "${texts[j].s}"`);
        }
        if (a.own) {
          const mine = boxes.find((x) => x.g === a.own);
          if (mine && !inside(a.b, mine.b)) hits.push(`${name}: "${a.s}" spills out of its box`);
        } else {
          for (const box of boxes) if (inter(a.b, box.b)) hits.push(`${name}: "${a.s}" sits on a box`);
        }
        for (const rect of anyRects) if (inter(a.b, rect, 1) && !inside(a.b, rect, 1)) hits.push(`${name}: "${a.s}" crosses a box edge`);
      }
      // A stroke over text is an overlay too. The protocol figure once struck its ruled-out boxes
      // through with two diagonals that crossed their own text, and none of the checks above, which
      // compare text with text and text with boxes, could see it. Every drawn line, path and polyline
      // of a diagram (not of a data chart, whose gridlines may pass behind tick labels by design) is
      // sampled every few pixels along its length and tested against every rendered text, inset by a
      // little so a stroke that only grazes a glyph box's padding is not called a crossing.
      if (svg.hasAttribute('data-figure') || svg.closest('.arch-modal, [role="dialog"]')) {
        const strokes = [...svg.querySelectorAll('line, path, polyline, polygon')].filter(
          (el) => !el.closest('defs, marker') && el.getClientRects().length > 0 && typeof el.getTotalLength === 'function',
        );
        for (const el of strokes) {
          const style = getComputedStyle(el);
          if (style.stroke === 'none' || !(parseFloat(style.strokeWidth) > 0) || style.visibility === 'hidden') continue;
          const ctm = el.getScreenCTM();
          if (!ctm) continue;
          const length = el.getTotalLength();
          const n = Math.max(2, Math.ceil((length * Math.abs(ctm.a || 1)) / 3));
          const pts = [];
          for (let s = 0; s <= n; s += 1) pts.push(new DOMPoint(el.getPointAtLength((length * s) / n).x, el.getPointAtLength((length * s) / n).y).matrixTransform(ctm));
          for (const t of texts) {
            const r = { left: t.b.left + 1, right: t.b.right - 1, top: t.b.top + 2.5, bottom: t.b.bottom - 2.5 };
            if (pts.some((p) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom)) {
              hits.push(`${name}: a drawn ${el.tagName} crosses "${t.s}"`);
              break;
            }
          }
        }
      }
    });
    // LD-001: every drawn text of every drawing in <main> is at least 11 px on the screen.
    const small = [];
    for (const svg of document.querySelectorAll('main svg')) {
      const r = svg.getBoundingClientRect();
      if (r.width < 120 || r.height < 60) continue;
      const under = [];
      for (const t of svg.querySelectorAll('text')) {
        if (!(t.textContent || '').trim() || !t.getClientRects().length || getComputedStyle(t).visibility === 'hidden') continue;
        const ctm = t.getScreenCTM();
        if (!ctm) continue;
        const size = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(ctm.a, ctm.b);
        if (size < 10.95) under.push({ size, s: t.textContent.trim().slice(0, 30) });
      }
      if (under.length) {
        const least = under.reduce((a, b) => (a.size <= b.size ? a : b));
        small.push(`${svg.getAttribute('aria-label') || 'a drawing'}: ${under.length} texts under 11 px, "${least.s}" at ${least.size.toFixed(1)} px`);
      }
    }
    return { n: svgs.length, hits, small };
  }, scope);
}

/** LD-007: hyphenated arm ids printed in <main>, outside code, provenance cells and file names. */
async function printedIds(page) {
  return page.evaluate((ids) => {
    const found = new Set();
    const pattern = new RegExp(`(?<![A-Za-z0-9_/-])(${ids.join('|')})(?![A-Za-z0-9_-]|\\.[a-z]{2,5}\\b)`, 'g');
    const walker = document.createTreeWalker(document.querySelector('main') ?? document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || el.closest('code, pre, [data-provenance], script, style, .katex') || !el.getClientRects().length) continue;
      for (const m of node.textContent.matchAll(pattern)) {
        // "crush-zone" before a noun is the English compound of the crush-zone model ("crush-zone composition", and a
        // cited title), not the arm id.
        if (m[1] === 'crush-zone' && /^\s+[a-z]/.test(node.textContent.slice(m.index + m[1].length))) continue;
        found.add(`${m[1]} in "${node.textContent.trim().slice(0, 60)}"`);
      }
    }
    return [...found];
  }, ARM_IDS);
}

/**
 * LD-008: the pointer goes over rows of every interval chart; every value of the readout is inside its visible box and
 * the page keeps its height.
 */
async function checkReadouts(page, where) {
  const charts = page.locator('main .fr-evidence:has(svg g[data-row])');
  let rowsRead = 0;
  for (let c = 0; c < (await charts.count()); c += 1) {
    const chart = charts.nth(c);
    const rows = chart.locator('svg g[data-row]');
    const n = await rows.count();
    for (const i of new Set([0, 1, Math.floor(n / 2), n - 1])) {
      const row = rows.nth(i);
      await row.scrollIntoViewIfNeeded();
      const height = () => page.evaluate(() => Math.max(document.body.scrollHeight, document.documentElement.scrollHeight));
      await page.mouse.move(0, 0);
      const before = await height();
      const box = await row.locator('rect').first().boundingBox();
      await page.mouse.move(box.x + Math.min(box.width / 2, 120), box.y + box.height / 2);
      await page.waitForTimeout(150);
      const got = await chart.evaluate((el, k) => {
        const readout = el.querySelector('.fr-readout');
        const outer = readout.getBoundingClientRect();
        const marks = el.querySelectorAll('svg g[data-row]')[k].querySelectorAll(':scope > g').length;
        const shown = [...readout.querySelectorAll('span, b')].filter(
          (s) => getComputedStyle(s).visibility !== 'hidden' && (s.textContent || '').trim(),
        );
        const outside = shown.filter((s) =>
          [...s.getClientRects()].some((r) => r.bottom > outer.bottom + 1 || r.right > outer.right + 1 || r.top < outer.top - 1),
        );
        const values = shown.filter((s) => s.tagName === 'SPAN' && /:\s/.test(s.textContent) && !s.querySelector('span')).length;
        return { marks, values, outside: outside.map((s) => s.textContent.trim().slice(0, 40)), over: readout.scrollHeight - readout.clientHeight };
      }, i);
      const after = await height();
      rowsRead += 1;
      if (got.values < got.marks) fail(where, `the readout of row ${i} names ${got.values} of ${got.marks} values`);
      else if (got.outside.length || got.over > 1) fail(where, `the readout hides ${got.over}px, row ${i}: ${got.outside.join(' | ')}`);
      if (Math.abs(after - before) > 1) fail(where, `the page moved ${after - before}px when the pointer went over row ${i}`);
    }
  }
  await page.mouse.move(0, 0);
  if (rowsRead) pass(where, `${rowsRead} rows read, every value seen`);
}

/** LD-009: the pointer over each value line of the histogram puts that line's label in the readout. */
async function checkHistogram(page, where) {
  const svg = page.locator('main .fr-evidence svg[aria-label="Distribution of the draws"], main .fr-evidence svg[aria-label="Distribución de los sorteos"]').first();
  if (!(await svg.count())) return;
  await svg.scrollIntoViewIfNeeded();
  const lines = await svg.evaluate((el) => {
    const legend = [...el.closest('.fr-evidence').querySelectorAll('.fr-legend li')].map((li) => ({
      stroke: li.querySelector('line')?.getAttribute('stroke'),
      label: li.textContent.split(':')[0].trim(),
    }));
    return [...el.querySelectorAll('line[stroke-width="2.5"]')].map((line) => {
      const r = line.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: legend.find((l) => l.stroke === line.getAttribute('stroke'))?.label };
    });
  });
  if (!lines.length) return void fail(where, 'the histogram draws no value line');
  const readout = () => svg.evaluate((el) => el.closest('.fr-evidence').querySelector('.fr-readout').innerText);
  const bad = [];
  for (const line of lines) {
    // over a bar first: a readout that keeps the last bar is what this refutes
    const bar = await svg.locator('rect').nth(1).boundingBox();
    if (bar) await page.mouse.move(bar.x + bar.width / 2, bar.y + Math.max(1, bar.height / 2));
    await page.mouse.move(line.x + 3, line.y);
    await page.waitForTimeout(150);
    const text = await readout();
    if (!line.label || !text.includes(line.label)) bad.push(`${line.label}: the readout says "${text.slice(0, 50)}"`);
    else if (/\b(Bin|Intervalo)\b/.test(text)) bad.push(`${line.label}: the readout speaks of a bin`);
  }
  await page.mouse.move(0, 0);
  if (bad.length) fail(where, `value lines not named: ${bad.slice(0, 3).join(' | ')}`);
  else pass(where, `${lines.length} value lines named under the pointer`);
}

/**
 * The documentation sub-tabs of the open route: every top-level tab is opened, then every sub-tab visible under it, so
 * no group or view is skipped (0.08.000: the walk opened only the first group). `doTab(label)` measures what is open.
 */
async function walkTabs(page, where, doTab) {
  const tops = await page.evaluate(() => {
    const top = [...document.querySelectorAll('.tabs')].find((el) => !el.parentElement?.closest('.tabs, .subtabs'));
    const list = top?.querySelector(':scope > .tablist');
    if (!list) return 0;
    list.setAttribute('data-gate-top', '');
    return list.querySelectorAll(':scope > [role="tab"]').length;
  });
  const subtabs = page.locator('.subtabs .subtablist [role="tab"]:visible');
  let count = 0;
  const walkSubtabs = async (prefix) => {
    const n = await subtabs.count();
    if (!n) {
      count += 1;
      await doTab(prefix || 'page');
      return;
    }
    for (let i = 0; i < n; i += 1) {
      const tab = subtabs.nth(i);
      const label = `${prefix ? `${prefix} / ` : ''}${((await tab.textContent()) || `tab ${i + 1}`).trim()}`;
      await tab.click();
      await page.waitForTimeout(500);
      if ((await tab.getAttribute('aria-selected')) !== 'true') fail(`${where} ${label}`, 'the sub-tab did not open on a click');
      count += 1;
      await doTab(label);
    }
  };
  if (!tops) await walkSubtabs('');
  for (let t = 0; t < tops; t += 1) {
    const top = page.locator('[data-gate-top] > [role="tab"]').nth(t);
    const topLabel = ((await top.textContent()) || `view ${t + 1}`).trim();
    await top.click();
    await page.waitForTimeout(500);
    if ((await top.getAttribute('aria-selected')) !== 'true') fail(`${where} ${topLabel}`, 'the tab did not open on a click');
    await walkSubtabs(topLabel);
  }
  return count;
}

/** The footer's wrapped height, in lines of its own text, and any separator left alone at a gap. */
async function footerLines(page) {
  return page.evaluate(() => {
    const meta = document.querySelector('.site-footer .footer-meta');
    if (!meta) return null;
    // Rows by height, not by distinct tops: the version label is set smaller, so its top sits a few
    // pixels off the rest of a single row, and counting tops called one row two.
    const lh = parseFloat(getComputedStyle(meta).lineHeight) || parseFloat(getComputedStyle(meta).fontSize) * 1.5;
    const height = meta.getBoundingClientRect().height;
    // Shell defect 14: the shell pushes the version right with an auto margin and leaves its "·" behind.
    const gap = parseFloat(getComputedStyle(meta).columnGap) || 12;
    const items = [...meta.children].filter((el) => el.getClientRects().length > 0);
    const dangling = [];
    items.forEach((el, i) => {
      if (el.getAttribute('aria-hidden') !== 'true') return;
      const r = el.getBoundingClientRect();
      const after = (items[i - 1]?.textContent || '').trim();
      for (const nb of [items[i - 1], items[i + 1]]) {
        if (!nb) return void dangling.push(`after "${after}", at an end of the footer`);
        const q = nb.getBoundingClientRect();
        const apart = Math.max(q.left - r.right, r.left - q.right);
        const offRow = Math.abs(q.top + q.bottom - r.top - r.bottom) / 2 > lh / 2;
        if (apart > 2 * gap + 2 || offRow) return void dangling.push(`after "${after}", ${Math.round(apart)}px from its neighbour`);
      }
    });
    return { rows: Math.max(1, Math.round(height / lh)), height: Math.round(height), lh: Math.round(lh), dangling };
  });
}

/** Inline citations written back to back, which render as "(A)(B)". */
async function adjacentCitations(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('cite.cite-inline')]
      .filter((c) => c.previousSibling instanceof Element && c.previousSibling.matches('cite.cite-inline'))
      .map((c) => `${c.previousSibling.textContent}${c.textContent}`),
  );
}

/** What the page says about itself, read from the DOM rather than guessed from pixels. */
async function inspect(page) {
  return page.evaluate(() => {
    const de = document.documentElement;
    const charts = [...document.querySelectorAll('[data-chart]')].map((el) => ({
      chart: el.getAttribute('data-chart'),
      declared: Object.fromEntries(
        [...el.attributes]
          .filter((a) => a.name.startsWith('data-chart-'))
          .map((a) => [a.name.replace('data-chart-', ''), Number(a.value)]),
      ),
      width: Math.round(el.getBoundingClientRect().width),
      height: Math.round(el.getBoundingClientRect().height),
    }));
    // Read the settings back from where the shell keeps them, rather than from a class name that
    // might be stale or from a colour sample that cannot tell a dark page from a dark image.
    let stored = {};
    try {
      stored = { lang: localStorage.getItem('caos.lang'), theme: localStorage.getItem('caos.theme') };
    } catch {
      stored = {};
    }
    return {
      title: document.title,
      lang: stored.lang || 'en',
      theme: de.getAttribute('data-theme') || stored.theme || getComputedStyle(de).colorScheme,
      overflowX: de.scrollWidth > window.innerWidth + 1,
      bodyText: (document.body.innerText || '').trim().length,
      panels: [...document.querySelectorAll('.fr-panel, [data-plot]')].map((el) => ({
        id: el.getAttribute('data-panel') || '',
        heading: el.querySelector('h3')?.textContent?.trim() || '',
        height: Math.round(el.getBoundingClientRect().height),
      })),
      brokenPanels: [...document.querySelectorAll('.fr-panel-error')].map(
        (el) => el.closest('.fr-panel')?.querySelector('h3')?.textContent?.trim() || '?',
      ),
      charts,
      benchHoles: document.querySelector('[data-bench-holes]')?.getAttribute('data-bench-holes') ?? null,
      benchHolesVisible:
        document.querySelector('[data-bench-holes-visible]')?.getAttribute('data-bench-holes-visible') ??
        null,

      // ADR-0071, measured rather than judged by eye.
      //
      // `documentElement` is the WRONG element to ask about scrolling here: the shell makes `body`
      // the scroll container, so the root stays exactly the viewport height on every route and a
      // check against it passes whatever the page does. Ask the real scroller.
      bodyOverflowY: document.body.scrollHeight - document.body.clientHeight,
      // Shell known defect 4: the language the DOCUMENT declares, which is what a screen reader and
      // a search engine read. The setting in storage is not evidence of it.
      docLang: document.documentElement.lang,
      font: getComputedStyle(document.body).fontFamily,
      bodyOverflowX: document.body.scrollWidth - document.body.clientWidth,
      // Rule 6: every CONTROL in the rail is reachable without scrolling it. The reading pane inside
      // the rail may scroll, because it is reading and not controls.
      railControlsBelowFold: (() => {
        const controls = [...document.querySelectorAll('[data-rail] select, [data-rail] input, [data-rail] [role="tab"], [data-rail] button')].filter(
          (el) => el.getClientRects().length,
        );
        if (!controls.length) return null;
        const lowest = Math.max(...controls.map((el) => el.getBoundingClientRect().bottom));
        return Math.max(0, Math.round(lowest - window.innerHeight));
      })(),
      // A typed number the reader cannot read whole: a field narrower than its own text (0.17.000: one shrank to a sliver).
      fieldsCut: [...document.querySelectorAll('[data-rail] input[type="text"]')]
        .filter((el) => el.getClientRects().length && (el.clientWidth < 16 || el.scrollWidth > el.clientWidth + 1))
        .map((el) => `${el.getAttribute('aria-label') || el.name || '?'} "${el.value}" in ${el.clientWidth}px`)
        .slice(0, 6),
      // Rule 7: a categorised one-of-N choice is a select with optgroups, not N buttons.
      caseSelectOptgroups: document.querySelector('select[data-control="case"]')?.querySelectorAll('optgroup').length ?? null,
      // ADR-0017 rule 1: the shell owns the width. A page root that is not `.page-body` has picked
      // its own, which is the divergence that ADR banned by name.
      pageRoot: (() => {
        const el = document.querySelector('.page-body');
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return {
          wide: el.classList.contains('wide'),
          gutterLeft: Math.round(b.left),
          gutterRight: Math.round(window.innerWidth - b.right),
        };
      })(),
      benchDisclaimer: !!document.querySelector('[data-bench-disclaimer]'),
      // Per TABLIST, not across every tab on the page. There are two tablists on the App route now,
      // the workbench tabs and the rail's two sections, and counting the distinct tops of all of
      // them together reported "the tab strip wrapped onto 2 rows" for two strips that were each
      // perfectly on one row. ADR-0071 rule 4 is about one strip wrapping, not about how many
      // strips exist.
      tabs: [...(document.querySelector('[data-instrument] [role="tablist"]')?.querySelectorAll('[role="tab"]') ?? [])].map((t) => t.textContent?.trim()),
      tabRows: Math.max(
        0,
        ...[...document.querySelectorAll('[role="tablist"]')].map(
          (list) =>
            new Set(
              [...list.querySelectorAll('[role="tab"]')].map((t) =>
                Math.round(t.getBoundingClientRect().top),
              ),
            ).size,
        ),
      ),
      // The shell's tablist hides vertical overflow, so a strip squeezed by a tall panel cuts its tabs.
      clippedTabRows: [...document.querySelectorAll('[role="tablist"]')]
        .filter((list) => list.getClientRects().length && list.scrollHeight > list.clientHeight + 1)
        .map((list) => `${list.querySelector('[role="tab"]')?.textContent?.trim()}: ${list.clientHeight}px of ${list.scrollHeight}px`),
      // Text an ellipsis cuts must carry its whole text where a pointer reaches it.
      truncated: [...document.querySelectorAll('body *')]
        .filter(
          (el) =>
            el.childElementCount === 0 &&
            el.getClientRects().length &&
            el.scrollWidth > el.clientWidth + 1 &&
            getComputedStyle(el).textOverflow === 'ellipsis' &&
            el.getAttribute('title') !== el.textContent.trim(),
        )
        .map((el) => el.textContent.trim().slice(0, 48)),
      // A table is cut when one of its cells reaches past what its container shows. The cells are measured, not the
      // table's box: the tables compute display: block with max-width: 100%, so the box always fits while nowrap
      // headers push the cells out of it, and the scroller around it then has nothing to scroll (issue #85, five
      // verdict tables cut by 13 to 361 px at 1080 px on 0.13.000). A table declared wide (.fr-table-wide) inside a
      // declared scroller may reach past the visible edge as long as scrolling reaches its last cell; any other
      // table must show every cell.
      tablesCut: [...document.querySelectorAll('table.fr-table')]
        .filter((t) => t.getClientRects().length)
        .map((t) => {
          const scroller = t.closest('.fr-scroll-x');
          const box = scroller || t.parentElement;
          const left = box.getBoundingClientRect().left;
          const cells = [...t.querySelectorAll('th, td')].filter((c) => c.getClientRects().length);
          const reach = cells.length ? Math.max(...cells.map((c) => c.getBoundingClientRect().right)) - left : 0;
          const shown = t.classList.contains('fr-table-wide') && scroller ? box.scrollWidth : box.clientWidth;
          return { t, reach, shown };
        })
        .filter(({ reach, shown }) => reach > shown + 1)
        .map(({ t, reach, shown }) => `${t.closest('[class*="fr-"]:not(table)')?.className || 'table'}: cells reach ${Math.round(reach)}px of ${shown}px shown`),
      // Rows with the same scores read as models that agree; arms that share a mean size get no row.
      duplicateArmRows: (() => {
        const seen = new Map();
        const dup = [];
        for (const tr of document.querySelectorAll('.fr-armtable tbody tr')) {
          const cells = [...tr.cells].map((c) => c.textContent.trim());
          const key = cells.slice(1).join('|');
          if (seen.has(key)) dup.push(`${seen.get(key)} = ${cells[0]}`);
          else seen.set(key, cells[0]);
        }
        return dup;
      })(),
      // A chart axis whose labels repeat their neighbour is broken. Until 0.07.000 every null tick of the
      // distribution chart's log axis was formatted as "0mm", on the live site too, and nothing caught it.
      repeatedTicks: [...document.querySelectorAll('[data-ticks-repeat]')]
        .filter((el) => el.getClientRects().length && Number(el.getAttribute('data-ticks-repeat')) > 0)
        .map((el) => `${el.closest('[data-chart]')?.getAttribute('data-chart') ?? 'chart'}: ${el.getAttribute('data-ticks-repeat')} repeated labels`),
      // HY-001: one unit per column. Until 0.06.000 the unit was picked by magnitude, which put
      // "22 mm" above "11.0 cm" in the model comparison's RMSE column, so a reader comparing two
      // rows compared two units first.
      mixedUnits: (() => {
        const unitOf = (text) => /^[-+\u2212]?\d[\d.,]*\s*(mm|cm|m)$/.exec(text.trim())?.[1] ?? null;
        const out = [];
        for (const table of document.querySelectorAll('table')) {
          if (!table.getClientRects().length) continue;
          const columns = new Map();
          for (const tr of table.querySelectorAll('tbody tr')) {
            [...tr.cells].forEach((cell, i) => {
              const unit = unitOf(cell.textContent || '');
              if (!unit) return;
              if (!columns.has(i)) columns.set(i, new Set());
              columns.get(i).add(unit);
            });
          }
          for (const [i, units] of columns) {
            if (units.size < 2) continue;
            const head = table.querySelector('thead tr')?.cells[i]?.textContent?.trim() || `column ${i + 1}`;
            out.push(`${head}: ${[...units].join(' and ')}`);
          }
        }
        return out;
      })(),
      // HY-002: no band of empty rail above its last control. The reading pane grew to fill the rail
      // until 0.06.000, so on a short case the full-screen link sat at the bottom of the screen under
      // an empty band. The pane's box reached the link, so its VISIBLE bottom is measured: its last
      // child's bottom plus that child's margin and the pane's own padding and border.
      railGaps: (() => {
        const rail = document.querySelector('[data-rail]');
        if (!rail) return null;
        const items = [...rail.children].filter((el) => el.getClientRects().length);
        const visibleBottom = (el) => {
          const box = el.getBoundingClientRect();
          const kids = [...el.children].filter((c) => c.getClientRects().length);
          if (!kids.length) return box.bottom;
          const last = kids.reduce((a, b) => (b.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? b : a));
          const own = getComputedStyle(el);
          const content =
            last.getBoundingClientRect().bottom +
            parseFloat(getComputedStyle(last).marginBottom) +
            parseFloat(own.paddingBottom) +
            parseFloat(own.borderBottomWidth);
          return Math.min(box.bottom, content);
        };
        const gaps = items.slice(1).map((el, i) => Math.round(el.getBoundingClientRect().top - visibleBottom(items[i])));
        if (gaps.length < 2) return null;
        return { last: gaps[gaps.length - 1], others: Math.max(...gaps.slice(0, -1)) };
      })(),
    };
  });
}

// GATE_CHANNEL=chrome runs on the installed Google Chrome instead of Playwright's pinned build, for a
// machine where that build is not downloaded. CI leaves it unset and uses the pinned build.
const browser = await chromium.launch(
  process.env.GATE_CHANNEL ? { channel: process.env.GATE_CHANNEL } : {},
);

for (const [w, h] of VIEWPORTS) {
  for (const theme of ['light', 'dark']) {
    for (const lang of ['en', 'es']) {
      if (!PART.takes()) continue;
      const context = await browser.newContext({
        viewport: { width: w, height: h },
        colorScheme: theme,
        locale: lang === 'es' ? 'es-CL' : 'en-GB',
      });
      // Settings go in before any page script runs: a reload after setting them cancelled the first
      // route's own data fetch on a cold cache (net::ERR_ABORTED), a race of the gate, not the site.
      await context.addInitScript(
        ([t, l]) => {
          localStorage.setItem('caos.theme', t);
          localStorage.setItem('caos.lang', l);
        },
        [theme, lang],
      );
      // GATE_FONTS=dejavu sets text in the deploy runner's fonts (DejaVu Sans; Courier New has Liberation
      // Mono's metrics), so a Windows run sees the wraps that only the Linux gate saw before.
      if (process.env.GATE_FONTS === 'dejavu') {
        await context.addInitScript(() => {
          document.addEventListener('DOMContentLoaded', () => {
            const style = document.createElement('style');
            style.textContent =
              ':root{--font-sans:"DejaVu Sans",sans-serif !important;--font-mono:"Courier New",monospace !important}';
            document.head.appendChild(style);
          });
        });
      }
      const page = await context.newPage();
      const problems = [];
      page.on('console', (m) => {
        if (m.type() === 'error' && !IGNORE.some((r) => r.test(m.text()))) problems.push(m.text());
      });
      page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
      page.on('requestfailed', (r) => {
        if (!IGNORE.some((x) => x.test(r.url())))
          problems.push(`request failed (${r.failure()?.errorText ?? 'no reason given'}): ${r.url()}`);
      });
      // A 404 is a SUCCESSFUL http exchange, so requestfailed never sees it. And on a static host
      // with a single-page fallback, a missing artifact comes back as the app's own index.html with
      // a 200, which a status check cannot see either. Both were real here: the data paths were
      // written relative, so they resolved under the current route and 404ed on every page except
      // the landing one, while a dev server answered the same wrong URL with HTML and a 200 and hid
      // it completely. So this checks the status AND, for a data URL, that what came back is JSON.
      page.on('response', async (r) => {
        const url = r.url();
        if (IGNORE.some((x) => x.test(url))) return;
        if (r.status() >= 400) {
          problems.push(`${r.status()} on ${url}`);
          return;
        }
        if (/\/data\//.test(url) && !/\.(png|jpg|svg|woff2?)/.test(url)) {
          const type = r.headers()['content-type'] || '';
          if (!/json/i.test(type)) {
            problems.push(`${url} came back as ${type || 'no content-type'} rather than JSON`);
          }
        }
      });

      for (const route of ROUTES) {
        const where = `${w}x${h} ${theme} ${lang} ${route}`;
        problems.length = 0;
        // The shell persists both settings under the EXACT keys the init script writes. The first
        // version of this gate guessed 'caos-lang' and 'caos-theme' with hyphens, so every "es" run
        // rendered English and the gate reported passing checks in a language it had never displayed.
        // A gate has to verify its own subject, which is why the language is asserted below.
        await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(1200);

        const info = await inspect(page);

        if (info.lang !== lang) fail(where, `asked for ${lang} and the page is in ${info.lang}`);
        if (info.docLang !== lang)
          fail(where, `the page reads ${lang} but the document declares lang="${info.docLang}"`);
        if (process.env.GATE_FONTS === 'dejavu' && !info.font.includes('DejaVu'))
          fail(where, `asked for the runner's fonts and the page is set in ${info.font}`);

        // Shell known defect 1: the document cannot scroll. Measured the way the defect record says,
        // with the content height taken through <body> as well, because the defect is precisely what
        // pins documentElement.scrollHeight to the viewport and makes a tall page look like it fits.
        const isLanding = route === '/';
        const isApp = route.startsWith('/app');
        if (isLanding) {
          // The landing: the root opens the Introduction (shell Landing), and the header order puts the App first.
          const here = new URL(page.url()).pathname.replace(/\/$/, '');
          if (here !== '/introduction') fail(where, `the root opened ${here || '/'}, not /introduction`);
          else pass(`${where} landing`, 'the root opens the Introduction');
          const order = await page.evaluate(() =>
            [...document.querySelectorAll('header nav a')].map((a) => new URL(a.href).pathname.replace(/\/$/, '')),
          );
          const want = ['/app', '/introduction', '/methodology', '/implementation', '/experiments', '/benchmark'];
          if (order.join() !== want.join()) fail(where, `the header order is ${order.join(' ')}, not ${want.join(' ')}`);
          else pass(`${where} header order`, 'App, Introduction, Methodology, Implementation, Experiments, Benchmark');
        }
        const isStory = route.startsWith('/story/');
        if (!isLanding && !isApp && !isStory) {
          const scroll = await page.evaluate(() => {
            const content = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
            const tall = content > window.innerHeight + 2;
            window.scrollTo(0, 1200);
            const moved = window.scrollY;
            window.scrollTo(0, 0);
            return { tall, moved, content };
          });
          if (scroll.tall && scroll.moved <= 0)
            fail(where, `${scroll.content}px of content and scrollTo moved 0px, so the document cannot scroll`);
        }
        if (info.theme !== theme) fail(where, `asked for the ${theme} theme and the page is ${info.theme}`);

        if (problems.length) fail(where, problems.slice(0, 3).join(' | '));
        else if (info.overflowX) fail(where, 'the document scrolls horizontally');
        else if (info.bodyText < 400) fail(where, `only ${info.bodyText} characters rendered`);
        else if (info.brokenPanels.length)
          fail(where, `panel error boundary fired: ${info.brokenPanels.join(', ')}`);
        else pass(where, `${info.panels.length} panels, ${info.charts.length} charts`);

        // ADR-0071 and ADR-0017, asserted. These were all failing before 0.03.000, and none of them
        // was visible from any check that did not open a browser at a stated size.
        if (!info.pageRoot && isStory) {
          // an immersive stage is not a page: it fills the viewport and the shell gate measures it (G21)
        } else if (!info.pageRoot) {
          fail(where, 'the page root is not the shell .page-body, so this route picked its own width');
        } else if (!info.pageRoot.wide && Math.abs(info.pageRoot.gutterLeft - info.pageRoot.gutterRight) > 2) {
          fail(
            where,
            `capped but not centred: ${info.pageRoot.gutterLeft}px left against ` +
              `${info.pageRoot.gutterRight}px right`,
          );
        }
        if (info.bodyOverflowX > 1) fail(where, `the page is ${info.bodyOverflowX}px wider than the screen`);
        if (info.truncated.length) fail(where, `text cut with no title: ${info.truncated.join(' | ')}`);
        if (info.mixedUnits.length) fail(where, `a size column mixes units: ${info.mixedUnits.join(' | ')}`);
        if (info.repeatedTicks.length) fail(where, `an axis repeats its labels: ${info.repeatedTicks.join(' | ')}`);

        if (isApp) {
          // The App route is locked to the viewport, so NOTHING may scroll the page itself.
          if (info.bodyOverflowY > 2) fail(where, `the App route scrolls the page by ${info.bodyOverflowY}px`);
          if (info.railControlsBelowFold === null) fail(where, 'the rail has no controls to check');
          else if (info.railControlsBelowFold > 0)
            fail(where, `${info.railControlsBelowFold}px of rail controls below the fold (ADR-0071 rule 6)`);
          if (!info.caseSelectOptgroups)
            fail(where, 'the case control is not a select with optgroups (ADR-0071 rule 7)');
          if (!info.railGaps) fail(where, 'the rail has too few controls to measure its gaps');
          else if (info.railGaps.last > info.railGaps.others + 4)
            fail(where, `${info.railGaps.last}px of empty rail above its last control, against ${info.railGaps.others}px between the others`);
          else pass(`${where} rail`, `${info.railGaps.last}px above the last control, ${info.railGaps.others}px between the others`);
        }

        for (const chart of info.charts) {
          const total = Object.values(chart.declared).reduce((a, b) => a + b, 0);
          if (!total) fail(where, `the ${chart.chart} chart declared nothing drawn`);
          if (chart.width < 200 || chart.height < 120)
            fail(where, `the ${chart.chart} chart is ${chart.width}x${chart.height}, too small to read`);
        }

        if (SHOTS) {
          const name = `${route.replace(/\//g, '_') || '_root'}-${theme}-${lang}-${w}x${h}.png`;
          await page.screenshot({ path: `${SHOTS}/${name}`, fullPage: false });
        }

        // Documentation routes at the reading width: the footer is one line, and every sub-tab is
        // opened and every figure in it measured. Figures scale with their viewBox, so their text
        // geometry does not depend on the viewport; one width is enough.
        // The root is the Introduction again (checked as /introduction), so only the other routes are swept.
        const isDoc = !isLanding && !isApp && !isStory;
        if (isDoc && w === 1600) {
          const footer = await footerLines(page);
          if (!footer) fail(where, 'no footer');
          else if (footer.rows > 1) fail(where, `the footer wraps onto ${footer.rows} rows (${footer.height}px); ADR-0016 section 2 asks for one`);
          else if (footer.dangling.length) fail(where, `a footer separator stands alone: ${footer.dangling.join(' | ')}`);
          else pass(`${where} footer`, `one row, ${footer.height}px, every separator between two items`);

          const seen = [];
          let sweepChecked = false;
          let quarriesChecked = false;
          const doTab = async (label) => {
            const figures = await measureFigures(page, 'figure svg');
            seen.push(figures.n);
            if (figures.hits.length) fail(`${where} ${label}`, figures.hits.slice(0, 4).join(' | '));
            if (figures.small.length) fail(`${where} ${label}`, figures.small.slice(0, 3).join(' | '));
            const ids = await printedIds(page);
            if (ids.length) fail(`${where} ${label}`, `an internal arm id is printed: ${ids.slice(0, 3).join(' | ')}`);
            const runTogether = await adjacentCitations(page);
            if (runTogether.length) fail(`${where} ${label}`, `citations with no space between: ${runTogether.slice(0, 3).join(' | ')}`);
            const info = await inspect(page);
            if (info.brokenPanels.length) fail(`${where} ${label}`, `panel error boundary fired: ${info.brokenPanels.join(', ')}`);
            if (info.mixedUnits.length) fail(`${where} ${label}`, `a size column mixes units: ${info.mixedUnits.join(' | ')}`);
            // Issue #85: the documentation pages carry the verdict tables; until 0.13.001 only the App's tabs were measured.
            if (info.tablesCut.length) fail(`${where} ${label}`, `a table is wider than its container: ${info.tablesCut.join(' | ')}`);
            // EN-008: the published-reproductions sub-tab carries the network's width sweep, drawn and declared.
            if (route.startsWith('/benchmark') && /published reproductions|reproducciones publicadas/i.test(label)) {
              sweepChecked = true;
              const sweep = await page.evaluate(() => {
                const el = document.querySelector('[data-width-sweep]');
                if (!el) return null;
                const chart = el.querySelector('[data-chart]');
                const drawn = chart
                  ? [...chart.attributes]
                      .filter((a) => a.name.startsWith('data-chart-'))
                      .reduce((sum, a) => sum + (Number(a.value) || 0), 0)
                  : 0;
                return { widths: Number(el.getAttribute('data-width-sweep')) || 0, drawn };
              });
              if (!sweep) fail(`${where} ${label}`, 'the width sweep is not on the published-reproductions sub-tab');
              else if (!sweep.widths || !sweep.drawn)
                fail(`${where} ${label}`, `the width sweep declares ${sweep.widths} widths and its chart ${sweep.drawn} drawn`);
              else pass(`${where} ${label} width sweep`, `${sweep.widths} widths drawn`);
              // PM-106: the five-site table of the two published sieve-fitted models declares its sites and models.
              const sieved = await page.evaluate(() => !!document.querySelector('table[data-sieved-sites="5"][data-sieved-models="4"]'));
              if (!sieved) fail(`${where} ${label}`, 'the five-site table of the sieve-fitted models does not declare 5 sites and 4 models');
              else pass(`${where} ${label} sieve-fitted table`, '5 sites, 4 models');
            }
            // EQ-011 (features/external-quarries): every arm at the quarries outside the corpus, one row per arm and the null.
            if (route.startsWith('/benchmark') && /every arm|cada predictor/i.test(label)) {
              quarriesChecked = true;
              const table = await page.evaluate(() => {
                const el = document.querySelector('table[data-external-sites="5"]');
                return el ? { arms: Number(el.getAttribute('data-external-arms')), rows: el.querySelectorAll('tbody tr').length } : null;
              });
              if (!table) fail(`${where} ${label}`, 'the table of every arm at the five external quarries is not drawn');
              else if (!table.arms || table.rows !== table.arms + 1)
                fail(`${where} ${label}`, `the external scores declare ${table.arms} arms and draw ${table.rows} rows, not the arms and the null`);
              else pass(`${where} ${label} external quarries`, `${table.arms} arms and the null on 5 quarries`);
            }
            for (const chart of info.charts) {
              const total = Object.values(chart.declared).reduce((a, b) => a + b, 0);
              if (!total) fail(`${where} ${label}`, `the ${chart.chart} chart declared nothing drawn`);
            }
            if (SHOTS) {
              const name = `${route.replace(/\//g, '_')}-${label.replace(/[^a-z0-9]+/gi, '-')}-${theme}-${lang}.png`;
              await page.screenshot({ path: `${SHOTS}/${name}`, fullPage: true });
            }
          };
          const count = await walkTabs(page, where, doTab);
          // A renamed sub-tab must not skip the check silently.
          if (route.startsWith('/benchmark') && !sweepChecked)
            fail(where, 'no sub-tab named "Published reproductions" ("Reproducciones publicadas") to check the width sweep on');
          if (route.startsWith('/benchmark') && !quarriesChecked) fail(where, 'no sub-tab named "Every arm" ("Cada predictor") to check the external quarries on');
          pass(`${where} figures`, `${count} panels, ${seen.reduce((a, b) => a + b, 0)} figures measured`);
          problems.length = 0;
        }
      }

      // The product's old links still arrive (0.08.000), once per theme and language at 1280 px.
      if (w === 1280) {
        const legacy = async (label, path, expect) => {
          const where = `${w}x${h} ${theme} ${lang} legacy ${label}`;
          problems.length = 0;
          await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 });
          await page.waitForTimeout(1200);
          const url = new URL(page.url());
          const got = await page.evaluate(() => ({
            workbenchCase: document.querySelector('[data-case-workbench]')?.getAttribute('data-case') ?? null,
            focus: !!document.querySelector('[data-focus-shell]'),
            group: document.querySelector('[data-focus-group]')?.getAttribute('data-focus-group') ?? null,
            error: !!document.querySelector('.fr-error'),
          }));
          const bad = expect(url, got);
          if (bad) fail(where, bad);
          else pass(where, `${path} arrives as ${url.pathname}${url.search}`);
        };
        await legacy('app link', `/?case=${LEGACY_CASE}`, (u, g) =>
          u.pathname.replace(/\/$/, '') !== '/app' || u.searchParams.get('case') !== LEGACY_CASE
            ? `arrived at ${u.pathname}${u.search}, not the App on ${LEGACY_CASE}`
            : g.focus
              ? 'the App link opened Focus mode'
              : g.workbenchCase !== LEGACY_CASE ? `the workbench shows ${g.workbenchCase}, not ${LEGACY_CASE}` : null,
        );
        await legacy('focus link', `/focus/${LEGACY_CASE}`, (u, g) =>
          u.pathname.replace(/\/$/, '') !== '/app' || u.searchParams.get('case') !== LEGACY_CASE || u.searchParams.get('focus') !== '1'
            ? `arrived at ${u.pathname}${u.search}, not /app?case=${LEGACY_CASE}&focus=1`
            : !g.focus
              ? 'the App did not open in Focus mode'
              : g.workbenchCase !== LEGACY_CASE ? `Focus shows ${g.workbenchCase}, not ${LEGACY_CASE}` : g.group !== 'predict' ? `Focus opened the ${g.group} group, not predict` : null,
        );
        await legacy('unknown case', '/?case=no-such-case', (u, g) =>
          u.pathname.replace(/\/$/, '') !== '/app' ? `arrived at ${u.pathname}, not /app` : !g.error ? 'an unknown case shows no error state' : null,
        );
      }

      // The architecture modal, once per theme and language at the reading width.
      if (w === 1600) {
        const where = `${w}x${h} ${theme} ${lang} architecture`;
        await page.goto(BASE + '/introduction', { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(800);
        // The label is "Architecture / How it works" in English and "Arquitectura / Cómo funciona" in
        // Spanish; the first version of this check matched only the English spelling.
        const open = page.locator('header button[aria-label*="rchitect"], header button[aria-label*="rquitect"]');
        if (!(await open.count())) {
          fail(where, 'no architecture button in the header');
        } else {
          await open.first().click();
          await page.waitForTimeout(900);
          const modalTabs = page.locator('[role="dialog"] [role="tab"]');
          const n = await modalTabs.count();
          let measured = 0;
          for (let i = 0; i < Math.max(n, 1); i += 1) {
            if (n) {
              await modalTabs.nth(i).click();
              await page.waitForTimeout(700);
            }
            const figures = await measureFigures(page, '[role="dialog"] svg');
            measured += figures.n;
            if (figures.hits.length) fail(`${where} tab ${i + 1}`, figures.hits.slice(0, 4).join(' | '));
          }
          if (!measured) fail(where, 'the modal showed no drawing');
          else pass(where, `${n} tabs, ${measured} drawings measured`);
          await page.keyboard.press('Escape');
        }
      }

      // The workbench, tab by tab. A route that renders is not the same as a route that works.
      problems.length = 0;
      await page.goto(BASE + '/app', { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(1200);
      const groupTabs = page.locator('[data-instrument] [role="tablist"]').first().locator('[role="tab"]');
      const groupCount = await groupTabs.count();
      if (groupCount !== TABS.length) fail(`${w}x${h} ${theme} ${lang} workbench`, `${groupCount} groups on the default case, not ${TABS.length}`);
      for (let g = 0; g < groupCount; g += 1) {
        const tab = TABS[g] ?? `group-${g}`;
        await groupTabs.nth(g).click();
        await page.waitForTimeout(900);
        const subTabs = page.locator('[data-instrument] [role="tabpanel"] [role="tablist"] [role="tab"]');
        const subCount = await subTabs.count();
        for (let k = 0; k < Math.max(1, subCount); k += 1) {
          let subLabel = '';
          if (subCount) {
            subLabel = ((await subTabs.nth(k).textContent()) || `sub ${k + 1}`).trim();
            await subTabs.nth(k).click();
            await page.waitForTimeout(900);
          }
          const where = `${w}x${h} ${theme} ${lang} tab:${tab}${subLabel ? ` > ${subLabel}` : ''}`;
          const bench = /bench|banco/i.test(subLabel);
          const info = await inspect(page);
          if (problems.length) fail(where, problems.slice(0, 2).join(' | '));
          else if (info.brokenPanels.length) fail(where, `panel error boundary fired: ${info.brokenPanels.join(', ')}`);
          else if (info.tabRows !== 1) fail(where, `the tab strip wrapped onto ${info.tabRows} rows`);
          else if (info.clippedTabRows.length) fail(where, `a tab strip is cut: ${info.clippedTabRows.join(' | ')}`);
          else if (info.tablesCut.length) fail(where, `a table is wider than its container: ${info.tablesCut.join(' | ')}`);
          else if (info.truncated.length) fail(where, `text cut with no title: ${info.truncated.join(' | ')}`);
          else if (info.duplicateArmRows.length) fail(where, `comparison rows with identical scores: ${info.duplicateArmRows.join(' | ')}`);
          else if (info.mixedUnits.length) fail(where, `a size column mixes units: ${info.mixedUnits.join(' | ')}`);
          else if (info.repeatedTicks.length) fail(where, `an axis repeats its labels: ${info.repeatedTicks.join(' | ')}`);
          else if (info.railControlsBelowFold > 0) fail(where, `${info.railControlsBelowFold}px of rail controls below the fold (ADR-0071 rule 6)`);
          else if (!info.panels.length && !info.charts.length && info.benchHoles === null && tab !== 'context')
            fail(where, 'the view rendered neither a panel nor a chart');
          else
            pass(where, `${info.panels.length} views, ${info.charts.length} charts` + (info.benchHoles !== null ? `, ${info.benchHoles} holes` : ''));

          // The App's drawn views, measured as the documentation figures are: no label outside its drawing, no
          // label on another. Until 0.07.000 only figures were measured, and the model view shipped labels cut
          // at the card's edge in Spanish ("dio clásico, limitado al bloque in situ") and ticks printed over one
          // another ("19 cm37 cm"), under a green gate. Canvas-drawn charts carry no text elements to measure.
          const drawn = await measureFigures(page, '[data-instrument] svg[data-chart]');
          if (drawn.small.length) fail(`${where} drawings`, drawn.small.slice(0, 3).join(' | '));
          if (drawn.hits.length) fail(`${where} drawings`, `${drawn.hits.length} label fault(s): ${drawn.hits.slice(0, 3).join(' | ')}`);
          else if (drawn.n) pass(`${where} drawings`, `${drawn.n} measured`);

          if (bench && !info.benchDisclaimer) fail(where, 'the 3D bench lost its timing disclaimer');
          if (bench && info.benchHolesVisible !== null) {
            // The hole COUNT was true while nothing was visible: the columns were drawn inside an opaque block, so
            // the element said 18 and the tab showed a featureless slab. Three pixel heuristics were tried against
            // that and every one of them measured something adjacent. The renderer raycasts instead, and the two
            // states separate exactly: 18 visible against 0.
            if (Number(info.benchHolesVisible) < 1) fail(where, 'the bench declares holes but none of them is visible from the camera');
            else pass(`${where} visible`, `${info.benchHolesVisible} of ${info.benchHoles} holes`);
          }
          if (SHOTS) {
            const name = `tab-${tab}${subLabel ? '-' + subLabel.replace(/[^a-z0-9]+/gi, '-') : ''}-${theme}-${lang}-${w}x${h}.png`;
            await page.screenshot({ path: `${SHOTS}/${name}` });
          }
        }
      }

      // RS-005 and RS-004: the response surface declares its grid and cells, and moving its marker (here by the
      // arrow keys, as a keyboard reader would) moves the distribution the Distribution group draws.
      {
        const where = `${w}x${h} ${theme} ${lang} surface`;
        const percentiles = async () => {
          await groupTabs.nth(TABS.indexOf('distribution')).click();
          await page.waitForTimeout(700);
          const curves = page.locator('[data-instrument] [role="tabpanel"] [role="tablist"] [role="tab"]').first();
          if (await curves.count()) await curves.click();
          await page.waitForTimeout(700);
          return (await page.locator('[data-readout="percentiles"]').first().textContent()) ?? '';
        };
        const before = await percentiles();
        await groupTabs.nth(TABS.indexOf('design')).click();
        await page.waitForTimeout(700);
        // The group keeps its open sub-tab, and the walk above left it on the bench: open the surface, its first.
        const surfaceTab = page.locator('[data-instrument] [role="tabpanel"] [role="tablist"] [role="tab"]').first();
        if (await surfaceTab.count()) await surfaceTab.click();
        await page.waitForTimeout(900);
        const surface = page.locator('[data-chart="surface"]').first();
        const declared = await surface
          .evaluate(
            (el) => ({
              grid: Number(el.getAttribute('data-chart-grid')),
              cells: Number(el.getAttribute('data-chart-cells')),
              empty: Number(el.getAttribute('data-chart-empty')),
            }),
            null,
            { timeout: 5000 },
          )
          .catch(() => null);
        if (!declared) fail(where, 'the Design group draws no response surface');
        else if (declared.cells + declared.empty !== declared.grid ** 2)
          fail(where, `the surface declares ${declared.cells} drawn and ${declared.empty} empty cells on a ${declared.grid}x${declared.grid} grid`);
        else pass(where, `${declared.cells} cells drawn, ${declared.empty} empty, on ${declared.grid}x${declared.grid}`);
        if (declared) {
          await surface.focus();
          for (let k = 0; k < 4; k += 1) await page.keyboard.press('ArrowRight');
          await page.waitForTimeout(600);
          const after = await percentiles();
          if (!before || after === before) fail(where, 'moving the design marker did not move the distribution');
          else pass(`${where} marker`, 'the distribution follows the marked design');
        }
      }

      // EQ-009 and EQ-011 (features/external-quarries): the view of every arm on the design says how the imputed anchor did at
      // the quarries outside the corpus, links the section, and keeps every row of its chart inside the drawing.
      try {
        const where = `${w}x${h} ${theme} ${lang} quarries`;
        await groupTabs.nth(TABS.indexOf('design')).click();
        await page.waitForTimeout(700);
        const surfaceTab = page.locator('[data-instrument] [role="tabpanel"] [role="tablist"] [role="tab"]').first();
        if (await surfaceTab.count()) await surfaceTab.click();
        await page.waitForTimeout(900);
        const card = page.locator('figure[data-plot]').filter({ has: page.locator('[data-chart="whatif"]') });
        const got = await card.first().evaluate(
          (el) => {
            const note = el.querySelector('.caos-plot-note')?.textContent ?? '';
            const svg = el.querySelector('[data-chart="whatif"]');
            const box = svg.getBoundingClientRect();
            const texts = [...svg.querySelectorAll('text')].map((t) => t.getBoundingClientRect());
            return {
              sentence: /quarries outside the corpus|canteras fuera del corpus/.test(note),
              link: !!el.querySelector('a[href$="/benchmark?topic=arms"][aria-label]'),
              below: texts.filter((t) => t.bottom > box.bottom + 1).length,
              height: Math.round(box.height),
            };
          },
          null,
          { timeout: 5000 },
        );
        if (!got.sentence) fail(where, 'the view of every arm on the design says nothing of the quarries outside the corpus');
        else if (!got.link) fail(where, 'the view of every arm on the design has no link to the external quarries');
        else if (got.below) fail(where, `${got.below} labels of the arms chart fall below its ${got.height}px drawing`);
        else pass(where, `the sentence, the link and every row inside ${got.height}px`);
      } catch (error) {
        fail(`${w}x${h} ${theme} ${lang} quarries`, `the check could not run: ${String(error.message).split('\n')[0]}`);
      }

      // PM-003 and PM-004 (features/published-sieved-models): the Design group offers the sieve-fitted models for every blast;
      // loading the El Aljibe 2018 B1 preset draws four curves and the measured sieved point, and the view fits its slot. A control
      // that is not there is a failure of this block and never the end of the walk, which would hide every check after it.
      try {
        const where = `${w}x${h} ${theme} ${lang} sieved`;
        await groupTabs.nth(TABS.indexOf('design')).click();
        await page.waitForTimeout(700);
        const tabs = page.locator('[data-instrument] [role="tabpanel"] [role="tablist"] [role="tab"]');
        const tab = tabs.filter({ hasText: /Sieve-fitted models|Modelos de tamizado/ });
        if (!(await tab.count())) {
          fail(where, 'the Design group has no sieve-fitted models sub-tab');
        } else {
          await tab.first().click();
          await page.waitForTimeout(900);
          const read = () =>
            page.evaluate(() => {
              const host = document.querySelector('[data-chart="sieved-curves"]');
              const inner = host?.querySelector('[data-chart="distribution"]');
              const table = document.querySelector('[data-sieved-rows]');
              return {
                lines: host ? Number(host.getAttribute('data-lines')) : null,
                measured: host ? Number(host.getAttribute('data-measured')) : null,
                innerMeasured: inner ? Number(inner.getAttribute('data-chart-measured')) : null,
                rows: table ? Number(table.getAttribute('data-sieved-rows')) : null,
                answered: document.querySelectorAll('[data-sieved-rows] [data-x50-mm]').length,
                sentence: !!document.querySelector('[data-sieved-sentence]'),
                inputs: document.querySelectorAll('[data-sieved-input]').length,
              };
            });
          // The sub-tab opens with the preset loaded: four curves, the measured point and the sentence, before any click.
          const got = await read();
          if (got.rows !== 4 || got.inputs !== 13) fail(where, `the sub-tab declares ${got.rows} rows and ${got.inputs} inputs, not 4 and 13`);
          const preset = page.locator('[data-sieved-action="preset"]');
          if (!(await preset.count()) || (await preset.isDisabled())) {
            fail(where, 'the El Aljibe 2018 B1 preset button is absent or disabled');
          } else {
            if (got.lines !== 4) fail(where, `the opened sub-tab draws ${got.lines} curves, not 4`);
            else if (got.measured !== 1 || got.innerMeasured !== 1) fail(where, 'the opened sub-tab draws no measured sieved point');
            else if (got.answered !== 4) fail(where, `the table answers on ${got.answered} of 4 models on opening`);
            else if (!got.sentence) fail(where, 'the sentence that says whose inputs these are is missing under the table');
            else pass(where, `${got.lines} curves, the measured point and ${got.answered} answers on opening`);
            // The fit of the loaded view, the rail included.
            const info = await inspect(page);
            const drawn = await measureFigures(page, '[data-instrument] svg[data-chart]');
            if (info.tablesCut.length) fail(`${where} fit`, `a table is wider than its container: ${info.tablesCut.join(' | ')}`);
            else if (info.truncated.length) fail(`${where} fit`, `text cut with no title: ${info.truncated.join(' | ')}`);
            else if (info.railControlsBelowFold > 0) fail(`${where} fit`, `${info.railControlsBelowFold}px of rail controls below the fold (ADR-0071 rule 6)`);
            else if (drawn.hits.length) fail(`${where} fit`, `${drawn.hits.length} label fault(s): ${drawn.hits.slice(0, 3).join(' | ')}`);
            else pass(`${where} fit`, 'tables, text and rail fit after the preset');
            // An edit after the preset removes the measured point, and the models still answer.
            await page.locator('[data-sieved-input="burden_m"]').fill('2.7');
            await page.waitForTimeout(600);
            const edited = await read();
            if (edited.measured !== 0 || edited.innerMeasured !== 0) fail(where, 'editing an input after the preset left the measured point drawn');
            else if (edited.lines !== 4) fail(where, `editing the burden left ${edited.lines} curves, not 4`);
            else pass(`${where} edit`, 'the measured point is gone, four curves remain');
            // The inputs survive a change of group and sub-tab.
            await groupTabs.nth(TABS.indexOf('rock')).click();
            await page.waitForTimeout(500);
            await groupTabs.nth(TABS.indexOf('design')).click();
            await page.waitForTimeout(700);
            const kept = await page.locator('[data-sieved-input="burden_m"]').inputValue().catch(() => null);
            if (kept !== '2.7') fail(where, `the inputs did not survive a change of group (burden reads ${kept})`);
            else pass(`${where} kept`, 'the inputs survive a change of group');
            // PM-002: inputs whose mean size leaves the plausible range are refused by the fan variants; the table says why and still fits.
            for (const [key, value] of Object.entries({ burden_m: '5.3900061931054575', spacing_m: '10.198198791997417', bench_height_m: '17.214937259592418', joint_spacing_m: '3.584156133046204', joint_orientation_index: '40', powder_factor_above_grade_kg_m3: '0.10623226988649614', total_powder_factor_kg_m3: '0.6991354734010853', explosive_energy_MJ_kg: '1.824771055011134', p_wave_velocity_m_s: '4528.745352679609', in_row_delay_ms: '13.284562867510271', ucs_MPa: '232.1354347729477', youngs_modulus_GPa: '62.192166071922955', hole_inclination_deg: '21.006878478401568' })) await page.locator(`[data-sieved-input="${key}"]`).fill(value);
            await page.waitForTimeout(600);
            const refused = await read();
            const cells = await page.locator('[data-sieved-rows] [data-refusal="size"]').count();
            const after = await inspect(page);
            if (cells !== 3 || refused.lines !== 1) fail(`${where} refusal`, `${cells} size refusals and ${refused.lines} curves, not 3 and 1`);
            else if (after.tablesCut.length) fail(`${where} refusal`, `a table is wider than its container: ${after.tablesCut.join(' | ')}`);
            else if (after.truncated.length) fail(`${where} refusal`, `text cut with no title: ${after.truncated.join(' | ')}`);
            else if (after.railControlsBelowFold > 0) fail(`${where} refusal`, `${after.railControlsBelowFold}px of rail controls below the fold (ADR-0071 rule 6)`);
            else pass(`${where} refusal`, 'three mean sizes out of range are refused with their reason, one curve remains');
            // From the selected blast starts from empty: the corpus blast carries no rock, delay or energy, so no model draws.
            await page.locator('[data-sieved-action="blast"]').click();
            await page.waitForTimeout(600);
            const fromBlast = await read();
            const lacking = await page.locator('[data-sieved-rows] [data-refusal="missing"]').count();
            const burdenFilled = await page.locator('[data-sieved-input="burden_m"]').inputValue();
            const ucsFilled = await page.locator('[data-sieved-input="ucs_MPa"]').inputValue();
            if (fromBlast.lines !== 0 || lacking !== 4 || burdenFilled === '' || ucsFilled !== '')
              fail(`${where} from blast`, `${fromBlast.lines} curves, ${lacking} models naming what they lack, burden "${burdenFilled}", strength "${ucsFilled}"`);
            else pass(`${where} from blast`, 'only the blast’s values are filled and every model names what it lacks');
            await page.locator('[data-sieved-action="clear"]').click();
            await page.waitForTimeout(400);
            const cleared = await read();
            if (cleared.lines !== 0) fail(where, `Clear left ${cleared.lines} curves`);
            await preset.click();
            await page.waitForTimeout(600);
            const again = await read();
            if (again.lines !== 4 || again.measured !== 1) fail(`${where} preset`, `the preset button draws ${again.lines} curves`);
            else pass(`${where} preset`, 'the preset button draws four curves again');
            // A change of case goes back to the preset, whatever the reader left.
            await page.locator('[data-sieved-action="clear"]').click();
            await page.waitForTimeout(300);
            const caseSelect = page.locator('select[data-control="case"]');
            if (!(await caseSelect.count())) {
              fail(`${where} case`, 'there is no case select to change the case with');
            } else {
              const first = await caseSelect.inputValue();
              const other = await caseSelect.evaluate((el, current) => [...el.options].map((o) => o.value).find((v) => v !== current), first);
              await caseSelect.selectOption(other);
              await page.waitForTimeout(1500);
              const switched = await read();
              if (switched.lines !== 4 || switched.measured !== 1) fail(`${where} case`, `after a change of case the sub-tab draws ${switched.lines} curves, not the preset`);
              else pass(`${where} case`, 'a change of case goes back to the preset');
              await caseSelect.selectOption(first);
              await page.waitForTimeout(1200);
            }
          }
        }
      } catch (err) {
        fail(`${w}x${h} ${theme} ${lang} sieved`, `the walk of the sub-tab stopped: ${String(err?.message ?? err).split('\n')[0]}`);
      }

      // NX-004, NX-006 and NX-008 (features/next-blast): the Design group answers for a mine of the reader's. It opens on an
      // example of three blasts that agree; three that differ must leave a wider interval and a larger gap between like blasts;
      // eight blasts must fit the rail; with nothing typed nothing is answered.
      try {
        const where = `${w}x${h} ${theme} ${lang} next blast`;
        await groupTabs.nth(TABS.indexOf('design')).click();
        await page.waitForTimeout(700);
        const tab = page.locator('[data-instrument] [role="tabpanel"] [role="tablist"] [role="tab"]').filter({ hasText: /The next blast|La próxima voladura/ });
        if (!(await tab.count())) {
          fail(where, 'the Design group has no sub-tab for the next blast');
        } else {
          await tab.first().click();
          await page.waitForTimeout(900);
          const read = () =>
            page.evaluate(() => {
              const chart = document.querySelector('[data-chart="next-blast"]');
              const n = (el, name) => (el ? Number(el.getAttribute(name)) : null);
              const numbers = (sel) => (document.querySelector(sel)?.textContent ?? '').replace(/,/g, '.').match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
              return {
                lines: n(chart, 'data-lines'),
                measured: n(chart, 'data-measured'),
                fired: n(chart, 'data-fired'),
                columns: n(document.querySelector('[data-mine-answer]'), 'data-mine-answer'),
                x50: numbers('[data-mine-x50="own"]')[0],
                interval: numbers('[data-mine-interval="own"]'),
                open: numbers('[data-mine-interval="none"]'),
                gap: numbers('[data-mine-reading="scatter own"]')[0],
                test: document.querySelector('[data-mine-test]')?.getAttribute('data-mine-test') ?? null,
                sentence: (document.querySelector('[data-mine-test]')?.textContent ?? '').length,
                example: !!document.querySelector('[data-mine-example]'),
                seen: !!document.querySelector('[data-mine-seen]'),
                rows: document.querySelectorAll('[data-mine-key="x50_cm"]').length,
                incomplete: document.querySelectorAll('[data-mine-incomplete]').length,
                refusal: !!document.querySelector('[data-mine-none]') && !!document.querySelector('[data-mine-waiting]'),
              };
            });
          // The density is drawn on a canvas, where no text can be measured: the chart declares its own tick labels instead.
          const fits = async (state, answered = true) => {
            const info = await inspect(page);
            const chart = await page.evaluate(() => {
              const el = document.querySelector('[data-chart="next-blast"] .caos-chart');
              return el && { drawn: el.getAttribute('data-drawn'), cut: el.getAttribute('data-ticks-cut'), repeat: el.getAttribute('data-ticks-repeat') };
            });
            if (info.tablesCut.length) fail(`${where} ${state} fit`, `a table is wider than its container: ${info.tablesCut.join(' | ')}`);
            else if (info.truncated.length) fail(`${where} ${state} fit`, `text cut with no title: ${info.truncated.join(' | ')}`);
            else if (info.railControlsBelowFold > 0) fail(`${where} ${state} fit`, `${info.railControlsBelowFold}px of rail controls below the fold (ADR-0071 rule 6)`);
            else if (info.fieldsCut.length) fail(`${where} ${state} fit`, `a field does not show its whole value: ${info.fieldsCut.join(' | ')}`);
            else if (answered && (chart?.drawn !== '1' || chart.cut !== '0' || chart.repeat !== '0')) fail(`${where} ${state} fit`, `the chart declares ${JSON.stringify(chart)}: not drawn, or tick labels cut or repeated`);
            else pass(`${where} ${state} fit`, answered ? 'tables, text, rail and the axes of the chart fit' : 'text and rail fit');
          };
          const act = async (id) => {
            await page.locator(`[data-mine-action="${id}"]`).click();
            await page.waitForTimeout(500);
          };
          const ratio = (r) => r.interval[1] / r.interval[0];
          const alike = await read();
          if (alike.lines !== 2 || alike.measured !== 3 || alike.columns !== 2) fail(where, `the example draws ${alike.lines} lines, ${alike.measured} measured sizes and ${alike.columns} answers, not 2, 3 and 2`);
          else if (!(alike.interval[0] < alike.x50 && alike.x50 < alike.interval[1])) fail(where, `the size ${alike.x50} is outside its own interval ${alike.interval.join(' to ')}`);
          else if (!(ratio(alike) < alike.open[1] / alike.open[0])) fail(where, 'three measured blasts that agree leave the interval as wide as none');
          else if (!alike.example) fail(where, 'nothing says that the numbers of the example are invented');
          else if (alike.test !== '3' || alike.sentence < 80) fail(where, 'the sentence of the declared test is missing beside the answer');
          else pass(where, `two lines, three measured sizes, ${alike.x50} cm in ${alike.interval.join(' to ')}, and what the test found`);
          await fits('example');
          // On the largest screen a short table can leave its tall card empty: the answer must cover the shell gate's floor (G6, 30 percent).
          if (w >= 2400) {
            const share = await page.evaluate(() => {
              const table = document.querySelector('[data-mine-answer]')?.getBoundingClientRect();
              const body = document.querySelector('[data-mine-answer]')?.closest('.caos-plot-body')?.getBoundingClientRect();
              return table && body ? (table.width * table.height) / (body.width * body.height) : 0;
            });
            if (share < 0.3) fail(`${where} card`, `the answer covers ${(100 * share).toFixed(0)} percent of its card (floor 30)`);
            else pass(`${where} card`, `the answer covers ${(100 * share).toFixed(0)} percent of its card`);
          }
          await act('differ');
          const differ = await read();
          if (!(ratio(differ) > ratio(alike)) || !(differ.gap > alike.gap)) fail(`${where} differ`, `three sizes that differ leave the interval at ${differ.interval.join(' to ')} and the gap at ${differ.gap} percent, against ${alike.interval.join(' to ')} and ${alike.gap}`);
          else pass(`${where} differ`, `the interval widens and the gap between like blasts goes from ${alike.gap} to ${differ.gap} percent`);
          await fits('differ');
          // The open case: a blast of a mine the report knows loads with what it measured; a case with no mine says why it cannot.
          const caseSelect = page.locator('select[data-control="case"]');
          const caseButton = page.locator('[data-mine-action="case"]');
          const first = await caseSelect.inputValue();
          for (const [id, loads] of [['real-murgul', true], ['ctrl-oracle', false]]) {
            await caseSelect.selectOption(id);
            await page.waitForTimeout(1500);
            const off = await caseButton.isDisabled();
            if (off === loads) fail(`${where} case`, `"This case" is ${off ? 'disabled' : 'enabled'} on ${id}`);
            else if (!loads && !(await caseButton.getAttribute('title'))) fail(`${where} case`, `"This case" is disabled on ${id} and gives no reason`);
            else if (loads) {
              await act('case');
              const own = await read();
              if (own.fired !== 1 || !own.seen || own.example || !(own.measured > 0)) fail(`${where} case`, `${id} loads ${own.measured} measured blasts, ${own.fired} sizes of the selected blast, and ${own.seen ? 'says' : 'does not say'} that the method learned from it`);
              else pass(`${where} case`, `${id} loads ${own.measured} measured blasts and says the method learned from them`);
              await fits('case');
            } else pass(`${where} case`, `"This case" is disabled on ${id}, with its reason`);
          }
          await caseSelect.selectOption(first);
          await page.waitForTimeout(1200);
          // Eight blasts, the most the rail takes. A row left empty is named and not used.
          await act('alike');
          for (let i = 3; i < 8; i++) await act('add');
          const partly = await read();
          if (partly.rows !== 8 || partly.measured !== 3) fail(`${where} eight`, `${partly.rows} rows and ${partly.measured} used after adding five empty ones, not 8 and 3`);
          for (let i = 3; i < 8; i++)
            for (const [key, value] of Object.entries({ burden_m: '3.125', spacing_m: '3.625', bench_height_m: '11.75', powder_factor_kg_m3: '0.415', x50_cm: `${30 + i}.25` })) await page.locator(`[data-mine-blast="${i}"][data-mine-key="${key}"]`).fill(value);
          await page.waitForTimeout(500);
          const eight = await read();
          const add = page.locator('[data-mine-action="add"]');
          if (eight.measured !== 8 || eight.incomplete !== 0) fail(`${where} eight`, `${eight.measured} of eight whole blasts are used`);
          else if (!(await add.isDisabled()) || !(await add.getAttribute('title'))) fail(`${where} eight`, 'the ninth blast is not refused with its reason');
          else pass(`${where} eight`, 'eight blasts are used and a ninth is refused with its reason');
          await fits('eight');
          await act('clear');
          const cleared = await read();
          if (cleared.lines !== 0 || cleared.columns !== null || !cleared.refusal) fail(`${where} clear`, `Clear left ${cleared.lines} lines and ${cleared.columns} answers`);
          else pass(`${where} clear`, 'with nothing typed nothing is answered, and the view says what it needs');
          await fits('clear', false);
          await act('alike');
        }
      } catch (err) {
        fail(`${w}x${h} ${theme} ${lang} next blast`, `the walk of the sub-tab stopped: ${String(err?.message ?? err).split('\n')[0]}`);
      }

      // SH-007 to SH-012 (features/share-passing): the same view for a mine that measures only the percent of its pile under one
      // size. Percents that differ must widen the interval; a percent over 100 is not used; with no size nothing is answered.
      try {
        const where = `${w}x${h} ${theme} ${lang} percent`;
        const reports = page.locator('select[data-control="mine-reports"]');
        if (!(await reports.count())) {
          fail(where, 'the next blast does not ask what each blast reports');
        } else {
          const selection = () => page.evaluate(() => document.querySelector('[data-case-workbench]')?.getAttribute('data-state-key') ?? null);
          const keyBefore = await selection();
          await reports.selectOption('share');
          await page.waitForTimeout(700);
          const keyAfter = await selection();
          if (!keyAfter || keyAfter === keyBefore) fail(`${where} selection`, `the selection key stays ${keyBefore} when the blasts report a percent`);
          else pass(`${where} selection`, 'what the blasts report is part of the selection');
          const steps = await page.evaluate(async () => {
            const host = document.querySelector('[data-chart="next-share"] .caos-chart');
            const stop = host?.querySelector('[data-chart-focus]');
            const read = [];
            for (const key of ['Home', 'ArrowRight', 'ArrowRight', 'ArrowRight']) {
              stop?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
              await new Promise((r) => setTimeout(r, 80));
              read.push((host?.querySelector('.caos-chart-readout')?.textContent ?? '').trim());
            }
            return read;
          });
          if (steps.some((s) => !s) || new Set(steps).size !== steps.length) fail(`${where} crosshair`, `the arrow keys read the same percent twice: ${steps.join(' | ')}`);
          else pass(`${where} crosshair`, 'each arrow key reads another percent');
          const read = () =>
            page.evaluate(() => {
              const chart = document.querySelector('[data-chart="next-share"]');
              const n = (el, name) => (el ? Number(el.getAttribute(name)) : null);
              const numbers = (cell) => (document.querySelector(`[data-share-cell="${cell}"]`)?.textContent ?? '').replace(/,/g, '.').match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
              return {
                lines: n(chart, 'data-lines'),
                measured: n(chart, 'data-measured'),
                share: numbers('passing own')[0],
                interval: numbers('interval own'),
                open: numbers('interval none'),
                chance: numbers('chance own')[0],
                sentence: (document.querySelector('[data-share-test]')?.textContent ?? '').length,
                example: !!document.querySelector('[data-mine-example]'),
                rows: document.querySelectorAll('[data-mine-key="passing_pct"]').length,
                sizes: document.querySelectorAll('[data-mine-key="x50_cm"]').length,
                incomplete: document.querySelectorAll('[data-mine-incomplete]').length,
                refusal: !!document.querySelector('[data-mine-none]') && !!document.querySelector('[data-mine-waiting]'),
                answers: document.querySelectorAll('[data-share-answer], [data-mine-answer]').length,
              };
            });
          const fits = async (state, answered = true) => {
            const info = await inspect(page);
            const chart = await page.evaluate(() => {
              const el = document.querySelector('[data-chart="next-share"] .caos-chart');
              return el && { drawn: el.getAttribute('data-drawn'), cut: el.getAttribute('data-ticks-cut'), repeat: el.getAttribute('data-ticks-repeat') };
            });
            if (info.tablesCut.length) fail(`${where} ${state} fit`, `a table is wider than its container: ${info.tablesCut.join(' | ')}`);
            else if (info.truncated.length) fail(`${where} ${state} fit`, `text cut with no title: ${info.truncated.join(' | ')}`);
            else if (info.railControlsBelowFold > 0) fail(`${where} ${state} fit`, `${info.railControlsBelowFold}px of rail controls below the fold (ADR-0071 rule 6)`);
            else if (info.fieldsCut.length) fail(`${where} ${state} fit`, `a field does not show its whole value: ${info.fieldsCut.join(' | ')}`);
            else if (answered && (chart?.drawn !== '1' || chart.cut !== '0' || chart.repeat !== '0')) fail(`${where} ${state} fit`, `the chart declares ${JSON.stringify(chart)}: not drawn, or tick labels cut or repeated`);
            else pass(`${where} ${state} fit`, answered ? 'tables, text, fields, rail and the axes of the chart fit' : 'text, fields and rail fit');
          };
          const act = async (id) => {
            await page.locator(`[data-mine-action="${id}"]`).click();
            await page.waitForTimeout(500);
          };
          const wide = (r) => r.interval[1] - r.interval[0];
          const alike = await read();
          if (alike.lines !== 2 || alike.measured !== 3 || alike.answers !== 1 || alike.sizes !== 0) fail(where, `the example draws ${alike.lines} lines and ${alike.measured} measured percents, with ${alike.answers} answers and ${alike.sizes} size cells, not 2, 3, 1 and 0`);
          else if (!(alike.interval[0] < alike.share && alike.share < alike.interval[1] && alike.interval[1] <= 100)) fail(where, `the percent ${alike.share} is outside its own interval ${alike.interval.join(' to ')}`);
          else if (!(wide(alike) < alike.open[1] - alike.open[0])) fail(where, 'three measured percents that agree leave the interval as wide as none');
          else if (!(alike.chance > 0 && alike.chance < 100)) fail(where, `the chance of the percent the reader needs reads ${alike.chance}`);
          else if (!alike.example) fail(where, 'nothing says that the numbers of the example are invented');
          else if (alike.sentence < 80) fail(where, 'the sentence of the declared test is missing beside the answer');
          else pass(where, `two lines, three measured percents, ${alike.share} percent in ${alike.interval.join(' to ')}, and what the test found`);
          await fits('example');
          if (w >= 2400) {
            const cover = await page.evaluate(() => {
              const table = document.querySelector('[data-share-answer]')?.getBoundingClientRect();
              const body = document.querySelector('[data-share-answer]')?.closest('.caos-plot-body')?.getBoundingClientRect();
              return table && body ? (table.width * table.height) / (body.width * body.height) : 0;
            });
            if (cover < 0.3) fail(`${where} card`, `the answer covers ${(100 * cover).toFixed(0)} percent of its card (floor 30)`);
            else pass(`${where} card`, `the answer covers ${(100 * cover).toFixed(0)} percent of its card`);
          }
          await act('differ');
          const differ = await read();
          if (!(wide(differ) > wide(alike))) fail(`${where} differ`, `three percents that differ leave the interval at ${differ.interval.join(' to ')}, against ${alike.interval.join(' to ')}`);
          else pass(`${where} differ`, `the interval widens from ${alike.interval.join(' to ')} to ${differ.interval.join(' to ')}`);
          await fits('differ');
          const last = page.locator('[data-mine-blast="2"][data-mine-key="passing_pct"]');
          await last.fill('140');
          await page.waitForTimeout(500);
          const refused = await read();
          if (refused.measured !== 2 || !refused.incomplete || (await last.getAttribute('aria-invalid')) !== 'true') fail(`${where} over 100`, `a percent of 140 leaves ${refused.measured} blasts in use, not 2, or the field is not marked`);
          else pass(`${where} over 100`, 'a percent of 140 is marked, named and not used');
          await act('alike');
          for (let i = 3; i < 8; i++) await act('add');
          for (let i = 3; i < 8; i++)
            for (const [key, value] of Object.entries({ burden_m: '3.125', spacing_m: '3.625', bench_height_m: '11.75', powder_factor_kg_m3: '0.415', passing_pct: `${80 + i}.25` })) await page.locator(`[data-mine-blast="${i}"][data-mine-key="${key}"]`).fill(value);
          await page.waitForTimeout(500);
          const eight = await read();
          if (eight.rows !== 8 || eight.measured !== 8 || eight.incomplete !== 0) fail(`${where} eight`, `${eight.measured} of ${eight.rows} whole blasts are used`);
          else pass(`${where} eight`, 'eight blasts are used');
          await fits('eight');
          const sieve = page.locator('[data-mine-input="sieve"]');
          await sieve.fill('');
          await page.waitForTimeout(500);
          const bare = await read();
          if (bare.lines !== 0 || bare.answers !== 0 || !bare.refusal) fail(`${where} no size`, `with no size the view still draws ${bare.lines} lines and gives ${bare.answers} answers`);
          else pass(`${where} no size`, 'with no size nothing is answered, and the view says what it needs');
          await fits('no size', false);
          await act('clear');
          const cleared = await read();
          if (cleared.lines !== 0 || cleared.answers !== 0 || !cleared.refusal || (await reports.inputValue()) !== 'share') fail(`${where} clear`, `Clear left ${cleared.lines} lines and ${cleared.answers} answers, or changed what the blasts report`);
          else pass(`${where} clear`, 'with nothing typed nothing is answered, and the blasts still report a percent');
          await act('alike');
          await reports.selectOption('size');
          await page.waitForTimeout(500);
          const back = await page.evaluate(() => ({ own: document.querySelectorAll('[data-mine-answer]').length, share: document.querySelectorAll('[data-share-answer], [data-chart="next-share"]').length }));
          if (back.own !== 1 || back.share !== 0) fail(`${where} back`, `going back to mean sizes shows ${back.own} answers in size and ${back.share} pieces of the other view`);
          else pass(`${where} back`, 'going back to mean sizes gives the size again');
        }
      } catch (err) {
        fail(`${w}x${h} ${theme} ${lang} percent`, `the walk of the percent reading stopped: ${String(err?.message ?? err).split('\n')[0]}`);
      }

      // SZ-010 and SZ-012 (features/size-curve): the same view for a mine that keeps the size curve of its piles. It opens on an
      // example of its own; three curves that differ must widen the interval; sizes that do not grow with the percent must not be used;
      // eight blasts must fit; a length nobody typed is filled and named; without the plan's powder factor nothing is answered.
      try {
        const where = `${w}x${h} ${theme} ${lang} curve`;
        const reports = page.locator('select[data-control="mine-reports"]');
        if (!(await reports.locator('option[value="curve"]').count())) {
          fail(where, 'the next blast does not offer to read a size curve');
        } else {
          const selection = () => page.evaluate(() => document.querySelector('[data-case-workbench]')?.getAttribute('data-state-key') ?? null);
          const keyBefore = await selection();
          await reports.selectOption('curve');
          await page.waitForTimeout(700);
          const keyAfter = await selection();
          if (!keyAfter || keyAfter === keyBefore) fail(`${where} selection`, `the selection key stays ${keyBefore} when the blasts report a curve`);
          else pass(`${where} selection`, 'what the blasts report is part of the selection');
          const steps = await page.evaluate(async () => {
            const host = document.querySelector('[data-chart="next-curve"] .caos-chart');
            const stop = host?.querySelector('[data-chart-focus]');
            const read = [];
            for (const key of ['Home', 'ArrowRight', 'ArrowRight', 'ArrowRight']) {
              stop?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
              await new Promise((r) => setTimeout(r, 80));
              read.push((host?.querySelector('.caos-chart-readout')?.textContent ?? '').trim());
            }
            return read;
          });
          if (steps.some((s) => !s) || new Set(steps).size !== steps.length) fail(`${where} crosshair`, `the arrow keys read the same size twice: ${steps.join(' | ')}`);
          else pass(`${where} crosshair`, 'each arrow key reads another size');
          const read = () =>
            page.evaluate(() => {
              const chart = document.querySelector('[data-chart="next-curve"]');
              const n = (el, name) => (el ? Number(el.getAttribute(name)) : null);
              const numbers = (text) => (text ?? '').replace(/,/g, '.').match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
              const cell = (name) => document.querySelector(`[data-curve-cell="${name}"]`);
              return {
                lines: n(chart, 'data-lines'),
                measured: n(chart, 'data-measured'),
                size: numbers(cell('80 own')?.firstChild?.textContent)[0],
                interval: numbers(cell('80 own')?.querySelector('small')?.textContent),
                open: numbers(cell('80 none')?.querySelector('small')?.textContent),
                half: numbers(cell('50 own')?.firstChild?.textContent)[0],
                chance: numbers(cell('chance own')?.textContent)[0],
                sentence: (document.querySelector('[data-curve-test]')?.textContent ?? '').length,
                filled: n(document.querySelector('[data-curve-filled]'), 'data-curve-filled') ?? 0,
                example: !!document.querySelector('[data-mine-example]'),
                rows: document.querySelectorAll('[data-mine-key="coarse_cm"]').length,
                incomplete: document.querySelectorAll('[data-mine-incomplete]').length,
                refusal: !!document.querySelector('[data-mine-none]') && !!document.querySelector('[data-mine-waiting]'),
                answers: document.querySelectorAll('[data-curve-answer], [data-share-answer], [data-mine-answer]').length,
              };
            });
          const fits = async (state, answered = true) => {
            const info = await inspect(page);
            const chart = await page.evaluate(() => {
              const el = document.querySelector('[data-chart="next-curve"] .caos-chart');
              return el && { drawn: el.getAttribute('data-drawn'), cut: el.getAttribute('data-ticks-cut'), repeat: el.getAttribute('data-ticks-repeat') };
            });
            if (info.tablesCut.length) fail(`${where} ${state} fit`, `a table is wider than its container: ${info.tablesCut.join(' | ')}`);
            else if (info.truncated.length) fail(`${where} ${state} fit`, `text cut with no title: ${info.truncated.join(' | ')}`);
            else if (info.railControlsBelowFold > 0) fail(`${where} ${state} fit`, `${info.railControlsBelowFold}px of rail controls below the fold (ADR-0071 rule 6)`);
            else if (info.fieldsCut.length) fail(`${where} ${state} fit`, `a field does not show its whole value: ${info.fieldsCut.join(' | ')}`);
            else if (answered && (chart?.drawn !== '1' || chart.cut !== '0' || chart.repeat !== '0')) fail(`${where} ${state} fit`, `the chart declares ${JSON.stringify(chart)}: not drawn, or tick labels cut or repeated`);
            else pass(`${where} ${state} fit`, answered ? 'tables, text, fields, rail and the axes of the chart fit' : 'text, fields and rail fit');
          };
          const act = async (id) => {
            await page.locator(`[data-mine-action="${id}"]`).click();
            await page.waitForTimeout(500);
          };
          const panel = async (name) => {
            await page.locator('[data-rail] [role="tab"]').filter({ hasText: name }).first().click();
            await page.waitForTimeout(400);
          };
          const wide = (r) => r.interval[1] / r.interval[0];
          const alike = await read();
          if (alike.lines !== 2 || alike.measured !== 3 || alike.answers !== 1 || alike.rows !== 3) fail(where, `the example draws ${alike.lines} lines and ${alike.measured} measured curves, with ${alike.answers} answers and ${alike.rows} rows, not 2, 3, 1 and 3`);
          else if (!(alike.interval[0] < alike.size && alike.size < alike.interval[1] && alike.half < alike.size)) fail(where, `the size ${alike.size} at 80 percent is outside its own interval ${alike.interval.join(' to ')}, or under the ${alike.half} of half the pile`);
          else if (!(wide(alike) < alike.open[1] / alike.open[0])) fail(where, 'three measured curves that agree leave the interval as wide as none');
          else if (!(alike.chance > 0 && alike.chance < 100)) fail(where, `the chance of the size the reader needs reads ${alike.chance}`);
          else if (!alike.example || alike.filled !== 0) fail(where, `the example is not said to be invented, or ${alike.filled} lengths of it are filled`);
          else if (alike.sentence < 80) fail(where, 'the sentence of the declared test is missing beside the answer');
          else pass(where, `two lines, three measured curves, ${alike.size} cm at 80 percent in ${alike.interval.join(' to ')}, and what the test found`);
          await fits('example');
          if (w >= 2400) {
            const cover = await page.evaluate(() => {
              const table = document.querySelector('[data-curve-answer]')?.getBoundingClientRect();
              const body = document.querySelector('[data-curve-answer]')?.closest('.caos-plot-body')?.getBoundingClientRect();
              return table && body ? (table.width * table.height) / (body.width * body.height) : 0;
            });
            if (cover < 0.3) fail(`${where} card`, `the answer covers ${(100 * cover).toFixed(0)} percent of its card (floor 30)`);
            else pass(`${where} card`, `the answer covers ${(100 * cover).toFixed(0)} percent of its card`);
          }
          await act('differ');
          const differ = await read();
          if (!(wide(differ) > wide(alike))) fail(`${where} differ`, `three curves that differ leave the interval at ${differ.interval.join(' to ')}, against ${alike.interval.join(' to ')}`);
          else pass(`${where} differ`, `the interval widens from ${alike.interval.join(' to ')} to ${differ.interval.join(' to ')}`);
          await fits('differ');
          await page.locator('[data-mine-blast="2"][data-mine-key="coarse_cm"]').fill('5');
          await page.waitForTimeout(500);
          const refused = await read();
          if (refused.measured !== 2 || refused.incomplete !== 1) fail(`${where} order`, `a size at the higher percent under the mean size leaves ${refused.measured} blasts in use, not 2, or it is not named`);
          else pass(`${where} order`, 'sizes that do not grow with the percent are named and not used');
          await act('alike');
          for (let i = 3; i < 8; i++) await act('add');
          for (let i = 3; i < 8; i++)
            for (const [key, value] of Object.entries({ powder_factor_kg_m3: '0.665', fine_cm: '16.25', x50_cm: '40.75', coarse_cm: '78.25' })) await page.locator(`[data-mine-blast="${i}"][data-mine-key="${key}"]`).fill(value);
          await page.waitForTimeout(500);
          const eight = await read();
          if (eight.rows !== 8 || eight.measured !== 8 || eight.incomplete !== 0) fail(`${where} eight`, `${eight.measured} of ${eight.rows} whole blasts are used`);
          else pass(`${where} eight`, 'eight curves are used');
          await fits('eight');
          // The pattern of the mine and the plan have panels of their own, and this mode puts three more fields in the first.
          await panel(/^(Mine|Mina)$/);
          await fits('mine panel');
          await page.locator('[data-mine-input="mine_spacing_m"]').fill('');
          await panel(/^Plan$/);
          await fits('plan panel');
          await page.locator('[data-mine-input="spacing_m"]').fill('');
          await page.waitForTimeout(500);
          const filled = await read();
          if (filled.answers !== 1 || filled.filled !== 1) fail(`${where} filled`, `without the spacing the view gives ${filled.answers} answers and names ${filled.filled} filled lengths, not 1 and 1`);
          else pass(`${where} filled`, 'a spacing nobody typed is filled and named');
          await fits('filled');
          await page.locator('[data-mine-input="powder_factor_kg_m3"]').fill('');
          await page.waitForTimeout(500);
          const bare = await read();
          if (bare.lines !== 0 || bare.answers !== 0 || !bare.refusal) fail(`${where} no powder factor`, `with no powder factor the view still draws ${bare.lines} lines and gives ${bare.answers} answers`);
          else pass(`${where} no powder factor`, 'with no powder factor nothing is answered, and the view says what it needs');
          await fits('no powder factor', false);
          await panel(/^(Blasts|Medidas)$/);
          await act('clear');
          const cleared = await read();
          if (cleared.lines !== 0 || cleared.answers !== 0 || !cleared.refusal || (await reports.inputValue()) !== 'curve') fail(`${where} clear`, `Clear left ${cleared.lines} lines and ${cleared.answers} answers, or changed what the blasts report`);
          else pass(`${where} clear`, 'with nothing typed nothing is answered, and the blasts still report a curve');
          await act('alike');
          await reports.selectOption('size');
          await page.waitForTimeout(500);
          const back = await page.evaluate(() => ({ own: document.querySelectorAll('[data-mine-answer]').length, curve: document.querySelectorAll('[data-curve-answer], [data-chart="next-curve"]').length }));
          if (back.own !== 1 || back.curve !== 0) fail(`${where} back`, `going back to mean sizes shows ${back.own} answers in size and ${back.curve} pieces of the other view`);
          else pass(`${where} back`, 'going back to mean sizes gives the size again');
        }
      } catch (err) {
        fail(`${w}x${h} ${theme} ${lang} curve`, `the walk of the curve reading stopped: ${String(err?.message ?? err).split('\n')[0]}`);
      }

      // Idle at rest: nothing may redraw while nobody is touching the page. Measured on the response surface, the App's 2D canvas:
      // the walk above ends on a sub-tab drawn in SVG, where there is no canvas to count and the check would pass on nothing.
      await groupTabs.nth(TABS.indexOf('design')).click();
      await page.waitForTimeout(700);
      const surfaceTab = page.locator('[data-instrument] [role="tabpanel"] [role="tablist"] [role="tab"]').first();
      if (await surfaceTab.count()) await surfaceTab.click();
      await page.waitForTimeout(1200);
      const redraws = await page.evaluate(async () => {
        const canvases = [...document.querySelectorAll('canvas')];
        if (!canvases.length) return -1;
        let n = 0;
        for (const c of canvases) {
          const ctx = c.getContext('2d');
          if (!ctx) continue;
          const original = ctx.clearRect.bind(ctx);
          ctx.clearRect = (...a) => {
            n++;
            return original(...a);
          };
        }
        await new Promise((r) => setTimeout(r, 3000));
        return n;
      });
      const idleWhere = `${w}x${h} ${theme} ${lang} idle`;
      // The 3D bench animates on a WebGL canvas by design and is not counted here; this counts 2D
      // canvas clears, which should be zero on a page nobody is touching.
      if (redraws < 0) fail(idleWhere, 'the App draws no canvas on its response surface, so its rest was not measured');
      else if (redraws > 2) fail(idleWhere, `${redraws} canvas redraws in 3 idle seconds`);
      else pass(idleWhere, `${redraws} redraws in 3 idle seconds`);

      await context.close();
    }
  }
}

// The App at a phone's and a tablet's width, where the shell stacks the views and gives each a fixed height: a
// label that fits at 1280 px may not fit there, and in Spanish the words are longer. The base's gate measures
// these sizes for reach and coverage; this measures what is drawn and written in them.
for (const [w, h] of [
  [390, 844],
  [768, 1024],
]) {
  for (const lang of ['en', 'es']) {
    if (!PART.takes()) continue;
    const context = await browser.newContext({ viewport: { width: w, height: h }, locale: lang === 'es' ? 'es-CL' : 'en-GB' });
    await context.addInitScript((l) => {
      localStorage.setItem('caos.theme', 'light');
      localStorage.setItem('caos.lang', l);
    }, lang);
    if (process.env.GATE_FONTS === 'dejavu') {
      await context.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
          const style = document.createElement('style');
          style.textContent =
            ':root{--font-sans:"DejaVu Sans",sans-serif !important;--font-mono:"Courier New",monospace !important}';
          document.head.appendChild(style);
        });
      });
    }
    const page = await context.newPage();
    await page.goto(BASE + '/app', { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(1200);
    const groupTabs = page.locator('[data-instrument] [role="tablist"]').first().locator('[role="tab"]');
    const groupCount = await groupTabs.count();
    for (let g = 0; g < groupCount; g += 1) {
      const tab = TABS[g] ?? `group-${g}`;
      await groupTabs.nth(g).click();
      await page.waitForTimeout(900);
      const subTabs = page.locator('[data-instrument] [role="tabpanel"] [role="tablist"] [role="tab"]');
      const subCount = await subTabs.count();
      for (let k = 0; k < Math.max(1, subCount); k += 1) {
        let subLabel = '';
        if (subCount) {
          subLabel = ((await subTabs.nth(k).textContent()) || `sub ${k + 1}`).trim();
          await subTabs.nth(k).click();
          await page.waitForTimeout(900);
        }
        const where = `${w}x${h} light ${lang} tab:${tab}${subLabel ? ` > ${subLabel}` : ''}`;
        const info = await inspect(page);
        const drawn = await measureFigures(page, '[data-instrument] svg[data-chart]');
        if (info.brokenPanels.length) fail(where, `panel error boundary fired: ${info.brokenPanels.join(', ')}`);
        else if (info.tablesCut.length) fail(where, `a table is wider than its container: ${info.tablesCut.join(' | ')}`);
        else if (info.truncated.length) fail(where, `text cut with no title: ${info.truncated.join(' | ')}`);
        else if (drawn.hits.length) fail(where, `${drawn.hits.length} label fault(s): ${drawn.hits.slice(0, 3).join(' | ')}`);
        else if (drawn.small.length) fail(where, drawn.small.slice(0, 3).join(' | '));
        else pass(where, `${info.panels.length} views, ${drawn.n} drawings measured`);
      }
    }
    // LD-010: the ranking of every case, not only of the one the App opens. A site whose scores run to three digits or
    // that has a score "not available" needs more room: on 0.15.000 the table passed its card in 20 of 24 of them.
    if (w === 390) {
      const where = `${w}x${h} light ${lang} rankings`;
      const index = await (await page.request.get(`${BASE}/data/manifests/index.json`)).json();
      const cut = [];
      let tables = 0;
      for (const { case_id: id } of index.cases) {
        await page.goto(`${BASE}/app?case=${id}`, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForSelector('[data-instrument] [role="tabpanel"] [data-chart]', { timeout: 30000 }).catch(() => {});
        await page.waitForTimeout(500);
        tables += await page.locator('.fr-armtable table').count();
        cut.push(...(await inspect(page)).tablesCut.map((c) => `${id}: ${c}`));
      }
      if (cut.length) fail(where, `a ranking is wider than its card: ${cut.slice(0, 6).join(' | ')}`);
      else if (!tables) fail(where, 'no case drew a ranking');
      else pass(where, `${tables} rankings of ${index.cases.length} cases inside their cards`);
    }
    await context.close();
  }
}

// LD-001 to LD-009: the documentation routes at a phone's, a tablet's and two laptop widths, both languages, light theme.
for (const [w, h] of [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
]) {
  for (const lang of ['en', 'es']) {
    if (!PART.takes()) continue;
    const context = await browser.newContext({ viewport: { width: w, height: h }, locale: lang === 'es' ? 'es-CL' : 'en-GB' });
    await context.addInitScript((l) => {
      localStorage.setItem('caos.theme', 'light');
      localStorage.setItem('caos.lang', l);
    }, lang);
    if (process.env.GATE_FONTS === 'dejavu') {
      await context.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
          const style = document.createElement('style');
          style.textContent =
            ':root{--font-sans:"DejaVu Sans",sans-serif !important;--font-mono:"Courier New",monospace !important}';
          document.head.appendChild(style);
        });
      });
    }
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !IGNORE.some((r) => r.test(m.text()))) errors.push(m.text());
    });
    for (const route of ['/introduction', '/methodology/', '/implementation/', '/experiments', '/benchmark']) {
      const where = `${w}x${h} light ${lang} doc ${route}`;
      errors.length = 0;
      await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(1200);
      let faults = 0;
      const before = failures;
      const count = await walkTabs(page, where, async (label) => {
        const at = `${where} ${label}`;
        const figures = await measureFigures(page, 'figure svg');
        if (figures.hits.length) fail(at, figures.hits.slice(0, 3).join(' | '));
        if (figures.small.length) fail(at, figures.small.slice(0, 3).join(' | '));
        const info = await inspect(page);
        if (info.overflowX || info.bodyOverflowX > 1) fail(at, `the page scrolls sideways by ${info.bodyOverflowX}px`);
        if (info.truncated.length) fail(at, `text cut with no title: ${info.truncated.join(' | ')}`);
        if (info.brokenPanels.length) fail(at, `panel error boundary fired: ${info.brokenPanels.join(', ')}`);
        const ids = await printedIds(page);
        if (ids.length) fail(at, `an internal arm id is printed: ${ids.slice(0, 3).join(' | ')}`);
        if (w === 1280 || w === 390) await checkReadouts(page, at);
        await checkHistogram(page, at);
      });
      faults = failures - before;
      if (errors.length) fail(where, errors.slice(0, 2).join(' | '));
      else if (!faults) pass(where, `${count} panels`);
    }
    await context.close();
  }
}

await browser.close();

console.log('\n' + report.filter((r) => r.startsWith('FAIL')).join('\n'));
console.log(
  `\nFRAGMENTA GATE ${failures ? 'FAILED' : 'PASSED'}${PART.label}: ` +
    `${report.length - failures} checks passed, ${failures} failed, against ${BASE}`,
);
process.exit(failures ? 1 : 0);
