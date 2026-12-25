/**
 * The next-blast view of a mine that reports, for each blast, the percent of the pile under one size: its crusher's opening or
 * what its loader takes (docs/design/features/share-passing/).
 *
 * The browser answers with the percent the next blast will give, its 90 percent interval and the chance of at least each
 * percent (`src/engine/sharePassing.ts`), beside the same answer with nothing measured. What the declared test supports of it,
 * what it refuted, and what was only measured afterwards are read from the benchmark and stand beside the answer.
 */

import { PlotCard, Stage, ViewsRow } from '@fasl-work/caos-app-shell';
import { useEffect, useMemo, useState } from 'react';

import { provenanceOfMine, type MineInputs, type MineState } from '../engine/mineHypotheses';
import { chanceOfAtLeast, meanMeasuredShare, predictNextShare, shareGrid, type NextShare, type ShareBlast } from '../engine/sharePassing';
import { loadBenchmark } from '../lib/artifacts';
import type { Lang, MineHypothesesReport, ShareReport } from '../lib/contract.types';
import { num } from '../lib/format';
import type { Bi } from '../lib/mineText';
import { points, shareTestSentence } from '../lib/shareText';
import { ShareCurves } from '../viz/plots';
import type { Selection } from './model';
import { type CardProps, LeftOut, noAnswer, NOTHING, withBlasts } from './nextParts';

const t = (lang: Lang, en: string, es: string) => (lang === 'es' ? es : en);
type Answered = Extract<NextShare, { ok: true }>;
type Props = CardProps<NextShare> & { shares: ShareReport; state: MineState; measured: ShareBlast[] };

/** The benchmark's object for this reading: undefined while it loads, null where this build has none. */
export function useShareReport(): ShareReport | null | undefined {
  const [report, setReport] = useState<ShareReport | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    loadBenchmark()
      .then((b) => live && setReport(b.share_passing ?? null))
      .catch(() => live && setReport(null));
    return () => {
      live = false;
    };
  }, []);
  return report;
}

/** The size as the reader typed it, without a zero they did not type. */
const sizeCm = (m: number, lang: Lang) => num(m * 100, Number.isInteger(Number((m * 100).toFixed(6))) ? 0 : 1, lang);

export function NextShareView({ sel, report, shares, state, inputs, lang }: { sel: Selection; report: MineHypothesesReport; shares: ShareReport; state: MineState; inputs: MineInputs; lang: Lang }) {
  const measured = useMemo(() => inputs.measured.map((blast, i) => ({ blast, passing: inputs.passing[i] })), [inputs]);
  const answers = useMemo(() => {
    if (!inputs.plan || inputs.sieveM === null) return null;
    const answer = (known: ShareBlast[]) => predictNextShare(report.prior, shares.line, inputs.facts, inputs.plan!, known, inputs.sieveM!);
    return { own: answer(measured), none: answer([]) };
  }, [report, shares, inputs, measured]);
  const card = { sel, shares, state, inputs, measured, own: answers?.own ?? null, none: answers?.none ?? null, lang };
  return (
    <ViewsRow shares={[3, 2]}>
      <ChanceCard {...card} />
      <ShareCard {...card} />
    </ViewsRow>
  );
}

function ChanceCard({ sel, shares, state, inputs, measured, own, none, lang }: Props) {
  const under = (l: Lang) => (inputs.sieveM ? `${sizeCm(inputs.sieveM, l)} cm` : null);
  const title: Bi = {
    en: `How much of the next pile will be under ${under('en') ?? 'the size'}`,
    es: `Cuánto de la próxima pila quedará bajo ${under('es') ?? 'el tamaño'}`,
  };
  const n = measured.length;
  const drawn = useMemo(() => {
    if (!own?.ok || !none?.ok) return null;
    const grid = shareGrid(shares.line);
    const chances = (a: Answered) => grid.map((p) => chanceOfAtLeast(shares.line, a, p));
    return { grid, own: chances(own), none: chances(none) };
  }, [own, none, shares]);
  const end = shares.line.readable[1];
  return (
    <PlotCard
      fill
      title={title}
      lane="live"
      provenance={provenanceOfMine(state, n)}
      dataKey={sel.stateKey}
      note={{
        en: `The chance that at least each percent of the pile is under the size: the solid line with your measured blasts, the dashed one with none of them. The bar along the axis is the 90 percent interval the method states, whose width no declared test covers; points are the percents you measured, whatever their design. A pile entirely under the size is read as ${points(end, 'en')} percent.`,
        es: `La probabilidad de que al menos cada porcentaje de la pila quede bajo el tamaño: la línea continua con sus voladuras medidas, la segmentada sin ninguna. La barra sobre el eje es el intervalo de 90 por ciento que declara el método, cuyo ancho no cubre ninguna prueba declarada; los puntos son los porcentajes que midió, con el diseño que tuvieran. Una pila que queda entera bajo el tamaño se lee como ${points(end, 'es')} por ciento.`,
      }}
    >
      <Stage label={title}>
        {({ width, height }) => (
          <div className="fr-stagebox" style={{ width, height }}>
            <div className="fr-sv-chart" data-chart="next-share" data-lines={drawn ? (n ? 2 : 1) : 0} data-measured={n}>
              {drawn && own?.ok ? (
                <ShareCurves
                  shares={drawn.grid}
                  curves={[
                    ...(n ? [{ id: 'own', label: withBlasts(n), values: drawn.own }] : []),
                    { id: 'none', label: NOTHING, values: drawn.none, dashed: n > 0 },
                  ]}
                  measured={measured.map((m) => m.passing)}
                  interval={own.interval_90}
                  target={inputs.targetShare}
                  height="fill"
                />
              ) : (
                <p className="fr-note fr-note-warn" data-mine-none>
                  {noAnswer(inputs, own, lang, true)}
                </p>
              )}
            </div>
          </div>
        )}
      </Stage>
    </PlotCard>
  );
}

function ShareCard({ sel, shares, state, inputs, measured, own, none, lang }: Props) {
  const title: Bi = { en: 'The answer, and what it rests on', es: 'La respuesta y en qué se apoya' };
  const n = measured.length;
  const mean = meanMeasuredShare(measured);
  const p = (v: number) => points(v, lang);
  const target = inputs.targetShare;
  const columns = [...(n && own?.ok ? [{ id: 'own', head: withBlasts(n)[lang], a: own }] : []), ...(none?.ok ? [{ id: 'none', head: NOTHING[lang], a: none }] : [])];
  const row = (id: string, label: string, value: (a: Answered, column: string) => string) => (
    <tr key={id}>
      <td>{label}</td>
      {columns.map((c) => (
        <td key={c.id} data-share-cell={`${id} ${c.id}`}>
          {value(c.a, c.id)}
        </td>
      ))}
    </tr>
  );
  return (
    <PlotCard
      fill
      title={title}
      lane="live"
      provenance={provenanceOfMine(state, n)}
      dataKey={sel.stateKey}
      note={{
        en: 'Each percent becomes a mean size, with the average spread of the other mines’ curves; the method of the mean size answers, and its answer is turned back. The mean size of the last row rests on that average: a rough figure.',
        es: 'Cada porcentaje pasa a ser un tamaño medio, con la dispersión promedio de las curvas de las otras minas; responde el método del tamaño medio y su respuesta se convierte de vuelta. El tamaño medio de la última fila se apoya en ese promedio: es una cifra aproximada.',
      }}
    >
      <div className="fr-scrolly fr-sv-tablebox">
        {columns.length ? (
          <table className="fr-table caos-table fr-sv-table fr-nb-answer" data-share-answer={columns.length}>
            <thead>
              <tr>
                <th />
                {columns.map((c) => <th key={c.id}>{c.head}</th>)}
              </tr>
            </thead>
            <tbody>
              {row('passing', t(lang, `under ${sizeCm(inputs.sieveM as number, lang)} cm, %`, `bajo ${sizeCm(inputs.sieveM as number, lang)} cm, %`), (a) => p(a.passing))}
              {row('interval', t(lang, '90 percent interval, %', 'intervalo de 90 por ciento, %'), (a) => `${p(a.interval_90[0])} ${t(lang, 'to', 'a')} ${p(a.interval_90[1])}`)}
              {target !== null
                ? row('chance', t(lang, `chance of ${num(target * 100, 0, lang)} or more, %`, `probabilidad de ${num(target * 100, 0, lang)} o más, %`), (a) => num(chanceOfAtLeast(shares.line, a, target) * 100, 0, lang))
                : null}
              {mean !== null ? row('mean', n === 1 ? t(lang, 'the one you measured, %', 'el que midió, %') : t(lang, 'mean of yours, %', 'media de los suyos, %'), (_, column) => (column === 'own' ? p(mean) : '')) : null}
              {row('x50', t(lang, 'mean size x50, cm', 'tamaño medio x50, cm'), (a) => num(a.x50_m * 100, 0, lang))}
            </tbody>
          </table>
        ) : (
          <p className="fr-note" data-mine-waiting>
            {t(lang, 'The answer appears here once the size is typed and the plan has its four values. Measured blasts are optional: with none, it rests on the other mines alone.', 'La respuesta aparece aquí cuando está escrito el tamaño y el plan tiene sus cuatro valores. Las voladuras medidas son opcionales: sin ellas, se apoya solo en las otras minas.')}
          </p>
        )}
        <LeftOut inputs={inputs} lang={lang} />
        {own?.ok ? <p className="fr-note" data-share-test={n}>{shareTestSentence(shares, n, lang)}</p> : null}
        {state.loaded ? (
          <p className="fr-note" data-mine-example>
            {t(lang, 'An example with invented numbers for an andesite quarry in Indonesia. Type your own in the rail, or paste spreadsheet rows: burden, spacing, bench height, powder factor, percent.', 'Un ejemplo con números inventados para una cantera de andesita en Indonesia. Escriba sus voladuras en el panel, o pegue filas de una planilla: bordo, espaciamiento, altura de banco, factor de carga, porcentaje.')}
          </p>
        ) : null}
      </div>
    </PlotCard>
  );
}
