/**
 * What the three readings of the next-blast view share: the names of its two answers, why there is no answer, and which typed
 * blasts are left out. One reading answers with a mean size (`./nextBlast.tsx`), one with a percent (`./nextShare.tsx`) and one with
 * the whole size curve (`./nextCurve.tsx`), which says in its own words what it lacks.
 */

import { PLAUSIBLE_X50_M, type MineInputs, type NextBlast } from '../engine/mineHypotheses';
import type { NextShare } from '../engine/sharePassing';
import type { Lang } from '../lib/contract.types';
import { num } from '../lib/format';
import { type Bi, lacksText, listed } from '../lib/mineText';
import type { Selection } from './model';

export const withBlasts = (n: number): Bi =>
  n === 1 ? { en: 'with your measured blast', es: 'con su voladura medida' } : { en: `with your ${n} measured blasts`, es: `con sus ${n} voladuras medidas` };
export const NOTHING: Bi = { en: 'nothing measured', es: 'sin nada medido' };

export interface CardProps<Answer> {
  sel: Selection;
  inputs: MineInputs;
  own: Answer | null;
  none: Answer | null;
  lang: Lang;
}

/** The method's mean size left the range of a blast, so it gives no answer. */
export function outOfRange(valueM: number, lang: Lang): string {
  const [low, high] = [num(PLAUSIBLE_X50_M[0], 3, lang), num(PLAUSIBLE_X50_M[1], 0, lang)];
  return lang === 'es'
    ? `El método devuelve ${num(valueM, 3, lang)} m, fuera del rango que puede tener un tamaño medio (${low} a ${high} m), así que no da respuesta.`
    : `The method returns ${num(valueM, 3, lang)} m, outside the range a mean size can have (${low} to ${high} m), so it gives no answer.`;
}

/** Why there is no answer: the plan lacks an input, the percents have no size, or the size leaves the range of a blast. */
export function noAnswer(inputs: MineInputs, own: NextBlast | NextShare | null, lang: Lang, share = false): string {
  const es = lang === 'es';
  if (inputs.planLacks.length)
    return es
      ? `Al plan aún le falta: ${lacksText(inputs.planLacks, lang)}. Complételo en el panel, en Plan.`
      : `The plan still lacks: ${lacksText(inputs.planLacks, lang)}. Fill it in the rail, under Plan.`;
  if (share && inputs.sieveM === null)
    return es
      ? 'Falta el tamaño al que se refieren los porcentajes: la abertura de la chancadora o lo que carga la pala. Escríbalo en el panel, en Medidas.'
      : 'The size the percents are of is missing: the crusher’s opening, or what the loader takes. Type it in the rail, under Blasts.';
  return own && !own.ok ? outOfRange(own.value_m, lang) : '';
}

/** The blasts that are not used, those that lack the same things in one sentence. */
export function leftOut(inputs: MineInputs, lang: Lang): { rows: number[]; text: string }[] {
  const byLack = new Map<string, MineInputs['incomplete']>();
  for (const r of inputs.incomplete) byLack.set(r.lacks.join(), [...(byLack.get(r.lacks.join()) ?? []), r]);
  return [...byLack.values()].map((group) => {
    const rows = group.map((r) => r.row);
    const lacks = lacksText(group[0].lacks, lang);
    const which = listed(rows.map(String), lang);
    if (rows.length === 1) return { rows, text: lang === 'es' ? `La voladura ${which} no se usa: le falta ${lacks}.` : `Blast ${which} is not used: it lacks ${lacks}.` };
    return { rows, text: lang === 'es' ? `Las voladuras ${which} no se usan: les falta ${lacks}.` : `Blasts ${which} are not used: they lack ${lacks}.` };
  });
}

export function LeftOut({ inputs, lang }: { inputs: MineInputs; lang: Lang }) {
  return (
    <>
      {leftOut(inputs, lang).map((g) => (
        <p key={g.rows.join()} className="fr-note fr-note-warn" data-mine-incomplete={g.rows.join(' ')}>
          {g.text}
        </p>
      ))}
    </>
  );
}
