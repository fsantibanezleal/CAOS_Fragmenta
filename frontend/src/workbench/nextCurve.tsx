/**
 * The next-blast view of a mine that reports, for each blast, three sizes of its curve: what a photograph of the pile or a set of
 * sieves gives (docs/design/features/size-curve/).
 *
 * The browser answers with the whole curve the next blast will give, an interval for the size at every percent and the chance
 * that a percent of the pile passes a size (`src/engine/sizeCurve.ts`), beside the same answer with nothing measured and the mean
 * of the measured curves. What the declared test supports of it, with mines and with papers resampled, is read from the benchmark
 * and stands beside the answer; so does the practice that was level with it.
 */

import { PlotCard, Stage, ViewsRow } from '@fasl-work/caos-app-shell';
import { useEffect, useMemo, useState } from 'react';

import { type MineState } from '../engine/mineHypotheses';
import { chanceOfShare, curveDrawing, intervalAt, listedShares, meanCurveAt, predictNextCurve, readCurveMine, sizeAt, type AnsweredCurve, type CurveBlast, type CurveInputs, type NextCurve } from '../engine/sizeCurve';
import { loadBenchmark } from '../lib/artifacts';
import type { CurveReport, Lang, MineHypothesesReport } from '../lib/contract.types';
import { curveLacks, curveLeftOut, curveTestSentence, filledText } from '../lib/curveText';
import { num } from '../lib/format';
import type { Bi } from '../lib/mineText';
import { ForecastCurves } from '../viz/plots';
import type { Selection } from './model';
import { NOTHING, outOfRange, withBlasts } from './nextParts';

const t = (lang: Lang, en: string, es: string) => (lang === 'es' ? es : en);
const cm = (m: number, lang: Lang) => num(m * 100, 1, lang);
const pct = (share: number, lang: Lang) => num(share * 100, Math.abs(share * 100 - Math.round(share * 100)) < 1e-6 ? 0 : 1, lang);

/** The benchmark's object for this reading: undefined while it loads, null where this build has none. */
export function useCurveReport(): CurveReport | null | undefined {
  const [report, setReport] = useState<CurveReport | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    loadBenchmark()
      .then((b) => live && setReport(b.size_curve ?? null))
      .catch(() => live && setReport(null));
    return () => {
      live = false;
    };
  }, []);
  return report;
}

interface CurveProps {
  sel: Selection;
  curves: CurveReport;
  state: MineState;
  inputs: CurveInputs;
  own: NextCurve | null;
  none: NextCurve | null;
  lang: Lang;
}

export function NextCurveView({ sel, report, curves, state, lang }: { sel: Selection; report: MineHypothesesReport; curves: CurveReport; state: MineState; lang: Lang }) {
  const inputs = useMemo(() => readCurveMine(state, curves.shape, curves.usual), [state, curves]);
  const answers = useMemo(() => {
    if (!inputs.plan) return null;
    const answer = (known: CurveBlast[]) => predictNextCurve(report.prior, curves.shape, inputs.facts, inputs.plan!, known);
    return { own: answer(inputs.measured), none: answer([]) };
  }, [report, curves, inputs]);
  const card = { sel, curves, state, inputs, own: answers?.own ?? null, none: answers?.none ?? null, lang };
  return (
    <ViewsRow shares={[3, 2]}>
      <CurveCard {...card} />
      <SizesCard {...card} />
    </ViewsRow>
  );
}

const provenanceOf = (state: MineState, inputs: CurveInputs) => (!state.invented && inputs.measured.length > 0 ? 'real' : 'synthetic');

/** Why there is no answer: something is missing, or the mean size leaves the range of a blast. */
function noCurve(inputs: CurveInputs, own: NextCurve | null, lang: Lang): string {
  return inputs.lacks.length || !own || own.ok ? curveLacks(inputs.lacks, lang) : outOfRange(own.value_m, lang);
}

function CurveCard({ sel, state, inputs, own, none, lang }: CurveProps) {
  const title: Bi = { en: 'The size curve the next blast can give', es: 'La curva de tamaños que puede dar la próxima voladura' };
  const n = inputs.measured.length;
  const drawn = useMemo(() => (own?.ok && none?.ok ? curveDrawing(own, none) : null), [own, none]);
  const measured = useMemo(() => inputs.measured.flatMap((m) => m.curve.map(([passing, sizeM]) => ({ passing, sizeM }))), [inputs]);
  return (
    <PlotCard
      fill
      title={title}
      lane="live"
      provenance={provenanceOf(state, inputs)}
      dataKey={sel.stateKey}
      note={{
        en: 'The percent of the pile under each size, on a log axis: the thick line with your measured curves, the dashed one with none of them. The two thin lines hold the size at each percent 9 of 10 times by the method’s count, percent by percent and not the whole curve at once. Points are the sizes you measured, whatever their design.',
        es: 'El porcentaje de la pila bajo cada tamaño, en eje logarítmico: la línea gruesa con sus curvas medidas, la segmentada sin ninguna. Las dos líneas finas encierran el tamaño en cada porcentaje 9 de 10 veces según el método, porcentaje a porcentaje y no la curva entera a la vez. Los puntos son los tamaños que midió, con el diseño que tuvieran.',
      }}
    >
      <Stage label={title}>
        {({ width, height }) => (
          <div className="fr-stagebox" style={{ width, height }}>
            <div className="fr-sv-chart" data-chart="next-curve" data-lines={drawn ? (n ? 2 : 1) : 0} data-measured={n}>
              {drawn ? (
                <ForecastCurves
                  sizesM={drawn.sizesM}
                  curves={[
                    ...(n ? [{ id: 'own', label: withBlasts(n), values: drawn.own }] : []),
                    { id: 'none', label: NOTHING, values: drawn.none, dashed: n > 0 },
                  ]}
                  ends={{ low: drawn.low, high: drawn.high }}
                  measured={measured}
                  target={inputs.target}
                  height="fill"
                />
              ) : (
                <p className="fr-note fr-note-warn" data-mine-none>
                  {noCurve(inputs, own, lang)}
                </p>
              )}
            </div>
          </div>
        )}
      </Stage>
    </PlotCard>
  );
}

function SizesCard({ sel, curves, state, inputs, own, none, lang }: CurveProps) {
  const title: Bi = { en: 'The answer, and what it rests on', es: 'La respuesta y en qué se apoya' };
  const n = inputs.measured.length;
  const shares = listedShares(curves.shape, inputs.shares);
  const { share, sizeM } = inputs.target;
  const answers: { id: string; head: string; a: AnsweredCurve }[] = [
    ...(n && own?.ok ? [{ id: 'own', head: withBlasts(n)[lang], a: own }] : []),
    ...(none?.ok ? [{ id: 'none', head: NOTHING[lang], a: none }] : []),
  ];
  const mean = (p: number) => {
    const m = meanCurveAt(curves.shape, inputs.measured, p);
    return m === null ? t(lang, 'not measured', 'sin medir') : cm(m, lang);
  };
  return (
    <PlotCard
      fill
      title={title}
      lane="live"
      provenance={provenanceOf(state, inputs)}
      dataKey={sel.stateKey}
      note={{
        en: 'Sizes in centimetres, the range under each 9 of 10 times by the method’s count. The mean size is the answer of the mean-size reading; the slope of each side goes from the mean of the other mines towards your curves as you measure more.',
        es: 'Tamaños en centímetros y, bajo cada uno, su rango 9 de 10 veces según el método. El tamaño medio es la respuesta de la lectura del tamaño medio; la pendiente de cada lado va de la media de las otras minas hacia sus curvas a medida que mide más.',
      }}
    >
      <div className="fr-scrolly fr-sv-tablebox">
        {answers.length ? (
          <table className="fr-table caos-table fr-sv-table fr-nb-answer fr-nb-curve" data-curve-answer={answers.length}>
            <thead>
              <tr>
                <th>{t(lang, 'of the pile', 'de la pila')}</th>
                {answers.map((c) => <th key={c.id}>{c.head}</th>)}
                {n ? <th>{n === 1 ? t(lang, 'the curve you measured', 'la curva que midió') : t(lang, 'mean of your curves', 'media de sus curvas')}</th> : null}
              </tr>
            </thead>
            <tbody>
              {shares.map((p) => (
                <tr key={p}>
                  <td>{t(lang, `${pct(p, lang)} % under`, `${pct(p, lang)} % bajo`)}</td>
                  {answers.map((c) => {
                    const [low, high] = intervalAt(c.a, p);
                    return (
                      <td key={c.id} data-curve-cell={`${pct(p, 'en')} ${c.id}`}>
                        {cm(sizeAt(c.a, p), lang)}
                        <small>{`${cm(low, lang)} ${t(lang, 'to', 'a')} ${cm(high, lang)}`}</small>
                      </td>
                    );
                  })}
                  {n ? <td data-curve-cell={`${pct(p, 'en')} mean`}>{mean(p)}</td> : null}
                </tr>
              ))}
              {share !== null && sizeM !== null ? (
                <tr>
                  <td>{t(lang, `chance of ${pct(share, lang)} % or more under ${cm(sizeM, lang)} cm`, `probabilidad de ${pct(share, lang)} % o más bajo ${cm(sizeM, lang)} cm`)}</td>
                  {answers.map((c) => <td key={c.id} data-curve-cell={`chance ${c.id}`}>{`${num(chanceOfShare(c.a, share, sizeM) * 100, 0, lang)} %`}</td>)}
                  {n ? <td /> : null}
                </tr>
              ) : null}
            </tbody>
          </table>
        ) : (
          <p className="fr-note" data-mine-waiting>
            {t(lang, 'The answer appears here once the plan has its powder factor and one length of the pattern is known. Measured curves are optional: with none, it rests on the other mines alone.', 'La respuesta aparece aquí cuando el plan tiene su factor de carga y se conoce una longitud de la malla. Las curvas medidas son opcionales: sin ellas, se apoya solo en las otras minas.')}
          </p>
        )}
        {curveLeftOut(inputs.leftOut, lang).map((g) => (
          <p key={g.rows.join()} className="fr-note fr-note-warn" data-mine-incomplete={g.rows.join(' ')}>
            {g.text}
          </p>
        ))}
        {own?.ok && inputs.filled.length ? <p className="fr-note" data-curve-filled={inputs.filled.length}>{filledText(inputs.filled, lang)}</p> : null}
        {own?.ok ? <p className="fr-note" data-curve-test={n}>{curveTestSentence(curves, n, lang)}</p> : null}
        {state.loaded ? (
          <p className="fr-note" data-mine-example>
            {t(lang, 'An example with invented numbers for a granite quarry in Ghana. Type your own in the rail, or paste spreadsheet rows: powder factor, then the three sizes.', 'Un ejemplo con números inventados para una cantera de granito en Ghana. Escriba las suyas en el panel, o pegue filas de una planilla: factor de carga y luego los tres tamaños.')}
          </p>
        ) : null}
      </div>
    </PlotCard>
  );
}
