/**
 * A story stage: the callouts in the shell's header placement over a drawing that fills what is left under them
 * (shell 0.24.0). The drawing is given the pixel size of its box, measured, so the point a callout is anchored at is the
 * point the object is drawn at; the band the cards take is measured by the shell and reserved above the drawing, never a
 * nominal height.
 */

import { SceneCallouts, type SceneCalloutDef } from '@fasl-work/caos-app-shell';
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { StoryCallout } from './model';
import type { Size } from './scenes';

/** A callout anchor in pixels of the drawing, as a fraction of the whole stage (the band is above the drawing). */
export function anchorInStage(point: { x: number; y: number }, drawing: { left: number; top: number }, stage: Size): { x: number; y: number } {
  if (!(stage.width > 0) || !(stage.height > 0)) return { x: 0.5, y: 0.5 };
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  return { x: clamp((drawing.left + point.x) / stage.width), y: clamp((drawing.top + point.y) / stage.height) };
}

interface Props {
  items: StoryCallout[];
  /** The point each callout's subject is drawn at, for the measured size of the drawing; null until it is measured. */
  anchorsFor: (size: Size) => Record<string, { x: number; y: number }>;
  children: (size: Size) => ReactNode;
  onBand?: (band: number) => void;
}

export function StoryStage({ items, anchorsFor, children, onBand }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [band, setBand] = useState(0);
  const [size, setSize] = useState<Size | null>(null);
  const [stage, setStage] = useState<Size>({ width: 0, height: 0 });
  const [origin, setOrigin] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    const hostEl = host.current;
    const canvasEl = canvas.current;
    if (!hostEl || !canvasEl) return undefined;
    const measure = () => {
      const h = hostEl.getBoundingClientRect();
      const c = canvasEl.getBoundingClientRect();
      setStage({ width: h.width, height: h.height });
      setOrigin({ left: c.left - h.left, top: c.top - h.top });
      setSize({ width: Math.floor(canvasEl.clientWidth), height: Math.floor(canvasEl.clientHeight) });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(hostEl);
    observer.observe(canvasEl);
    return () => observer.disconnect();
  }, []);

  const placed = useMemo<SceneCalloutDef[]>(() => {
    if (!size || size.width <= 0 || size.height <= 0) return [];
    const points = anchorsFor(size);
    return items.flatMap(({ subject, ...item }) => {
      const point = points[subject];
      return point ? [{ ...item, anchor: anchorInStage(point, origin, stage) }] : [];
    });
  }, [items, anchorsFor, size, origin, stage]);

  return (
    <div ref={host} className="fr-story-stage">
      <SceneCallouts
        items={placed}
        placement="header"
        className="fr-story-callouts"
        onLayout={({ bandHeight }) => {
          setBand(bandHeight);
          onBand?.(bandHeight);
        }}
      />
      <div className="fr-story-drawing" style={band > 0 ? { paddingTop: band } : undefined}>
        <div ref={canvas} className="fr-story-canvas">
          {size && size.width > 0 && size.height > 0 ? children(size) : null}
        </div>
      </div>
    </div>
  );
}
