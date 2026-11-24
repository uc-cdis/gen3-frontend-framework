import { useMemo, useRef, useState } from 'react';
import { type RGBAColor, RuleSetType } from 'oncoprintjs';
import Oncoprint, {
  type OncoprintHandle,
  type OncoprintTrack,
} from './OncoprintWrapper';

type SampleDatum = {
  sample: string;
  tumor_type?: string;
  tmb?: number;
  na?: boolean;
};

const samples = Array.from(
  { length: 60 },
  (_, i) => `S${String(i + 1).padStart(3, '0')}`,
);
const tumorTypes = ['LUAD', 'BRCA', 'COAD'];

const colors: Record<string, RGBAColor> = {
  LUAD: [27, 158, 119, 1],
  BRCA: [217, 95, 2, 1],
  COAD: [117, 112, 179, 1],
};

const byValue = (key: keyof SampleDatum) => ({
  mandatory: (a: SampleDatum, b: SampleDatum) => {
    if (a.na && b.na) return 0;
    if (a.na) return 2; // force NA to the end
    if (b.na) return -2;
    const va = a[key] ?? 0;
    const vb = b[key] ?? 0;
    return va < vb ? -1 : va > vb ? 1 : 0;
  },
  preferred: () => 0,
});

export default function OncoprintExample() {
  const ref = useRef<OncoprintHandle>(null);
  const [selected, setSelected] = useState<string | null>(null);

  // Memoize: a new array/object reference is what triggers an update.
  const tracks = useMemo<OncoprintTrack<SampleDatum>[]>(
    () => [
      {
        key: 'tumor_type',
        label: 'Tumor type',
        data_id_key: 'sample',
        data: samples.map((s, i) => ({
          sample: s,
          tumor_type: tumorTypes[i % 3],
        })),
        rule_set_params: {
          type: RuleSetType.CATEGORICAL,
          category_key: 'tumor_type',
          category_to_color: colors,
          legend_label: 'Tumor type',
        },
        sortCmpFn: byValue('tumor_type'),
        target_group: 0,
        cell_height: 20,
      },
      {
        key: 'tmb',
        label: 'TMB',
        data_id_key: 'sample',
        data: samples.map((s, i) =>
          i % 11 === 0
            ? { sample: s, na: true }
            : { sample: s, tmb: (i * 7) % 40 },
        ),
        rule_set_params: {
          type: RuleSetType.BAR,
          value_key: 'tmb',
          value_range: [0, 40],
          legend_label: 'TMB (mut/Mb)',
        },
        sortCmpFn: byValue('tmb'),
        target_group: 0,
        cell_height: 30,
      },
    ],
    [],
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
    <div>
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
