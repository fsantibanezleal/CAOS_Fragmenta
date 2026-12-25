/**
 * The Design group's sub-tab for the next blast of a mine (docs/design/features/next-blast/).
 *
 * The reader gives the mine, up to eight measured blasts and the plan; the browser answers with the mean size, its 90 percent
 * interval and the whole distribution (`src/engine/mineHypotheses.ts`, a port held to the engine by the benchmark's
 * fixtures), beside the same answer with nothing measured, so that what the measured blasts are worth can be seen. What the
 * declared test supports of it, and what it does not, is read from the benchmark and stands beside the answer. A mine that
 * reports the percent of its pile under one size, or three sizes of its curve, says so at the head of its blasts, and
 * `./nextShare.tsx` or `./nextCurve.tsx` answers.
 */

import { PlotCard, Stage, useShellLang, ViewsRow } from '@fasl-work/caos-app-shell';
import { useEffect, useMemo, useState, type ClipboardEvent } from 'react';

import {
  blankBlast,
  caseState,
  chanceBelow,
  densityAt,
  densityGridM,
  edited,
  emptyMine,
  exampleOf,
  exampleState,
  isWrong,
  LENGTH_KEYS,
  meanMeasuredM,
  MOST_BLASTS,
  pastedBlasts,
  PATTERN_KEYS,
  predictNext,
  provenanceOfMine,
  readMine,
  reporting,
  ROCK_KEYS,
  ROW_KEYS,
  withPasted,
  type BlastText,
  type MineState,
  type NextBlast,
  type Reported,
} from '../engine/mineHypotheses';
import { loadBenchmark } from '../lib/artifacts';
import type { CurveReport, Lang, MineHypothesesReport, ShareReport } from '../lib/contract.types';
import { notAvailable, num } from '../lib/format';
import { type Bi, countriesOf, countryName, FAMILIES, familiesOf, INPUT, NO_COUNTRY, NO_FAMILY, readings, testSentence } from '../lib/mineText';
import { WholeSelect } from '../lib/WholeSelect';
import { LikelihoodCurves } from '../viz/plots';
import type { Selection } from './model';
import { NextCurveView } from './nextCurve';
import { type CardProps, LeftOut, noAnswer, NOTHING, withBlasts } from './nextParts';
import { NextShareView } from './nextShare';

const t = (lang: Lang, en: string, es: string) => (lang === 'es' ? es : en);
const cm = (m: number, lang: Lang) => num(m * 100, 1, lang);

/** The benchmark's object for this view: undefined while it loads, null where this build has none. */
export function useMineReport(): MineHypothesesReport | null | undefined {
  const [report, setReport] = useState<MineHypothesesReport | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    loadBenchmark()
      .then((b) => live && setReport(b.mine_hypotheses ?? null))
      .catch(() => live && setReport(null));
    return () => {
      live = false;
    };
  }, []);
  return report;
}

/** What the view shows: the reader's mine or, while the reader has not touched it (`null`), the example of three blasts that agree. */
export const shownMine = (edited: MineState | null, report: MineHypothesesReport | null | undefined): MineState =>
  edited ?? exampleState(report, 'three-alike') ?? emptyMine();

/* ------------------------------------------------------------------------------------------- */
/* The rail, in three short sections                                                             */
/* ------------------------------------------------------------------------------------------- */

export type MinePart = 'blasts' | 'mine' | 'plan';

interface RailProps {
  sel: Selection;
  report: MineHypothesesReport | null | undefined;
  shares: ShareReport | null | undefined;
  curves: CurveReport | null | undefined;
  state: MineState;
  onState: (next: MineState) => void;
}

function NumberField({ id, value, label, unit, line, hint, onChange }: { id: string; value: string; label: string; unit: string; line?: boolean; hint?: string; onChange: (text: string) => void }) {
  const wrong = isWrong(value, id);
  return (
    <label className={line ? 'fr-sv-field fr-sv-line' : 'fr-sv-field'} title={label}>
      <span>{label}</span>
      <span className="fr-sv-entry">
        <input
          type="text"
          inputMode="decimal"
          className="fr-sv-input"
          data-mine-input={id}
          aria-label={unit ? `${label}, ${unit}` : label}
          aria-invalid={wrong || undefined}
          value={value}
          placeholder={hint}
          onChange={(e) => onChange(e.target.value)}
        />
        {unit ? <span className="fr-sv-unit">{unit}</span> : null}
      </span>
    </label>
  );
}

export function NextBlastRail({ part, ...props }: RailProps & { part: MinePart }) {
  if (part === 'mine') return <MineRail {...props} />;
  if (part === 'plan') return <PlanRail {...props} />;
  return <BlastsRail {...props} />;
}

/** What a mine measures at each blast. */
const REPORTED: Record<Reported, Bi> = {
  size: { en: 'Its mean size', es: 'Su tamaño medio' },
  share: { en: 'Percent under one size', es: 'Porcentaje bajo un tamaño' },
  curve: { en: 'Its size curve', es: 'Su curva de tamaños' },
};

function BlastsRail({ sel, report, shares, curves, state, onState }: RailProps) {
  const lang = useShellLang();
  const from = { mines: report, shares, curves };
  const has: Record<Reported, boolean> = { size: true, share: !!shares, curve: !!curves };
  const alike = exampleOf(state.reports, 'alike', from);
  const differ = exampleOf(state.reports, 'differ', from);
  const keys = ROW_KEYS[state.reports];
  // The two outer sizes of a curve are headed by the percent the reader gives them.
  const head: Partial<Record<(typeof keys)[number], string>> = { fine_cm: `${state.finePct.trim() || '?'} %`, coarse_cm: `${state.coarsePct.trim() || '?'} %` };
  const here = caseState(report, sel.artifact.blasts, sel.blast);
  const button = (id: string, label: Bi, next: MineState | null, why?: Bi) => (
    <button type="button" className="fr-sv-btn" data-mine-action={id} disabled={!next} title={next ? undefined : (why?.[lang] ?? notAvailable(lang))} aria-pressed={!!next && state.loaded !== null && state.loaded === next.loaded} onClick={() => next && onState(next)}>
      {label[lang]}
    </button>
  );
  const set = (i: number, patch: Partial<BlastText>) => onState(edited(state, { blasts: state.blasts.map((b, j) => (j === i ? { ...b, ...patch } : b)) }));
  const paste = (e: ClipboardEvent<HTMLInputElement>, i: number) => {
    const rows = pastedBlasts(e.clipboardData.getData('text'), state.reports);
    if (!rows) return;
    e.preventDefault();
    onState(withPasted(state, i, rows));
  };
  return (
    <div className="fr-sv-rail" data-mine-rail="blasts">
      <label className="fr-pick">
        <span>{t(lang, 'What each blast reports', 'Qué informa cada voladura')}</span>
        <WholeSelect control="mine-reports" value={state.reports} shown={REPORTED[state.reports][lang]} onChange={(v) => onState(reporting(state, v as Reported, from))}>
          {(Object.keys(REPORTED) as Reported[]).map((id) => (
            <option key={id} value={id} disabled={!has[id]}>{has[id] ? REPORTED[id][lang] : `${REPORTED[id][lang]}: ${notAvailable(lang)}`}</option>
          ))}
        </WholeSelect>
      </label>
      {state.reports === 'share' ? <NumberField id="sieve" value={state.sieveCm} label={t(lang, 'Under which size', 'Bajo qué tamaño')} unit="cm" line onChange={(sieveCm) => onState(edited(state, { sieveCm }))} /> : null}
      {state.reports === 'curve' ? (
        <div className="fr-sv-fields">
          <NumberField id="fine_pct" value={state.finePct} label={t(lang, 'A percent under half', 'Un porcentaje bajo la mitad')} unit="%" onChange={(finePct) => onState(edited(state, { finePct }))} />
          <NumberField id="coarse_pct" value={state.coarsePct} label={t(lang, 'A percent over half', 'Un porcentaje sobre la mitad')} unit="%" onChange={(coarsePct) => onState(edited(state, { coarsePct }))} />
        </div>
      ) : null}
      <div className="fr-nb-actions">
        {button('alike', { en: 'Three that agree', es: 'Tres que coinciden' }, alike)}
        {button('differ', { en: 'Three that differ', es: 'Tres que difieren' }, differ)}
        {button('case', { en: 'This case', es: 'Este caso' }, here, { en: 'This case has no mine with a pattern in metres', es: 'Este caso no tiene una mina con malla en metros' })}
        {button('clear', { en: 'Clear', es: 'Borrar' }, emptyMine(state.reports))}
      </div>
      <div className={keys.length === 4 ? 'fr-nb-grid fr-nb-four' : 'fr-nb-grid'} role="group" aria-label={t(lang, 'Measured blasts', 'Voladuras medidas')}>
        {keys.map((k) => (
          <span key={k} className="fr-nb-head" title={`${INPUT[k].label[lang]}, ${INPUT[k].unit}`}>
            {head[k] ?? INPUT[k].head}
            <small>{INPUT[k].unit}</small>
          </span>
        ))}
        {state.blasts.map((b, i) =>
          keys.map((k) => (
            <input
              key={`${i}-${k}`}
              type="text"
              inputMode="decimal"
              className="fr-sv-input fr-nb-cell"
              data-mine-blast={i}
              data-mine-key={k}
              aria-label={`${t(lang, 'Blast', 'Voladura')} ${i + 1}: ${INPUT[k].label[lang]}, ${INPUT[k].unit}`}
              aria-invalid={isWrong(b[k], k) || undefined}
              value={b[k]}
              onPaste={(e) => paste(e, i)}
              onChange={(e) => set(i, { [k]: e.target.value })}
            />
          )),
        )}
      </div>
      <div className="fr-nb-actions">
        <button type="button" className="fr-sv-btn" data-mine-action="add" disabled={state.blasts.length >= MOST_BLASTS} title={state.blasts.length >= MOST_BLASTS ? t(lang, `At most ${MOST_BLASTS} here; the package blastfrag takes any number`, `Aquí caben ${MOST_BLASTS}; el paquete blastfrag acepta cualquier número`) : undefined} onClick={() => onState(edited(state, { blasts: [...state.blasts, blankBlast()] }))}>
          {t(lang, 'Add a blast', 'Agregar una')}
        </button>
        <button type="button" className="fr-sv-btn" data-mine-action="drop" disabled={!state.blasts.length} onClick={() => onState(edited(state, { blasts: state.blasts.slice(0, -1) }))}>
          {t(lang, 'Remove the last', 'Quitar la última')}
        </button>
      </div>
    </div>
  );
}

function MineRail({ report, state, onState }: RailProps) {
  const lang = useShellLang();
  const prior = report?.prior;
  const family = FAMILIES[state.deposit]?.[lang] ?? NO_FAMILY[lang];
  const country = state.country ? countryName(state.country, lang) : NO_COUNTRY[lang];
  const how: Record<MineState['sizeClass'], Bi> = {
    photographs: { en: 'Photographs of the muckpile', es: 'Fotografías de la pila' },
    'fines-counted': { en: 'Sieved or weighed, fines included', es: 'Tamizado o pesado, con los finos' },
  };
  return (
    <div className="fr-sv-rail" data-mine-rail="mine">
      <label className="fr-pick">
        <span>{t(lang, 'What the mine works', 'Qué explota la mina')}</span>
        <WholeSelect control="mine-family" value={state.deposit} shown={family} onChange={(deposit) => onState(edited(state, { deposit }))}>
          {prior ? familiesOf(prior).map((id) => <option key={id} value={id}>{FAMILIES[id]?.[lang] ?? id}</option>) : null}
          <option value="">{NO_FAMILY[lang]}</option>
        </WholeSelect>
      </label>
      <label className="fr-pick">
        <span>{t(lang, 'Country', 'País')}</span>
        <WholeSelect control="mine-country" value={state.country} shown={country} onChange={(c) => onState(edited(state, { country: c }))}>
          {prior ? countriesOf(prior, lang).map((id) => <option key={id} value={id}>{countryName(id, lang)}</option>) : null}
          <option value="">{NO_COUNTRY[lang]}</option>
        </WholeSelect>
      </label>
      <label className="fr-pick">
        <span>{t(lang, 'How its sizes are measured', 'Cómo se miden sus tamaños')}</span>
        <WholeSelect control="mine-sizes" value={state.sizeClass} shown={how[state.sizeClass][lang]} onChange={(v) => onState(edited(state, { sizeClass: v as MineState['sizeClass'] }))}>
          {Object.entries(how).map(([id, label]) => <option key={id} value={id}>{label[lang]}</option>)}
        </WholeSelect>
      </label>
      <div className="fr-sv-fields">
        {/* A mine that reports curves types its pattern once, here; its rows hold the powder factor and the sizes. */}
        {state.reports === 'curve'
          ? LENGTH_KEYS.map((k) => (
              <NumberField key={k} id={`mine_${k}`} value={state.pattern[k]} label={INPUT[k].label[lang]} unit={INPUT[k].unit} onChange={(text) => onState(edited(state, { pattern: { ...state.pattern, [k]: text } }))} />
            ))
          : null}
        {ROCK_KEYS.map((k) => (
          <NumberField key={k} id={k} value={state.rock[k]} label={INPUT[k].label[lang]} unit={INPUT[k].unit} onChange={(text) => onState(edited(state, { rock: { ...state.rock, [k]: text } }))} />
        ))}
      </div>
      <p className="fr-fine">
        {state.reports === 'curve'
          ? t(lang, 'The pattern of the measured blasts. All seven may stay empty while one length is known.', 'La malla de las voladuras medidas. Los siete pueden quedar vacíos si se conoce una longitud.')
          : t(lang, 'These four may stay empty.', 'Estos cuatro pueden quedar vacíos.')}
      </p>
    </div>
  );
}

function PlanRail({ state, onState }: RailProps) {
  const lang = useShellLang();
  return (
    <div className="fr-sv-rail" data-mine-rail="plan">
      <div className="fr-sv-fields">
        {PATTERN_KEYS.map((k) => (
          <NumberField key={k} id={k} value={state.plan[k]} label={INPUT[k].label[lang]} unit={INPUT[k].unit} hint={state.reports === 'curve' && k !== 'powder_factor_kg_m3' ? state.pattern[k] || undefined : undefined} onChange={(text) => onState(edited(state, { plan: { ...state.plan, [k]: text } }))} />
        ))}
        {/* The target asks a question of the answer and changes none of it, so it leaves the example or the case loaded. */}
        {state.reports === 'curve' ? (
          <>
            <NumberField id="curve_pct" value={state.curvePct} label={t(lang, 'This percent of the pile', 'Este porcentaje de la pila')} unit="%" onChange={(curvePct) => onState({ ...state, curvePct })} />
            <NumberField id="curve_cm" value={state.curveCm} label={t(lang, 'should pass this size', 'debe pasar este tamaño')} unit="cm" onChange={(curveCm) => onState({ ...state, curveCm })} />
          </>
        ) : state.reports === 'share' ? (
          <NumberField id="target_pct" value={state.targetPct} label={t(lang, 'Smallest percent you accept', 'Menor porcentaje que acepta')} unit="%" onChange={(targetPct) => onState({ ...state, targetPct })} />
        ) : (
          <NumberField id="target" value={state.targetCm} label={t(lang, 'Largest mean size you accept', 'Mayor tamaño medio que acepta')} unit="cm" onChange={(targetCm) => onState({ ...state, targetCm })} />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* The view                                                                                      */
/* ------------------------------------------------------------------------------------------- */

type Answered = Extract<NextBlast, { ok: true }>;

interface ViewProps {
  sel: Selection;
  report: MineHypothesesReport | null | undefined;
  shares: ShareReport | null | undefined;
  curves: CurveReport | null | undefined;
  state: MineState;
}

export function NextBlastView({ sel, report, shares, curves, state }: ViewProps) {
  const lang = useShellLang();
  const inputs = useMemo(() => readMine(state), [state]);
  const answers = useMemo(() => {
    if (!report || !inputs.plan || state.reports !== 'size') return null;
    return { own: predictNext(report.prior, inputs.facts, inputs.plan, inputs.measured), none: predictNext(report.prior, inputs.facts, inputs.plan, []) };
  }, [report, inputs, state.reports]);
  if (report === undefined) {
    return (
      <p className="caos-pending" data-state="loading">
        {t(lang, 'Loading what the other mines taught', 'Cargando lo que enseñaron las otras minas')}
      </p>
    );
  }
  if (report === null) {
    return (
      <p className="caos-pending" data-state="unavailable">
        {`${notAvailable(lang)}: ${t(lang, 'this build carries nothing learned from other mines in its benchmark, so there is no answer to compute.', 'este build no trae en su benchmark lo aprendido de otras minas, así que no hay respuesta que calcular.')}`}
      </p>
    );
  }
  // A percent or a curve can only be chosen where the benchmark carries what it needs.
  if (state.reports === 'share' && shares) return <NextShareView sel={sel} report={report} shares={shares} state={state} inputs={inputs} lang={lang} />;
  if (state.reports === 'curve' && curves) return <NextCurveView sel={sel} report={report} curves={curves} state={state} lang={lang} />;
  // The measured size of the open case's blast stands beside its prediction only while the case is loaded untouched.
  const fired = state.loaded === 'case' && sel.blast.x50_measured_m ? sel.blast.x50_measured_m : null;
  return (
    <ViewsRow shares={[3, 2]}>
      <SizesCard sel={sel} state={state} inputs={inputs} own={answers?.own ?? null} none={answers?.none ?? null} fired={fired} lang={lang} />
      <AnswerCard sel={sel} report={report} state={state} inputs={inputs} own={answers?.own ?? null} none={answers?.none ?? null} fired={fired} lang={lang} />
    </ViewsRow>
  );
}

type SizeCardProps = CardProps<NextBlast> & { state: MineState; fired: number | null };

function SizesCard({ sel, state, inputs, own, none, fired, lang }: SizeCardProps) {
  const title: Bi = { en: 'The mean size the next blast can have', es: 'El tamaño medio que puede tener la próxima voladura' };
  const both = own?.ok && none?.ok ? { own, none } : null;
  const drawn = useMemo(() => {
    if (!both) return null;
    const own1: Answered = both.own;
    const sizesM = densityGridM([own1.mixture, both.none.mixture]);
    return {
      sizesM,
      own: sizesM.map((s) => densityAt(own1.mixture, s)),
      none: sizesM.map((s) => densityAt(both.none.mixture, s)),
      below: sizesM.map((s) => chanceBelow(own1.mixture, s)),
    };
  }, [both?.own, both?.none]);
  const n = inputs.measured.length;
  return (
    <PlotCard
      fill
      title={title}
      lane="live"
      provenance={provenanceOfMine(state, inputs.measured.length)}
      dataKey={sel.stateKey}
      note={{
        en: 'How likely each mean size is, on a log axis: the solid line with your measured blasts, the dashed one with none of them. The bar along the axis holds 90 percent of the chance. Points are your measured blasts, whatever their design. Three sizes that agree make the solid line narrow, too narrow when they agree by luck; three that differ keep it wide.',
        es: 'Qué tan probable es cada tamaño medio, en eje logarítmico: la línea continua con sus voladuras medidas, la segmentada sin ninguna. La barra sobre el eje encierra el 90 por ciento de la probabilidad. Los puntos son sus voladuras medidas, con el diseño que tuvieran. Tres tamaños que coinciden angostan la línea continua, demasiado cuando coinciden por azar; tres que difieren la dejan ancha.',
      }}
    >
      <Stage label={title}>
        {({ width, height }) => (
          <div className="fr-stagebox" style={{ width, height }}>
            <div className="fr-sv-chart" data-chart="next-blast" data-lines={drawn ? (n ? 2 : 1) : 0} data-measured={n} data-fired={fired === null ? 0 : 1}>
              {drawn && own?.ok ? (
                <LikelihoodCurves
                  sizesM={drawn.sizesM}
                  curves={[
                    ...(n ? [{ id: 'own', label: withBlasts(n), values: drawn.own }] : []),
                    { id: 'none', label: NOTHING, values: drawn.none, dashed: n > 0 },
                  ]}
                  below={drawn.below}
                  measuredM={inputs.measured.map((b) => b.x50_m as number)}
                  intervalM={own.interval_90_m}
                  marks={[
                    ...(inputs.targetM ? [{ sizeM: inputs.targetM, label: { en: 'your limit', es: 'su límite' } }] : []),
                    ...(fired ? [{ sizeM: fired, label: { en: 'what it measured', es: 'lo que midió' } }] : []),
                  ]}
                  height="fill"
                />
              ) : (
                <p className="fr-note fr-note-warn" data-mine-none>
                  {noAnswer(inputs, own, lang)}
                </p>
              )}
            </div>
          </div>
        )}
      </Stage>
    </PlotCard>
  );
}

function AnswerCard({ sel, report, state, inputs, own, none, fired, lang }: SizeCardProps & { report: MineHypothesesReport }) {
  const title: Bi = { en: 'The answer, and what it rests on', es: 'La respuesta y en qué se apoya' };
  const n = inputs.measured.length;
  const mean = meanMeasuredM(inputs.measured);
  const columns = [...(n && own?.ok ? [{ id: 'own', head: withBlasts(n)[lang], a: own }] : []), ...(none?.ok ? [{ id: 'none', head: NOTHING[lang], a: none }] : [])];
  const chance = (a: Answered) => num(chanceBelow(a.mixture, inputs.targetM as number) * 100, 0, lang);
  return (
    <PlotCard
      fill
      title={title}
      lane="live"
      provenance={provenanceOfMine(state, inputs.measured.length)}
      dataKey={sel.stateKey}
      note={{
        en: `450 ideas of how a mine behaves, weighed by ${report.prior.meta.n_blasts} blasts of ${report.prior.meta.n_mines} mines and quarries, then by yours. The last two rows are what they say of your mine.`,
        es: `450 ideas de cómo se comporta una mina, ponderadas con ${report.prior.meta.n_blasts} voladuras de ${report.prior.meta.n_mines} minas y canteras, y luego con las suyas. Las dos últimas filas son lo que dicen de su mina.`,
      }}
    >
      <div className="fr-scrolly fr-sv-tablebox">
        {columns.length ? (
          <table className="fr-table caos-table fr-sv-table fr-nb-answer" data-mine-answer={columns.length}>
            <thead>
              <tr>
                <th />
                {columns.map((c) => <th key={c.id}>{c.head}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t(lang, 'mean size x50, cm', 'tamaño medio x50, cm')}</td>
                {columns.map((c) => <td key={c.id} data-mine-x50={c.id}>{cm(c.a.x50_m, lang)}</td>)}
              </tr>
              <tr>
                <td>{t(lang, '9 of 10 times, cm', '9 de 10 veces, cm')}</td>
                {columns.map((c) => <td key={c.id} data-mine-interval={c.id}>{`${cm(c.a.interval_90_m[0], lang)} ${t(lang, 'to', 'a')} ${cm(c.a.interval_90_m[1], lang)}`}</td>)}
              </tr>
              {inputs.targetM ? (
                <tr>
                  <td>{t(lang, `chance of ${cm(inputs.targetM, lang)} cm or less, %`, `probabilidad de ${cm(inputs.targetM, lang)} cm o menos, %`)}</td>
                  {columns.map((c) => <td key={c.id} data-mine-chance={c.id}>{chance(c.a)}</td>)}
                </tr>
              ) : null}
              {mean !== null ? (
                <tr>
                  <td>{n === 1 ? t(lang, 'the size you measured, cm', 'el tamaño que midió, cm') : t(lang, 'mean of your sizes, cm', 'media de sus tamaños, cm')}</td>
                  {columns.map((c) => <td key={c.id}>{c.id === 'own' ? cm(mean, lang) : ''}</td>)}
                </tr>
              ) : null}
              {fired ? (
                <tr>
                  <td>{t(lang, `what ${sel.blast.blast_id} measured, cm`, `lo que midió ${sel.blast.blast_id}, cm`)}</td>
                  {columns.map((c, i) => <td key={c.id} data-mine-fired>{i === 0 ? cm(fired, lang) : ''}</td>)}
                </tr>
              ) : null}
              {readings(report.prior).map((r) => (
                <tr key={r.id}>
                  <td>{r.label[lang]}</td>
                  {columns.map((c) => <td key={c.id} data-mine-reading={`${r.id} ${c.id}`}>{num(r.value(c.a.beliefs), 0, lang)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="fr-note" data-mine-waiting>
            {t(lang, 'The answer appears here once the plan has its four values. Measured blasts are optional: with none, it rests on the other mines alone.', 'La respuesta aparece aquí cuando el plan tiene sus cuatro valores. Las voladuras medidas son opcionales: sin ellas, se apoya solo en las otras minas.')}
          </p>
        )}
        <LeftOut inputs={inputs} lang={lang} />
        {own?.ok ? <p className="fr-note" data-mine-test={n}>{testSentence(report, n, lang)}</p> : null}
        {state.loaded === 'case' ? (
          <p className="fr-note" data-mine-seen>
            {t(lang, `${sel.blast.site} is one of the mines the method learned from, so this shows how it works and does not test it.`, `${sel.blast.site} es una de las minas de las que aprendió el método: esto muestra cómo trabaja y no lo pone a prueba.`)}
          </p>
        ) : state.loaded ? (
          <p className="fr-note" data-mine-example>
            {t(lang, 'An example with invented numbers for a limestone quarry in Turkey. Type your own in the rail, or paste spreadsheet rows: burden, spacing, bench height, powder factor, size.', 'Un ejemplo con números inventados para una cantera de caliza en Turquía. Escriba las suyas en el panel, o pegue filas de una planilla: bordo, espaciamiento, altura de banco, factor de carga, tamaño.')}
          </p>
        ) : null}
      </div>
    </PlotCard>
  );
}
