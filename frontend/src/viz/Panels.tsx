/**
 * The panels that carry the product's caveats: refusals, uncertainty, provenance and the decision.
 *
 * These are not chrome. An abstention that renders as a blank cell is indistinguishable from a
 * missing feature, and a learned number without its withheld site is indistinguishable from a
 * memory. Each panel here exists because leaving it out would let the page overstate itself.
 */

import { useShellLang } from '@fasl-work/caos-app-shell';
import { AlertTriangle, Ban, CheckCircle2, Info, TrendingDown, TrendingUp } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

import {
  ARM_BY_ID,
  formatScore,
  formatSize,
  type Tier,
  TIER_LABEL,
} from '../lib/artifacts';
import type { CaseArtifact, PredictionCell, ScoreBlock } from '../lib/contract.types';
import { notAvailable, num } from '../lib/format';
import { leakageText, licenceParts } from '../lib/provenance-text';

/* ------------------------------------------------------------------------------------------- */
/* Provenance                                                                                    */
/* ------------------------------------------------------------------------------------------- */

/**
 * What a reader needs before believing any learned number on this page.
 *
 * A model that was trained on a campaign and is then shown predicting that campaign is displaying a
 * memory. The bake withholds the site and asserts it; this panel is where that assertion becomes
 * visible instead of staying in a manifest nobody opens.
 */
export function ProvenancePanel({ artifact }: { artifact: CaseArtifact }) {
  const lang = useShellLang();
  const { provenance } = artifact;
  const withheld = provenance.held_out_site;
  const licence = licenceParts(artifact.case.licence, lang);
  const leakage = leakageText(provenance.leakage_note, lang);

  return (
    <section className="fr-panel">
      <h3>
        <Info size={15} aria-hidden="true" />
        {lang === 'es' ? 'Procedencia' : 'Provenance'}
      </h3>
      <dl className="fr-kv">
        <dt>{lang === 'es' ? 'Origen' : 'Origin'}</dt>
        <dd>
          {artifact.case.real_or_synthetic === 'real'
            ? lang === 'es'
              ? 'voladuras reales medidas'
              : 'real measured blasts'
            : lang === 'es'
              ? 'diseño sintético, sin medición'
              : 'synthetic design, no measurement'}
        </dd>
        {artifact.case.doi ? (
          <>
            <dt>DOI</dt>
            <dd>
              <a href={`https://doi.org/${artifact.case.doi}`} rel="noreferrer noopener" target="_blank">
                {artifact.case.doi}
              </a>
            </dd>
          </>
        ) : null}
        <dt>{lang === 'es' ? 'Licencia' : 'Licence'}</dt>
        {licence ? (
          <dd>
            {licence.text}
            {licence.name ? <span translate="no">{licence.name}</span> : null}
          </dd>
        ) : (
          <dd lang="en" translate="no">
            {artifact.case.licence}
          </dd>
        )}
        <dt>{lang === 'es' ? 'Sitio excluido' : 'Withheld site'}</dt>
        <dd className={withheld ? 'fr-ok' : ''}>
          {withheld ? (
            <>
              <CheckCircle2 size={13} aria-hidden="true" /> {withheld} (
              {provenance.n_training_rows}{' '}
              {lang === 'es' ? 'filas de entrenamiento' : 'training rows'})
            </>
          ) : (
            <>{lang === 'es' ? 'nada que excluir' : 'nothing to withhold'}</>
          )}
        </dd>
      </dl>
      <p className="fr-note" lang={leakage === null ? 'en' : undefined}>
        {leakage ?? provenance.leakage_note}
      </p>
      <p className="fr-fine">
        {lang === 'es' ? 'motor' : 'engine'} {provenance.engine.package} {provenance.engine.version} ·{' '}
        {lang === 'es' ? 'corpus' : 'corpus'} {provenance.corpus_digest.slice(0, 12)}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* Refusals                                                                                      */
/* ------------------------------------------------------------------------------------------- */

/** What the list says for a refusal with no reason; it should not occur once every reason is baked (BL-039). */
const NO_REASON = { en: 'no reason recorded', es: 'sin razón registrada' };

/**
 * The refusals grouped by the text of their reason in the language shown (BL-039). The reasons are baked as {en, es};
 * one language shows in one place, so a Spanish page never prints English, and a refusal with no reason says so in the
 * language shown.
 */
export function refusalGroups(
  refusals: readonly (readonly [string, PredictionCell])[],
  lang: 'en' | 'es',
): Map<string, string[]> {
  const byReason = new Map<string, string[]>();
  for (const [blastId, cell] of refusals) {
    const reason = (cell.reason ?? NO_REASON)[lang];
    byReason.set(reason, [...(byReason.get(reason) ?? []), blastId]);
  }
  return byReason;
}

/**
 * The refusals on this case, grouped by reason.
 *
 * A refusal is a result. Rendering it as an empty cell would make the product look like it answered
 * everything, which is the failure this whole panel exists to prevent.
 */
export function AbstentionPanel({
  artifact,
  arm,
}: {
  artifact: CaseArtifact;
  arm: string;
}) {
  const lang = useShellLang();
  const row = artifact.predictions[arm] ?? {};
  const refusals = Object.entries(row).filter(([, cell]) => cell.abstained);
  if (refusals.length === 0) return null;

  const byReason = refusalGroups(refusals, lang);

  return (
    <section className="fr-panel">
      <h3>
        <Ban size={15} aria-hidden="true" />
        {lang === 'es'
          ? `Se abstiene en ${refusals.length} de ${Object.keys(row).length} voladuras`
          : `Abstains on ${refusals.length} of ${Object.keys(row).length} blasts`}
      </h3>
      <ul className="fr-reasons">
        {[...byReason.entries()].map(([reason, ids]) => (
          <li key={reason}>
            <code>{ids.length === 1 ? ids[0] : `${ids.length} ${lang === 'es' ? 'voladuras' : 'blasts'}`}</code>
            <span>{reason}</span>
          </li>
        ))}
      </ul>
      <p className="fr-fine">
        {lang === 'es'
          ? 'Una abstención es un resultado. Un número aquí sería una invención.'
          : 'An abstention is a result. A number here would be an invention.'}
      </p>
    </section>
  );
}

/**
 * Every arm's refusals on a case, each arm's grouped by reason in the language shown (BL-049). Only an arm that
 * abstained on some blast is listed, and only its abstained blasts: an arm that answered shows no refusal.
 */
export function refusalsOfCase(
  artifact: CaseArtifact,
  lang: 'en' | 'es',
): { arm: string; total: number; groups: Map<string, string[]> }[] {
  const lists: { arm: string; total: number; groups: Map<string, string[]> }[] = [];
  for (const [arm, row] of Object.entries(artifact.predictions)) {
    const refusals = Object.entries(row).filter(([, cell]) => cell.abstained);
    if (refusals.length) lists.push({ arm, total: Object.keys(row).length, groups: refusalGroups(refusals, lang) });
  }
  return lists;
}

/**
 * The refusals of a case grouped by reason across its arms, in the language shown (BL-049): one row per reason, with the
 * arms that give it and the blasts it covers. A case where every arm refuses one design for one reason reads as one row.
 */
export function refusalsByReason(
  artifact: CaseArtifact,
  lang: 'en' | 'es',
): { reason: string; arms: string[]; blasts: string[] }[] {
  const byReason = new Map<string, { arms: string[]; blasts: Set<string> }>();
  for (const { arm, groups } of refusalsOfCase(artifact, lang)) {
    for (const [reason, ids] of groups) {
      const entry = byReason.get(reason) ?? { arms: [], blasts: new Set<string>() };
      entry.arms.push(arm);
      for (const id of ids) entry.blasts.add(id);
      byReason.set(reason, entry);
    }
  }
  return [...byReason.entries()].map(([reason, { arms, blasts }]) => ({ reason, arms, blasts: [...blasts] }));
}

/**
 * The refusals of every arm, for a case where no arm is ranked (BL-049). That is where they matter most: a case where
 * every arm abstains, such as the degenerate-design control, would otherwise show a chart and no list of the refusals.
 * When no arm answers any blast it says so plainly.
 */
export function RefusalsPanel({
  artifact,
  noneAnswers,
  lang: forced,
}: {
  artifact: CaseArtifact;
  noneAnswers: boolean;
  /** The language to write in; the shell's by default (a server render has no live store, so the tests name it). */
  lang?: 'en' | 'es';
}) {
  const shell = useShellLang();
  const lang = forced ?? shell;
  const rows = refusalsByReason(artifact, lang);
  if (rows.length === 0) return null;
  return (
    <section className="fr-panel" data-panel="refusals" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <p className="fr-note">
        {noneAnswers
          ? lang === 'es'
            ? 'Ningún modelo responde en este caso: todos rechazan sus diseños.'
            : 'No model answers on this case: every model refuses its designs.'
          : lang === 'es'
            ? 'Estos modelos rechazan parte de los diseños de este caso.'
            : 'These models refuse some of the designs of this case.'}
      </p>
      <table className="fr-table caos-table" data-refusals={rows.length} style={{ flex: '1 1 auto', width: '100%', tableLayout: 'auto' }}>
        <thead>
          <tr>
            <th scope="col">{lang === 'es' ? 'Razón' : 'Reason'}</th>
            <th scope="col">{lang === 'es' ? 'Modelos' : 'Models'}</th>
            <th scope="col">{lang === 'es' ? 'Voladuras' : 'Blasts'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ reason, arms, blasts }) => (
            <tr key={reason} data-reason-arms={arms.length}>
              <td style={{ whiteSpace: 'normal' }}>{reason}</td>
              <td style={{ whiteSpace: 'normal' }} data-arms={arms.join(' ')}>{arms.join(', ')}</td>
              <td>{blasts.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fr-fine">
        {lang === 'es'
          ? 'Una abstención es un resultado. Un número aquí sería una invención.'
          : 'An abstention is a result. A number here would be an invention.'}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* The metric block                                                                              */
/* ------------------------------------------------------------------------------------------- */

/**
 * Both variance statistics, each named.
 *
 * They differ by a factor of two and a half for the Kuznetsov predictor on the published hold-out. A
 * screen that prints one of them under a bare label is showing something a reader will misread, and
 * that misreading is the single most consequential error in this literature.
 */
export function ScorePanel({
  score,
  nullScore,
  title,
}: {
  score: ScoreBlock;
  nullScore?: ScoreBlock;
  title?: string;
}) {
  const lang = useShellLang();

  if (!score.scoreable) {
    return (
      <section className="fr-panel">
        {title ? <h3>{title}</h3> : null}
        <p className="fr-note">
          {score.reason?.[lang] ??
            (lang === 'es' ? 'este caso no es puntuable' : 'this case is not scoreable')}
        </p>
      </section>
    );
  }

  const beatsNull =
    nullScore?.rmse_m !== undefined &&
    nullScore.rmse_m !== null &&
    score.rmse_m !== undefined &&
    score.rmse_m !== null
      ? (nullScore.rmse_m - score.rmse_m) / nullScore.rmse_m
      : null;

  return (
    <section className="fr-panel">
      {title ? <h3>{title}</h3> : null}
      <dl className="fr-kv fr-kv-metrics">
        <dt title="1 - SS_res / SS_tot about the 1:1 line. What a reader assumes R2 means.">
          {lang === 'es' ? 'Varianza explicada (identidad)' : 'Variance explained (identity)'}
        </dt>
        <dd className={(score.r2_identity ?? 0) > 0 ? 'fr-ok' : 'fr-bad'}>
          {formatScore(score.r2_identity)}
          {score.r2_identity_interval ? (
            <span className="fr-fine">
              {' '}
              [{formatScore(score.r2_identity_interval[0], 2)},{' '}
              {formatScore(score.r2_identity_interval[1], 2)}]
            </span>
          ) : null}
        </dd>
        <dt title="The square of the correlation between predicted and measured. What the source papers report.">
          {lang === 'es' ? 'Correlación al cuadrado' : 'Squared correlation'}
        </dt>
        <dd>{formatScore(score.pearson_r2)}</dd>
        <dt>RMSE</dt>
        <dd>{formatSize(score.rmse_m)}</dd>
        <dt>MAPE</dt>
        <dd>{score.mape_pct === null || score.mape_pct === undefined ? notAvailable() : `${num(score.mape_pct, 1)}%`}</dd>
        <dt title="A near-zero bias with a large error is exactly where the two variance statistics diverge.">
          {lang === 'es' ? 'Sesgo' : 'Bias'}
        </dt>
        <dd>{formatSize(score.bias_m)}</dd>
        <dt>{lang === 'es' ? 'Puntuados / abstenidos' : 'Scored / abstained'}</dt>
        <dd>
          {score.n_scored ?? 0} / {score.n_abstained ?? 0}
        </dd>
      </dl>
      {beatsNull !== null ? (
        <p className={`fr-note ${beatsNull > 0 ? 'fr-note-ok' : 'fr-note-warn'}`}>
          {beatsNull > 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}{' '}
          {lang === 'es'
            ? `Mejora sobre predecir una constante: ${num(beatsNull * 100, 0)} por ciento en RMSE.`
            : `Beats predicting a constant by ${num(beatsNull * 100, 0)} percent on RMSE.`}
        </p>
      ) : null}
      {score.worst_rows && score.worst_rows.length ? (
        <>
          <h4>{lang === 'es' ? 'Dónde más falla' : 'Where it fails hardest'}</h4>
          <table className="fr-table fr-table-compact">
            <thead>
              <tr>
                <th>{lang === 'es' ? 'voladura' : 'blast'}</th>
                <th>{lang === 'es' ? 'medido' : 'measured'}</th>
                <th>{lang === 'es' ? 'predicho' : 'predicted'}</th>
                <th>{lang === 'es' ? 'error' : 'error'}</th>
              </tr>
            </thead>
            <tbody>
              {score.worst_rows.map((worst) => (
                <tr key={worst.blast_id}>
                  <td>
                    <code>{worst.blast_id}</code>
                  </td>
                  <td>{formatSize(worst.measured_m)}</td>
                  <td>{formatSize(worst.predicted_m)}</td>
                  <td className={worst.error_m > 0 ? 'fr-warn' : 'fr-bad'}>
                    {worst.error_pct > 0 ? '+' : ''}
                    {num(worst.error_pct, 0)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* Uncertainty on a single learned prediction                                                    */
/* ------------------------------------------------------------------------------------------- */

/**
 * The published network reports a coefficient of variation across its eight simulations, reaching
 * 0.76 on one blast in its own tables. Carrying it per prediction turns that from a footnote into
 * something a reader can act on.
 */
export function SimulationSpread({ cell }: { cell: PredictionCell }) {
  const lang = useShellLang();
  if (cell.cv === null || cell.cv === undefined || !cell.n_simulations) return null;
  const unstable = cell.cv > 0.25;
  return (
    <p className={`fr-note ${unstable ? 'fr-note-warn' : ''}`}>
      {unstable ? <AlertTriangle size={13} /> : <Info size={13} />}{' '}
      {lang === 'es'
        ? `Promedio de ${cell.n_simulations} simulaciones; coeficiente de variación ${num(cell.cv, 2)}.`
        : `Mean of ${cell.n_simulations} simulations; coefficient of variation ${num(cell.cv, 2)}.`}{' '}
      {unstable
        ? lang === 'es'
          ? 'Aquí la respuesta depende de la semilla, no del modelo.'
          : 'Here the answer depends on the seed rather than on the model.'
        : ''}
    </p>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* The decision layer                                                                            */
/* ------------------------------------------------------------------------------------------- */

export interface DecisionInputs {
  targetP80M: number;
  oversizeLimitM: number;
  predictedX50M: number | null;
  predictedP80M: number | null;
  oversizeFraction: number | null;
  finesFraction: number | null;
  armId: string;
}

/**
 * Diagnosis, severity, driver and a concrete recommendation.
 *
 * Driven by the selected arm and the entered target, never by a hard-coded string. A decision panel
 * that says the same thing whatever the inputs is a decoration with a border.
 */
export function DecisionPanel({ inputs }: { inputs: DecisionInputs }) {
  const lang = useShellLang();
  const { targetP80M, predictedP80M, predictedX50M, oversizeFraction, oversizeLimitM, armId } = inputs;
  const arm = ARM_BY_ID.get(armId);

  if (predictedP80M === null || predictedX50M === null) {
    return (
      <section className="fr-panel">
        <h3>{lang === 'es' ? 'Decisión' : 'Decision'}</h3>
        <p className="fr-note fr-note-warn">
          {lang === 'es'
            ? 'El modelo seleccionado se abstiene en este diseño, así que no hay recomendación que dar.'
            : 'The selected model abstains on this design, so there is no recommendation to give.'}
        </p>
      </section>
    );
  }

  const ratio = predictedP80M / targetP80M;
  const meets = ratio <= 1.0;
  const severity = Math.abs(ratio - 1);
  const severityLabel =
    severity < 0.1
      ? lang === 'es'
        ? 'marginal'
        : 'marginal'
      : severity < 0.35
        ? lang === 'es'
          ? 'moderada'
          : 'moderate'
        : lang === 'es'
          ? 'grande'
          : 'large';

  const recommendation = meets
    ? lang === 'es'
      ? 'El diseño alcanza el objetivo. Si busca ahorro, pruebe reducir el factor de carga en pasos de 10 por ciento y observe la cola gruesa.'
      : 'The design meets the target. If cost matters, try cutting the powder factor in 10 percent steps and watch the coarse tail.'
    : ratio > 1.4
      ? lang === 'es'
        ? 'El diseño queda muy grueso. Cierre el bordo y suba el factor de carga a la vez; una sola palanca no cubre esta brecha.'
        : 'The design is far too coarse. Tighten the burden and raise the powder factor together; one lever will not close this gap.'
      : lang === 'es'
        ? 'El diseño queda grueso. Cierre el bordo entre 10 y 15 por ciento antes de tocar el explosivo: es el cambio más barato.'
        : 'The design is coarse. Tighten the burden by 10 to 15 percent before touching the explosive: it is the cheaper change.';

  return (
    <section className="fr-panel">
      <h3>{lang === 'es' ? 'Decisión' : 'Decision'}</h3>
      <div className={`fr-verdict ${meets ? 'fr-verdict-ok' : 'fr-verdict-bad'}`}>
        {meets ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
        <div>
          <strong>
            {meets
              ? lang === 'es'
                ? 'Cumple el objetivo'
                : 'Meets the target'
              : lang === 'es'
                ? 'No cumple el objetivo'
                : 'Misses the target'}
          </strong>
          <span>
            P80 {formatSize(predictedP80M)} {lang === 'es' ? 'contra objetivo' : 'against a target of'}{' '}
            {formatSize(targetP80M)}
          </span>
        </div>
      </div>
      <dl className="fr-kv">
        <dt>{lang === 'es' ? 'Severidad' : 'Severity'}</dt>
        <dd>
          {severityLabel} ({num(severity * 100, 0)}%)
        </dd>
        <dt>{lang === 'es' ? 'Sobre tamaño' : 'Oversize'}</dt>
        <dd>
          {oversizeFraction === null
            ? notAvailable()
            : `${num(oversizeFraction * 100, 1)}% ${lang === 'es' ? 'sobre' : 'above'} ${formatSize(oversizeLimitM)}`}
        </dd>
        <dt>{lang === 'es' ? 'Según' : 'According to'}</dt>
        <dd>{arm ? arm.label[lang] : armId}</dd>
      </dl>
      <p className="fr-note">{recommendation}</p>
      <p className="fr-fine">
        {lang === 'es'
          ? 'Compensación: cerrar la malla o subir el explosivo produce más finos y más vibración, y cuesta más por tonelada. Este producto no modela ninguna de las tres cosas.'
          : 'Trade-off: tightening the pattern or raising the explosive makes more fines and more vibration, and costs more per tonne. This product models none of the three.'}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* Small shared pieces                                                                           */
/* ------------------------------------------------------------------------------------------- */

export function TierBadge({ tier }: { tier: Tier }) {
  const lang = useShellLang();
  return <span className={`fr-badge fr-badge-${tier}`}>{TIER_LABEL[tier][lang]}</span>;
}

/**
 * One panel failing must not take the page with it.
 *
 * Without a boundary, a single thrown error anywhere in a tab unmounts the whole React tree and the
 * user gets a white screen with nothing to read and nothing to report. That is the worst possible
 * failure for a product whose entire argument is that it says what it cannot do: a blank page is
 * indistinguishable from a page that decided to show nothing.
 *
 * So each panel catches its own error, keeps its heading, and prints what went wrong. The rest of
 * the tab stays usable, and the state is on the element as well as on the screen, so a browser gate
 * can find a broken panel without reading pixels.
 */
class Boundary extends Component<
  { title: ReactNode; lang: string; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Kept: a boundary that swallows the stack makes the failure harder to fix than a white screen.
    console.error('panel failed', this.props.title, error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const es = this.props.lang === 'es';
    return (
      <div className="fr-panel-error" role="alert">
        <p>
          <strong>
            {es ? 'Este panel no pudo dibujarse.' : 'This panel could not be drawn.'}
          </strong>{' '}
          {es
            ? 'El resto de la pestana sigue siendo utilizable. El error va completo a la consola.'
            : 'The rest of the tab is still usable. The full error is in the console.'}
        </p>
        <pre>{String(this.state.error?.message ?? this.state.error)}</pre>
      </div>
    );
  }
}

/**
 * The same containment for a whole tab.
 *
 * The panel-level boundary only helps once a panel has begun rendering. A component that throws
 * before it gets there takes the route with it, which is what happened when a chart library was
 * handed a malformed option: three views went blank and nothing on the page said why.
 */
export function TabBoundary({ id, children }: { id: string; children: ReactNode }) {
  const lang = useShellLang();
  return (
    <div data-tab-panel={id}>
      <Boundary title={id} lang={lang}>
        {children}
      </Boundary>
    </div>
  );
}

export function Panel({
  id,
  title,
  children,
  note,
}: {
  id?: string;
  title: ReactNode;
  children: ReactNode;
  note?: ReactNode;
}) {
  const lang = useShellLang();
  return (
    <section className="fr-panel" data-panel={id ?? ''}>
      <h3>{title}</h3>
      <Boundary title={title} lang={lang}>
        {children}
      </Boundary>
      {note ? <p className="fr-fine">{note}</p> : null}
    </section>
  );
}
