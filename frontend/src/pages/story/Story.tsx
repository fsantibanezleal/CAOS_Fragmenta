/**
 * The guided story (ADR-0082 section 3, shell 0.26.4 `StoryFrame`): four directly addressable steps, `/story/<step>`,
 * over one real campaign (the App's default case unless `?case=` names another). The stage and the docked panel are one
 * state through the shell's linked-view store: selecting a dot on the stage selects its row in the panel and the other
 * way round, and the scrub control moves the cursor marker of every view. The exit lands on the App on the same case.
 */

import { StoryFrame, useLinkedView, useShellLang, type StoryStep } from '@fasl-work/caos-app-shell';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { ArtifactUnavailable, loadBenchmark, loadCase } from '../../lib/artifacts';
import type { BenchmarkArtifact, CaseArtifact, Lang, Text } from '../../lib/contract.types';
import { num, signed } from '../../lib/format';
import { topicPath } from '../../lib/topic';
import { DEFAULT_CASE } from '../../workbench/model';
import {
  armLabel,
  buildStory,
  callouts,
  curveShort,
  cursorCount,
  headline,
  linkedIds,
  orderedArms,
  resolveCursor,
  resolveSelection,
  score,
  sizeCm,
  STORY_STEPS,
  summary,
  VERB,
  type StepId,
  type StoryData,
} from './model';
import { layoutOf, StoryScene, type Size } from './scenes';
import { StoryStage } from './StoryStage';
import './story.css';

const t = (lang: Lang, en: string, es: string) => (lang === 'es' ? es : en);

/** The height the drawing keeps on a phone under the callout band: the axes, the ticks and the objects fit in it. */
export const PHONE_DRAWING_FLOOR = 380;

/** The phone stage floor: the measured band plus the drawing's floor, within the bounds of the frame. */
export function storyStageFloor(band: number): number {
  return Math.min(900, Math.max(560, Math.round(band + PHONE_DRAWING_FLOOR)));
}

/** The exit target: the App the story came from when the link says so, else the App on the story's case. */
export function exitTarget(from: string | null, caseId: string): string {
  const fallback = `/app?case=${encodeURIComponent(caseId)}`;
  return from && from.startsWith('/app') && !from.startsWith('//') && !from.includes('\\') ? from : fallback;
}

const isStep = (value: string): value is StepId => (STORY_STEPS as readonly string[]).includes(value);

function useStoryArtifacts(caseId: string) {
  const [state, setState] = useState<{ caseId: string; artifact: CaseArtifact | null; benchmark: BenchmarkArtifact | null; unavailable: Text | null; error: string | null }>({
    caseId,
    artifact: null,
    benchmark: null,
    unavailable: null,
    error: null,
  });
  useEffect(() => {
    let live = true;
    setState({ caseId, artifact: null, benchmark: null, unavailable: null, error: null });
    Promise.all([loadCase(caseId), loadBenchmark()])
      .then(([artifact, benchmark]) => live && setState({ caseId, artifact, benchmark, unavailable: null, error: null }))
      .catch((error: unknown) => {
        if (!live) return;
        if (error instanceof ArtifactUnavailable) setState({ caseId, artifact: null, benchmark: null, unavailable: error.reason, error: null });
        else setState({ caseId, artifact: null, benchmark: null, unavailable: null, error: error instanceof Error ? error.message : String(error) });
      });
    return () => {
      live = false;
    };
  }, [caseId]);
  return state;
}

/* ------------------------------------------------------------------------------------------- */
/* The docked panel                                                                              */
/* ------------------------------------------------------------------------------------------- */

interface PanelProps {
  step: StepId;
  data: StoryData;
  selected: string;
  cursor: number;
  lang: Lang;
  onSelect: (id: string) => void;
  onScrub: (value: number) => void;
}

/** What each linked row says about its object. */
function itemText(step: StepId, data: StoryData, id: string, lang: Lang): string {
  if (step === 'distribute') {
    const curve = data.curves.find((c) => c.id === id);
    return `${curveShort(id, lang)} · ${t(lang, 'half passes', 'mitad bajo')} ${sizeCm(curve?.x50M ?? null, lang, 1)} cm`;
  }
  if (step === 'decide') {
    const row = data.arms.find((a) => a.id === id);
    return `${armLabel(id, lang).split(/[,:(]/)[0].trim()}${row?.proposed ? t(lang, ' (proposed here)', ' (propuesto aquí)') : ''} · ${score(row?.random ?? null, lang)} / ${score(row?.site ?? null, lang)}`;
  }
  const blast = data.blasts.find((b) => b.id === id);
  if (step === 'predict') return `${id} · ${sizeCm(blast?.measuredM ?? null, lang, 1)} → ${blast?.predictedM === null ? t(lang, 'abstains', 'se abstiene') : sizeCm(blast?.predictedM ?? null, lang, 1)} cm`;
  return `${id} · ${sizeCm(blast?.measuredM ?? null, lang, 1)} cm`;
}

function scrubText(step: StepId, data: StoryData, cursor: number, lang: Lang): { label: string; value: string } {
  if (step === 'distribute') {
    const size = data.curves[0].sizesM[cursor] * 1000;
    return { label: t(lang, 'Sieve size', 'Tamaño de tamiz'), value: `${num(size, size < 10 ? 2 : 0, lang)} mm` };
  }
  if (step === 'decide') {
    const row = orderedArms(data)[cursor];
    return { label: t(lang, 'Model', 'Modelo'), value: armLabel(row.id, lang).split(/[,:(]/)[0].trim() };
  }
  return { label: t(lang, 'Blast', 'Tiro'), value: data.blasts[cursor].id };
}

function Narrative({ step, data, selected, cursor, lang }: Omit<PanelProps, 'onSelect' | 'onScrub'>) {
  if (step === 'measure') {
    const blast = data.blasts[cursor];
    return (
      <p>
        {t(lang, 'At the cursor, blast', 'En el cursor, el tiro')} <strong>{blast.id}</strong> {t(lang, 'measured', 'midió')} <strong>{sizeCm(blast.measuredM, lang, 1)} cm</strong>
        {data.nullMeanM === null ? '.' : t(lang, `; the null model, the training mean of the other sites, would say ${sizeCm(data.nullMeanM, lang, 1)} cm.`, `; el modelo nulo, la media de entrenamiento de los otros sitios, diría ${sizeCm(data.nullMeanM, lang, 1)} cm.`)}
      </p>
    );
  }
  if (step === 'predict') {
    const blast = data.blasts[cursor];
    const error = blast.predictedM === null ? null : (blast.predictedM - blast.measuredM) * 100;
    return (
      <>
        <p>
          {t(lang, 'Blast', 'El tiro')} <strong>{blast.id}</strong>: {t(lang, 'measured', 'medido')} <strong>{sizeCm(blast.measuredM, lang, 1)} cm</strong>, {t(lang, 'predicted', 'predicho')}{' '}
          <strong>{blast.predictedM === null ? t(lang, 'no prediction', 'sin predicción') : `${sizeCm(blast.predictedM, lang, 1)} cm`}</strong>
          {error === null ? '.' : `, ${t(lang, 'error', 'error')} ${signed(error, 1, lang)} cm.`}
        </p>
        <p>
          {t(lang, 'Over the', 'Sobre los')} {data.score?.nScored ?? 0} {t(lang, 'blasts the error is', 'tiros el error es')} <strong>{num((data.score?.rmseM ?? 0) * 100, 1, lang)} cm</strong> {t(lang, '(root mean square) and the variance explained is', '(raíz del error cuadrático medio) y la varianza explicada es')}{' '}
          <strong>{score(data.score?.r2 ?? null, lang)}</strong>.
        </p>
      </>
    );
  }
  if (step === 'distribute') {
    const curve = data.curves.find((c) => c.id === selected) ?? data.curves[0];
    const size = curve.sizesM[cursor] * 1000;
    return (
      <>
        <p>
          <strong>{curveShort(curve.id, lang)}</strong>: {t(lang, 'the smallest 20 percent pass', 'el 20 % más fino pasa')} {sizeCm(curve.p20M, lang, 1)} cm, {t(lang, 'half pass', 'la mitad pasa')} {sizeCm(curve.x50M, lang, 1)} cm {t(lang, 'and 80 percent pass', 'y el 80 % pasa')}{' '}
          <strong>{sizeCm(curve.p80M, lang, 1)} cm</strong>.
        </p>
        <p>
          {t(lang, 'At the cursor,', 'En el cursor,')} {num(size, size < 10 ? 2 : 0, lang)} mm: {data.curves.map((c) => `${curveShort(c.id, lang)} ${num(c.passing[cursor] * 100, 0, lang)} %`).join(' · ')}.
        </p>
      </>
    );
  }
  const row = orderedArms(data)[cursor];
  // The method the reader picked (scene or list), which the callouts show; the scrub cursor may sit on another row.
  const picked = data.arms.find((a) => a.id === selected && a.proposed) ?? (row.proposed ? row : null);
  const v = data.verdict;
  return (
    <>
      <p>
        <strong>{armLabel(row.id, lang).split(/[,:(]/)[0].trim()}</strong>: {t(lang, 'random split', 'partición al azar')} <strong>{score(row.random, lang)}</strong>, {t(lang, 'whole site held out', 'sitio completo retenido')}{' '}
        <strong>{score(row.site, lang)}</strong>.
      </p>
      {picked ? (
        <p data-story-proposed={picked.id}>
          <strong>{armLabel(picked.id, lang)}</strong>{' '}
          {t(lang, `is one of the two methods this product proposes (random split ${score(picked.random, lang)}, site held out ${score(picked.site, lang)}). Against the criterion it declared before its first run it is`, `es uno de los dos métodos que propone este producto (partición al azar ${score(picked.random, lang)}, sitio retenido ${score(picked.site, lang)}). Frente al criterio que declaró antes de su primera corrida queda`)}{' '}
          <strong>{data.proposedVerdicts[picked.id]?.[lang] ?? t(lang, 'not evaluated', 'no evaluado')}</strong>.{' '}
          <Link to={topicPath('/methodology', 'pooling')}>{t(lang, 'The method', 'El método')}</Link>
          {' · '}
          <Link to={topicPath('/benchmark', 'verdict')}>{t(lang, 'its verdict', 'su veredicto')}</Link>
        </p>
      ) : null}
      <p>
        {t(lang, 'The criterion, fixed before the run: the best learned model must be above zero and 0.10 above the null model', 'El criterio, fijado antes de correr: el mejor modelo aprendido debe estar sobre cero y 0,10 sobre el modelo nulo')} ({score(v.nullSite, lang)}).{' '}
        <strong>{v.generalises ? t(lang, 'It is met.', 'Se cumple.') : t(lang, 'It is not met.', 'No se cumple.')}</strong>
      </p>
      <p>
        {t(
          lang,
          `Read with care: the null model’s held-out predictions correlate with the measurements at ${score(v.nullCorrelation, lang)}, so that margin is larger than the skill it measures. The Kuznetsov equation capped at the in-situ block scores ${score(v.cappedSite, lang)} with the site held out, and the two methods this product proposes are reported on the Benchmark page against criteria declared before their first run.`,
          `Para leerlo con cuidado: las predicciones del modelo nulo con el sitio retenido se correlacionan con lo medido en ${score(v.nullCorrelation, lang)}, así que ese margen es mayor que la destreza que mide. La ecuación de Kuznetsov limitada al bloque in situ puntúa ${score(v.cappedSite, lang)} con el sitio retenido, y los dos métodos que propone este producto se informan en la página Benchmark frente a criterios declarados antes de su primera corrida.`,
        )}
      </p>
    </>
  );
}

function StoryPanel(props: PanelProps) {
  const { step, data, selected, cursor, lang, onSelect, onScrub } = props;
  const ids = linkedIds(step, data);
  const n = cursorCount(step, data);
  const read = scrubText(step, data, cursor, lang);
  return (
    <section className="fr-story-evidence" data-story-panel={step}>
      <h2>{VERB[step][lang]}</h2>
      <Narrative {...props} />
      <ul className="fr-story-items" aria-label={t(lang, 'Objects of the stage', 'Objetos del escenario')}>
        {ids.map((id) => (
          <li key={id}>
            <button type="button" data-linked-id={id} data-linked-view="panel" data-linked-selected={id === selected ? 'true' : 'false'} aria-pressed={id === selected} onClick={() => onSelect(id)}>
              {itemText(step, data, id, lang)}
            </button>
          </li>
        ))}
      </ul>
      <label className="fr-story-scrub" data-caos-plot-control="" data-linked-cursor-marker="" data-linked-cursor-position={cursor}>
        <span>
          {read.label} <strong>{read.value}</strong>
        </span>
        <input
          type="range"
          min={0}
          max={n - 1}
          step={1}
          value={cursor}
          data-linked-cursor=""
          aria-label={t(lang, `Move the cursor across the ${read.label.toLowerCase()}s`, `Mover el cursor por ${read.label.toLowerCase()}`)}
          onChange={(event) => onScrub(Number(event.currentTarget.value))}
        />
      </label>
      <span className="badge" data-provenance={data.caseId.startsWith('real-') ? 'real' : 'synthetic'}>
        {data.caseId.startsWith('real-') ? t(lang, 'Real campaign', 'Campaña real') : t(lang, 'Designed case', 'Caso diseñado')}
      </span>
      <small>
        {step === 'decide' ? t(lang, 'Source: benchmark.json, 100 draws per protocol.', 'Fuente: benchmark.json, 100 repeticiones por protocolo.') : t(lang, `Source: the baked artifact of ${data.caseId}.`, `Fuente: el artefacto horneado de ${data.caseId}.`)}
      </small>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* The route                                                                                      */
/* ------------------------------------------------------------------------------------------- */

export default function Story() {
  const lang = useShellLang();
  const { step: rawStep = 'measure' } = useParams();
  const [query] = useSearchParams();
  const navigate = useNavigate();
  const [stageBand, setStageBand] = useState(0);
  const storedSelection = useLinkedView((state) => state.selectedId);
  const storedCursor = useLinkedView((state) => state.cursor);
  const select = useLinkedView((state) => state.select);
  const scrub = useLinkedView((state) => state.scrub);
  const caseId = query.get('case') ?? DEFAULT_CASE;
  const loaded = useStoryArtifacts(caseId);
  const data = useMemo(() => (loaded.artifact && loaded.benchmark ? buildStory(loaded.artifact, loaded.benchmark) : null), [loaded.artifact, loaded.benchmark]);
  const exit = exitTarget(query.get('from'), caseId);
  const active: StepId = isStep(rawStep) ? rawStep : 'measure';

  if (!data) {
    const waiting = !loaded.unavailable && !loaded.error && !loaded.artifact;
    const noStory = loaded.artifact !== null && loaded.benchmark !== null;
    return (
      <section className="fr-story-state" data-state={waiting ? 'loading' : 'unavailable'}>
        <h1>{t(lang, 'Guided story', 'Recorrido guiado')}</h1>
        <p>
          {waiting
            ? t(lang, 'Loading the artifacts of the case.', 'Cargando los artefactos del caso.')
            : loaded.unavailable
              ? loaded.unavailable[lang]
              : noStory
                ? t(
                    lang,
                    'This case has no measured blast that the Kuznetsov equation predicts, so there is no story to tell on it. The story reads a real campaign.',
                    'Este caso no tiene un tiro medido que la ecuación de Kuznetsov prediga, así que no hay recorrido que contar. El recorrido lee una campaña real.',
                  )
                : (loaded.error ?? '')}
        </p>
        {noStory ? <Link to={`/story/${active}?case=${DEFAULT_CASE}`}>{t(lang, 'Open the story of the default campaign', 'Abrir el recorrido de la campaña por defecto')}</Link> : null}
        <Link to={exit}>{t(lang, 'Return to the App', 'Volver a la App')}</Link>
      </section>
    );
  }

  const params = new URLSearchParams({ case: caseId });
  const from = query.get('from');
  if (from && exit === from) params.set('from', from);
  const selected = resolveSelection(active, data, storedSelection);
  const cursor = resolveCursor(active, data, storedCursor);
  const stageFor = (id: StepId) => {
    const choice = resolveSelection(id, data, storedSelection);
    const at = resolveCursor(id, data, storedCursor);
    const items = callouts(id, data, choice, at, lang);
    return (
      <StoryStage items={items} anchorsFor={(size: Size) => layoutOf(id, data, choice, at, size).anchors} onBand={setStageBand}>
        {(size) => <StoryScene step={id} data={data} selected={choice} cursor={at} size={size} lang={lang} onSelect={(next) => select(next, 'scene')} />}
      </StoryStage>
    );
  };
  const steps: StoryStep[] = STORY_STEPS.map((id, i) => ({
    id,
    number: i + 1,
    verb: VERB[id],
    headline: { en: headline(id, data, resolveSelection(id, data, storedSelection), 'en'), es: headline(id, data, resolveSelection(id, data, storedSelection), 'es') },
    summary: { en: summary(id, 'en'), es: summary(id, 'es') },
    href: `/story/${id}?${params.toString()}`,
    accent: ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5,
    stage: id === active ? stageFor(id) : null,
    panel: id === active ? <StoryPanel step={id} data={data} selected={selected} cursor={cursor} lang={lang} onSelect={(next) => select(next, 'panel')} onScrub={scrub} /> : null,
  }));
  return (
    <StoryFrame
      className="fr-story"
      steps={steps}
      activeId={active}
      mobileStageMinHeight={storyStageFloor(stageBand)}
      onStepChange={(next) => navigate(`/story/${next}?${params.toString()}`)}
      onExit={() => navigate(exit)}
    />
  );
}
