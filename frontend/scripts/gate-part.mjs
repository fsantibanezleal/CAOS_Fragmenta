// `--part i/n` of the browser gate: which of its runs (one browser context per viewport, theme and language) this process
// takes. Every n-th run from the i-th, so the n parts together take each run exactly once and may go at the same time.
// Without --part the gate takes them all, which is what CI does. A value that is not a part throws: a gate that
// silently measured nothing would read as green.
export function gatePart(value) {
  if (value === undefined) return { label: '', takes: () => true };
  const m = /^([1-9]\d*)\/([1-9]\d*)$/.exec(String(value));
  if (!m || Number(m[1]) > Number(m[2])) throw new Error(`--part takes i/n with 1 <= i <= n, for example 1/4; got ${value}`);
  const [i, n] = [Number(m[1]), Number(m[2])];
  let run = 0;
  return { label: ` (part ${i}/${n})`, takes: () => run++ % n === i - 1 };
}
