/**
 * A closed select that shows the whole name it holds (docs/design/features/legible-drawings/, LD-006): the shell's native
 * select, transparent, over a display that wraps. A plain closed select is one line and cuts a long method name.
 */

import type { ReactNode } from 'react';

export function WholeSelect({
  value,
  shown,
  onChange,
  control,
  children,
}: {
  value: string;
  /** The text of the selected option. */
  shown: string;
  onChange: (value: string) => void;
  control?: string;
  children: ReactNode;
}) {
  return (
    <span className="fr-whole">
      <span className="cs-select-wrap">
        <span className="cs-select-display" aria-hidden="true">
          <span className="cs-select-text">{shown}</span>
        </span>
        <select data-control={control} className="cs-select-native" value={value} onChange={(e) => onChange(e.target.value)}>
          {children}
        </select>
      </span>
    </span>
  );
}
