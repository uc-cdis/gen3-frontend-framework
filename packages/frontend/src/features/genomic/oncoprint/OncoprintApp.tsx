import type { ReactElement } from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import Oncoprint, { type OncoprintHandle } from './OncoprintWrapper';
import clinicalJson from './data/clinical.json';
import type { ClinicalTrackConfig } from './types';
import { jsonToClinicalTrack } from './core/jsonToClinicalTrack';
import { convertToOncoprintJsTracks } from './utils';

export default function OncoprintApp({
  clinicalTracks,
}: {
  clinicalTracks: ClinicalTrackConfig[];
}): ReactElement {
  const ref = useRef<OncoprintHandle>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());

  // Stable identity: the wrapper captures this when a track is first added.
  const onRemove = useCallback(
    (key: string) => setRemoved((prev) => new Set(prev).add(key)),
    [],
  );

  // Build specs once so each track's data keeps a stable reference;
  // removing a track must not trigger setTrackData on the others.
  const specs = useMemo(
    () =>
      clinicalTracks.map((cfg) =>
        jsonToClinicalTrack(cfg, clinicalJson.results),
      ),
    [clinicalTracks],
  );

  const tracks = useMemo(
    () =>
      specs
        .filter((spec) => !removed.has(spec.cfg.key))
        .map((spec) =>
          convertToOncoprintJsTracks(spec, { showLegends: true, onRemove }),
        ),
    [specs, removed, onRemove],
  );

  const downloadSvg = () => {
    const svg = ref.current?.toSVG(true);
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
      type: 'image/svg+xml',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'oncoprint.svg';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  console.log('tracks', tracks);

  return (
    <div className="m-2 w-full min-w-0 border-1 border-base-lighter p-2">
      <button onClick={downloadSvg}>Download SVG</button>
      <p>Selected: {selected ?? 'none'}</p>
      <Oncoprint
        ref={ref}
        tracks={tracks}
        horzZoomToFit
        highlightedIds={selected ? [selected] : undefined}
        onCellClick={(uid) => setSelected(uid)}
      />
    </div>
  );
}
