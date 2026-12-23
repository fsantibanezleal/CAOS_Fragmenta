/**
 * The Design group's third sub-tab: the two published models fitted on sieved full-scale blasts, run in the browser on the
 * reader's inputs (docs/design/features/published-sieved-models/).
 *
 * The models are `src/engine/sieved.ts`, a port held to the engine by the benchmark's ten fixtures. A model draws only when
 * every input it needs is given and in range, and names what it lacks otherwise; it never imputes. The preset and the in-fit
 * flags are read from the benchmark's `published_sieved`, never typed here.
 */

import { PlotCard, Stage, useShellLang, ViewsRow } from '@fasl-work/caos-app-shell';
import { useEffect, useMemo, useState } from 'react';

import {
  curveSpecs,
  editInput,
  emptyState,
  fromBlast,
  inFit,
  inputLabel,
  inputUnit,
  lackText,
  MODEL_IDS,
  MODEL_LABEL,
  parseInputs,
  presetMeasuredM,
  presetState,
  runSieved,
  sizeAtM,
  SIEVED_KEYS,
  type Bi,
  type SievedState,
} from '../engine/sieved';
import { loadBenchmark } from '../lib/artifacts';
import type { Lang, PublishedSieved } from '../lib/contract.types';
import { notAvailable, num } from '../lib/format';
import { SizeCurves } from '../viz/plots';
import type { Selection } from './model';

const t = (lang: Lang, en: string, es: string) => (lang === 'es' ? es : en);

/** The view's title, in both languages. */
export const SIEVED_TITLE: Bi = {
  en: 'Two published models fitted on sieved blasts',
  es: 'Dos modelos publicados ajustados sobre voladuras tamizadas',
};

/** The preset's site and blast as a reader names them. */
const PRESET_NAME = 'El Aljibe 2018 B1';

/** The benchmark's report of the published models: undefined while it loads, null where this build has none. */
export function useSievedReport(): PublishedSieved | null | undefined {
  const [report, setReport] = useState<PublishedSieved | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    loadBenchmark()
      .then((b) => live && setReport(b.published_sieved ?? null))
      .catch(() => live && setReport(null));
    return () => {
      live = false;
    };
  }, []);
  return report;
}

/* ------------------------------------------------------------------------------------------- */
/* The rail: the inputs                                                                          */
/* ------------------------------------------------------------------------------------------- */

export function SievedRail({ sel, state, onState }: { sel: Selection; state: SievedState; onState: (next: SievedState) => void }) {
  const lang = useShellLang();
  const report = useSievedReport();
  const preset = presetState(report);
  return (
    <div className="fr-sv-rail" data-sieved-rail>
      <div className="fr-sv-actions">
        <button type="button" className="fr-sv-btn" data-sieved-action="preset" disabled={!preset} title={preset ? undefined : notAvailable(lang)} onClick={() => preset && onState(preset)}>
          {t(lang, `Fill with ${PRESET_NAME}`, `Llenar con ${PRESET_NAME}`)}
        </button>
        <button type="button" className="fr-sv-btn" data-sieved-action="blast" onClick={() => onState(fromBlast(sel.blast))}>
          {t(lang, 'From the selected blast', 'Desde la voladura seleccionada')}
        </button>
        <button type="button" className="fr-sv-btn" data-sieved-action="clear" onClick={() => onState(emptyState())}>
          {t(lang, 'Clear', 'Borrar')}
        </button>
      </div>
      {report !== null ? null : <p className="fr-fine">{`${notAvailable(lang)}: ${t(lang, 'this build has no published-model report in its benchmark', 'este build no trae el informe de los modelos publicados en su benchmark')}`}</p>}
      <div className="fr-sv-fields">
        {SIEVED_KEYS.map((key) => {
          const label = inputLabel(key)[lang];
          const unit = inputUnit(key);
          return (
            <label key={key} className="fr-sv-field" title={label}>
              <span>{label}</span>
              <span className="fr-sv-entry">
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  className="fr-sv-input"
                  data-sieved-input={key}
                  aria-label={unit ? `${label}, ${unit}` : label}
                  value={state.text[key]}
                  onChange={(e) => onState(editInput(state, key, e.target.value))}
                />
                {unit ? <span className="fr-sv-unit">{unit}</span> : null}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* The view: the curves and the table                                                            */
/* ------------------------------------------------------------------------------------------- */

export function SievedView({ sel, state }: { sel: Selection; state: SievedState }) {
  const lang = useShellLang();
  const report = useSievedReport();
  const results = useMemo(() => runSieved(parseInputs(state)), [state]);
  const drawn = useMemo(() => curveSpecs(results), [results]);
  const measured = state.preset ? presetMeasuredM(report) : null;
  const empty = SIEVED_KEYS.every((k) => state.text[k] === '');
  if (empty && report === undefined) {
    return (
      <p className="caos-pending" data-state="loading">
        {t(lang, 'Loading the published-model report', 'Cargando el informe de los modelos publicados')}
      </p>
    );
  }
  // A build with no report opens empty: an unavailable instrument, said as such, until the reader types the inputs.
  if (empty && report === null) {
    return (
      <p className="caos-pending" data-state="unavailable">
        {`${notAvailable(lang)}: ${t(lang, 'this build has no published-model report in its benchmark, so the sub-tab opens with no inputs; type them in the rail and the models still run.', 'este build no trae el informe de los modelos publicados en su benchmark, así que la subpestaña se abre sin entradas; escríbalas en el panel y los modelos igual corren.')}`}
      </p>
    );
  }
  return (
    <ViewsRow shares={[3, 2]}>
      <CurvesCard sel={sel} drawn={drawn} measuredM={measured} lang={lang} />
      <TableCard sel={sel} results={results} state={state} hasReport={!!report} report={report} lang={lang} />
    </ViewsRow>
  );
}

function CurvesCard({ sel, drawn, measuredM, lang }: { sel: Selection; drawn: ReturnType<typeof curveSpecs>; measuredM: number | null; lang: Lang }) {
  const title = SIEVED_TITLE;
  return (
    <PlotCard
      fill
      title={title}
      lane="live"
      provenance="published"
      dataKey={sel.stateKey}
      note={{
        en: 'Percent passing against size, on a log axis, for each published model whose every input is given in the rail; each is computed in your browser and none is imputed. The red point, shown only for the preset as loaded, is the sieved mean size measured at that blast; any edit removes it, because it belongs to the blast as fired.',
        es: 'Porcentaje pasante contra tamaño, en eje logarítmico, para cada modelo publicado cuyos datos están todos en el panel; cada uno se calcula en su navegador y ninguno se imputa. El punto rojo, visible solo mientras los datos de El Aljibe 2018 B1 siguen tal como se llenaron, es el tamaño medio tamizado medido en esa voladura; cualquier edición lo quita, porque pertenece a la voladura tal como se disparó.',
      }}
    >
      <Stage label={title}>
        {({ width, height }) => (
          <div className="fr-stagebox" style={{ width, height }}>
            <div className="fr-sv-chart" data-chart="sieved-curves" data-lines={drawn.lines} data-measured={measuredM === null ? 0 : 1}>
              {drawn.lines ? (
                <SizeCurves
                  sizesM={drawn.sizesM}
                  curves={drawn.curves}
                  measured={measuredM === null ? [] : [{ sizeM: measuredM, passing: 0.5 }]}
                  sizeMarkers={measuredM === null ? [] : [{ sizeM: measuredM, label: { en: 'measured, sieved', es: 'medido, tamizado' } }]}
                  percentiles={[{ fraction: 0.5, label: 'P50' }]}
                  height="fill"
                />
              ) : (
                <p className="fr-note fr-note-warn">
                  {t(lang, 'No model draws a curve for these inputs: the table says why for each. Fill the inputs in the rail, or load El Aljibe 2018 B1, and the curves are drawn here.', 'Ningún modelo dibuja una curva con estos datos: la tabla dice por qué en cada uno. Llene las entradas del panel, o cargue El Aljibe 2018 B1, y las curvas se dibujan aquí.')}
                </p>
              )}
            </div>
          </div>
        )}
      </Stage>
    </PlotCard>
  );
}

function TableCard({
  sel,
  results,
  state,
  hasReport,
  report,
  lang,
}: {
  sel: Selection;
  results: ReturnType<typeof runSieved>;
  state: SievedState;
  hasReport: boolean;
  report: Parameters<typeof inFit>[0];
  lang: Lang;
}) {
  const title: Bi = { en: 'What each model answers', es: 'Qué responde cada modelo' };
  // The fitted-on-the-site column is the preset's: it reads the report, so a build without one shows it as not available.
  const showFit = state.preset || !hasReport;
  const yes = t(lang, 'yes', 'sí');
  const no = t(lang, 'no', 'no');
  return (
    <PlotCard
      fill
      title={title}
      lane="live"
      provenance="published"
      dataKey={sel.stateKey}
      note={{
        en: 'x50 in millimetres where the model answers, and where it does not the inputs it still lacks or why it refuses. Fitted on the site: whether the published parameters were fitted on the blasts of El Aljibe 2018, read from the benchmark.',
        es: 'x50 en milímetros donde el modelo responde, y donde no, los datos que aún le faltan o por qué se niega. Ajustado en el sitio: si los parámetros publicados se ajustaron sobre las voladuras de El Aljibe 2018, leído del benchmark.',
      }}
    >
      <div className="fr-scrolly fr-sv-tablebox">
        <table className="fr-table caos-table fr-sv-table" data-sieved-rows={MODEL_IDS.length}>
          <thead>
            <tr>
              <th>{t(lang, 'model', 'modelo')}</th>
              <th>x50, mm</th>
              {showFit ? <th>{t(lang, 'fitted on the site', 'ajustado en el sitio')}</th> : null}
            </tr>
          </thead>
          <tbody>
            {MODEL_IDS.map((id) => {
              const r = results[id];
              const flag = inFit(report, id);
              return (
                <tr key={id} data-model={id}>
                  <td>{MODEL_LABEL[id][lang]}</td>
                  {r.ok ? (
                    <td data-x50-mm>{num(r.x50_m * 1000, 1)}</td>
                  ) : (
                    <td data-refusal={r.kind} data-lacks={r.missing.join(',')} title={lackText(r, lang)} className="fr-sv-lacks" colSpan={showFit ? 2 : 1}>
                      {r.kind === 'missing' ? `${t(lang, 'lacks', 'falta')}: ${lackText(r, lang)}` : lackText(r, lang)}
                    </td>
                  )}
                  {showFit && r.ok ? <td>{flag === null ? notAvailable(lang) : flag ? yes : no}</td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
        {state.preset && hasReport ? (
          <p className="fr-note" data-sieved-sentence>
            {t(
              lang,
              `These are the inputs of ${PRESET_NAME}, a published quarry blast, not of the open case. A model fitted on a site predicts it in sample; only xP-frag is out of sample at El Aljibe.`,
              `Estas son las entradas de ${PRESET_NAME}, una voladura publicada de una cantera, no del caso abierto. Un modelo ajustado sobre un sitio lo predice dentro de la muestra; solo xP-frag queda fuera de la muestra en El Aljibe.`,
            )}
          </p>
        ) : null}
        <SizesTable results={results} lang={lang} />
      </div>
    </PlotCard>
  );
}

/** The percentages passing of the sizes table: each lies on both models' grids. */
const PERCENTS = [10, 20, 30, 40, 50, 60, 70, 80, 90];

/** The size each answering model puts at each percentage passing, read from the same curves as the chart. */
function SizesTable({ results, lang }: { results: ReturnType<typeof runSieved>; lang: Lang }) {
  const answered = MODEL_IDS.map((id) => results[id]).filter((r) => r.ok);
  if (!answered.length) return null;
  return (
    <>
      <p className="fr-fine">{t(lang, 'Size in millimetres at each percent passing', 'Tamaño en milímetros en cada porcentaje pasante')}</p>
      <table className="fr-table caos-table fr-sv-table" data-sieved-sizes={PERCENTS.length}>
        <thead>
          <tr>
            <th>{t(lang, '% passing', '% pasante')}</th>
            {answered.map((r) => (
              <th key={r.id}>{r.id === 'xp-frag' ? 'xP-frag' : r.id}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERCENTS.map((percent) => (
            <tr key={percent}>
              <td>{num(percent, 0)}</td>
              {answered.map((r) => {
                const size = r.ok ? sizeAtM(r, percent) : null;
                return <td key={r.id}>{size === null ? notAvailable(lang) : num(size * 1000, 1)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
