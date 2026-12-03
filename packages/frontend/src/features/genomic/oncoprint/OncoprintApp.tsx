import type { ReactElement } from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import Oncoprint, { type OncoprintHandle } from './OncoprintWrapper';
import clinicalJson from './data/clinical.json';
import type { ClinicalTrackConfig } from './types';
import { jsonToClinicalTrack } from './core/jsonToClinicalTrack';
import { convertToOncoprintJsTracks } from './utils';

const ClinicalTrackDefinitions: ClinicalTrackConfig[] = [
  {
    key: 'cancer_type',
    field: 'CANCER_TYPE',
    label: 'Cancer type',
    datatype: 'string',
    naLabel: 'N/A',
    colors: { Lung: '#1b9e77', Breast: '#d95f02', Prostate: '#7570b3' },
  },
  {
    key: 'age',
    field: 'AGE',
    label: 'Age',
    datatype: 'number',
    naLabel: 'N/A',
  },
  {
    key: 'mutation_count',
    field: 'MUTATION_COUNT',
    label: 'Mutation count',
    datatype: 'number',
    logScale: true,
    naLabel: 'N/A',
  },
  {
    key: 'mutation_spectrum',
    field: 'MUTATION_SPECTRUM',
    label: 'Mutation spectrum',
    datatype: 'counts',
    naLabel: 'N/A',
    categories: [
      { label: 'C>A', color: '#39b54a' },
      { label: 'C>G', color: '#f7941d' },
      { label: 'C>T', color: '#ed1c24' },
      { label: 'T>A', color: '#2646a0' },
      { label: 'T>C', color: '#9e1f63' },
      { label: 'T>G', color: '#8cc63f' },
    ],
  },
];

export default function OncoprintApp(): ReactElement {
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
      ClinicalTrackDefinitions.map((cfg) =>
        jsonToClinicalTrack(cfg, clinicalJson.results),
      ),
    [],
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
