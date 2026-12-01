import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  type CellClickCallback,
  type CellMouseOverCallback,
  type ColumnId,
  type InitParams,
  OncoprintJS,
  type RuleSetParams,
  type SortConfig,
  type TrackId,
  type UserTrackSpec,
} from 'oncoprintjs';

/**
 * A declarative track. `key` is the identity for the track (like a
 * React key); oncoprint's numeric TrackId is managed internally.
 *
 * Updates that are applied in place:
 *   - a new `data` array reference          -> setTrackData
 *   - a new `rule_set_params` reference     -> setRuleSet
 * Any other prop change is ignored for an existing track; change `key` to
 * force the track to be removed and re-added.
 */
export type OncoprintTrack<D> = Omit<
  UserTrackSpec<D>,
  'data' | 'data_id_key'
> & {
  key: string;
  data: D[];
  /** Property on each datum that holds the column id (e.g. "sample"). */
  data_id_key: string & keyof D;
  rule_set_params: RuleSetParams;
};

export interface OncoprintProps<D> {
  tracks: OncoprintTrack<D>[];
  /** Fixed width in px. If omitted, the component tracks its container width. */
  width?: number;
  initParams?: InitParams;
  sortConfig?: SortConfig;
  keepSorted?: boolean;
  horzZoomToFit?: boolean;
  highlightedIds?: ColumnId[];
  hiddenIds?: ColumnId[];
  onCellClick?: (uid: ColumnId | null, trackKey?: string) => void;
  onCellMouseOver?: (uid: ColumnId | null, trackKey?: string) => void;
  onHorzZoom?: (zoom: number) => void;
  className?: string;
}

export interface OncoprintHandle {
  /** Escape hatch for anything the wrapper doesn't expose. */
  getInstance: () => OncoprintJS | null;
  getTrackId: (key: string) => TrackId | undefined;
  toSVG: (withBackground?: boolean) => SVGSVGElement | undefined;
  toDataUrl: () => Promise<string>;
}

type TrackState<D> = {
  id: TrackId;
  data: D[];
  ruleSetParams: RuleSetParams;
};

function OncoprintInner<D>(
  {
    tracks,
    width,
    initParams,
    sortConfig,
    keepSorted = true,
    horzZoomToFit = false,
    highlightedIds,
    hiddenIds,
    onCellClick,
    onCellMouseOver,
    onHorzZoom,
    className,
  }: OncoprintProps<D>,
  ref: React.ForwardedRef<OncoprintHandle>,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const oncoprintRef = useRef<OncoprintJS | null>(null);
  const trackStateRef = useRef(new Map<string, TrackState<D>>());
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const zoomToFitRef = useRef(horzZoomToFit);
  zoomToFitRef.current = horzZoomToFit;

  const fitZoom = () => {
    const allIds = new Set<ColumnId>();
    for (const t of tracksRef.current)
      for (const d of t.data) allIds.add(String(d[t.data_id_key]));
    oncoprintRef.current?.setHorzZoomToFit([...allIds]);
  };

  // Keep latest callbacks in refs so changing them never recreates the chart.
  const callbacksRef = useRef({ onCellClick, onCellMouseOver, onHorzZoom });
  callbacksRef.current = { onCellClick, onCellMouseOver, onHorzZoom };

  const keyForTrackId = (id?: TrackId) => {
    if (id === undefined) return undefined;
    for (const [key, s] of trackStateRef.current) if (s.id === id) return key;
    return undefined;
  };

  // ---- create / destroy -------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialWidth = width ?? container.clientWidth;
    // The constructor is typed as a selector string, but it is passed
    // straight to jQuery, which also accepts a DOM element. Passing the
    // element avoids id collisions between multiple instances.
    const oncoprint = new OncoprintJS(
      container as unknown as string,
      initialWidth,
      initParams,
    );
    oncoprintRef.current = oncoprint;

    const handleClick: CellClickCallback = (uid, trackId) =>
      callbacksRef.current.onCellClick?.(uid, keyForTrackId(trackId));
    const handleMouseOver: CellMouseOverCallback = (uid, trackId) =>
      callbacksRef.current.onCellMouseOver?.(uid, keyForTrackId(trackId));
    oncoprint.onCellClick(handleClick);
    oncoprint.onCellMouseOver(handleMouseOver);
    oncoprint.onHorzZoom((z) => callbacksRef.current.onHorzZoom?.(z));

    const trackState = trackStateRef.current;
    return () => {
      oncoprint.destroy();
      // destroy() tears down views/listeners but leaves the DOM nodes it
      // appended, so clear them (matters under StrictMode double-mount).
      container.replaceChildren();
      oncoprintRef.current = null;
      trackState.clear();
    };
    // initParams only apply at construction time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- sync tracks ------------------------------------------------------
  useEffect(() => {
    const oncoprint = oncoprintRef.current;
    if (!oncoprint) return;
    const state = trackStateRef.current;

    oncoprint.suppressRendering();
    try {
      oncoprint.keepSorted(keepSorted);

      // Remove tracks no longer present.
      const nextKeys = new Set(tracks.map((t) => t.key));
      const toRemove: TrackId[] = [];
      for (const [key, s] of state) {
        if (!nextKeys.has(key)) {
          toRemove.push(s.id);
          state.delete(key);
        }
      }
      if (toRemove.length) oncoprint.removeTracks(toRemove);

      // Add new tracks (in one batch) and update existing ones.
      const toAdd = tracks.filter((t) => !state.has(t.key));
      if (toAdd.length) {
        // addTracks mutates its params (assigns track_id/rule_set),
        // so hand it copies rather than the caller's objects.
        const specs: UserTrackSpec<D>[] = toAdd.map(
          ({ key: _key, ...spec }) => ({ ...spec }),
        );
        const ids = oncoprint.addTracks(specs);
        toAdd.forEach((t, i) => {
          oncoprint.setTrackData(ids[i], t.data, t.data_id_key);
          state.set(t.key, {
            id: ids[i],
            data: t.data,
            ruleSetParams: t.rule_set_params,
          });
        });
      }

      for (const t of tracks) {
        const s = state.get(t.key)!;
        if (s.ruleSetParams !== t.rule_set_params) {
          oncoprint.setRuleSet(s.id, t.rule_set_params);
          s.ruleSetParams = t.rule_set_params;
        }
        if (s.data !== t.data) {
          oncoprint.setTrackData(s.id, t.data, t.data_id_key);
          s.data = t.data;
        }
      }

      if (sortConfig) oncoprint.setSortConfig(sortConfig);

      if (horzZoomToFit) fitZoom();
    } finally {
      oncoprint.releaseRendering();
    }
  }, [tracks, sortConfig, keepSorted, horzZoomToFit]);

  // ---- highlighting / hiding -------------------------------------------
  useEffect(() => {
    oncoprintRef.current?.setHighlightedIds(highlightedIds ?? []);
  }, [highlightedIds]);

  useEffect(() => {
    oncoprintRef.current?.hideIds(hiddenIds ?? [], true);
  }, [hiddenIds]);

  // ---- width ------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (width !== undefined) {
      oncoprintRef.current?.setWidth(width);
      if (zoomToFitRef.current) fitZoom();
      return;
    }
    const ro = new ResizeObserver((entries) => {
      const w = Math.floor(entries[0].contentRect.width);
      if (w > 0) {
        oncoprintRef.current?.setWidth(w);
        // The container may have been 0px wide when the zoom was first
        // fitted, so refit whenever the width changes.
        if (zoomToFitRef.current) fitZoom();
      }
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [width]);

  // ---- imperative API ---------------------------------------------------
  useImperativeHandle(
    ref,
    () => ({
      getInstance: () => oncoprintRef.current,
      getTrackId: (key) => trackStateRef.current.get(key)?.id,
      toSVG: (withBackground) => oncoprintRef.current?.toSVG(withBackground),
      toDataUrl: () =>
        new Promise((resolve, reject) => {
          const o = oncoprintRef.current;
          if (!o) return reject(new Error('Oncoprint not mounted'));
          o.toDataUrl(resolve);
        }),
    }),
    [],
  );

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: width ?? '100%' }}
    />
  );
}

/** Generic forwardRef: preserves the datum type parameter D. */
export const Oncoprint = forwardRef(OncoprintInner) as unknown as <D>(
  props: OncoprintProps<D> & { ref?: React.Ref<OncoprintHandle> },
) => React.ReactElement | null;

export default Oncoprint;
