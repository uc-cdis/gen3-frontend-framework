import { ReactElement, useMemo, useRef, useState } from 'react';
import { type RGBAColor, RuleSetType } from 'oncoprintjs';
import Oncoprint, {
  type OncoprintHandle,
  type OncoprintTrack,
} from './OncoprintWrapper';
import clinicalJson from './data/clinical.json';

type MutationSpectrum = Record<string, number>;

type ClinicalRecord = {
  AGE: number | null;
  CANCER_TYPE: string | null;
  MUTATION_COUNT: number | null;
  MUTATION_SPECTRUM: MutationSpectrum | null;
};

type ClinicalDatum = {
  sample: string;
  age?: number;
  cancer_type?: string;
  mutation_count?: number;
  mutation_spectrum?: MutationSpectrum;
  na?: boolean;
};

const SPECTRUM_CATEGORIES = ['C>A', 'C>G', 'C>T', 'T>A', 'T>C', 'T>G'];
const SPECTRUM_FILLS: RGBAColor[] = [
  [57, 181, 74, 1],
  [247, 148, 29, 1],
  [237, 28, 36, 1],
  [38, 70, 160, 1],
  [158, 31, 99, 1],
  [140, 198, 63, 1],
];

const CANCER_TYPE_COLORS: Record<string, RGBAColor> = {
  Lung: [27, 158, 119, 1],
  Breast: [217, 95, 2, 1],
  Prostate: [117, 112, 179, 1],
};

const clinical = (clinicalJson as { results: Record<string, ClinicalRecord> })
  .results;

const samples = Object.keys(clinical);

/** Builds one track's data, flagging samples with no value as NA. */
const toData = (
  pick: (r: ClinicalRecord) => Partial<ClinicalDatum> | undefined,
): ClinicalDatum[] =>
  samples.map((sample) => {
    const picked = pick(clinical[sample]);
    return picked ? { sample, ...picked } : { sample, na: true };
  });

const maxOf = (values: (number | null)[]): number =>
  values.reduce<number>((max, v) => (v !== null && v > max ? v : max), 0);

const byValue = (key: 'age' | 'cancer_type' | 'mutation_count') => ({
  mandatory: (a: ClinicalDatum, b: ClinicalDatum) => {
    if (a.na && b.na) return 0;
    if (a.na) return 2; // force NA to the end
    if (b.na) return -2;
    const va = a[key] ?? 0;
    const vb = b[key] ?? 0;
    return va < vb ? -1 : va > vb ? 1 : 0;
  },
  preferred: () => 0,
});

export default function OncoprintApp(): ReactElement {
  const ref = useRef<OncoprintHandle>(null);
  const [selected, setSelected] = useState<string | null>(null);

  // Memoize: a new array/object reference is what triggers an update.
  const tracks = useMemo<OncoprintTrack<ClinicalDatum>[]>(() => {
    const records = Object.values(clinical);
    return [
      {
        key: 'cancer_type',
        label: 'Cancer type',
        data_id_key: 'sample',
        data: toData((r) =>
          r.CANCER_TYPE ? { cancer_type: r.CANCER_TYPE } : undefined,
        ),
        rule_set_params: {
          type: RuleSetType.CATEGORICAL,
          category_key: 'cancer_type',
          category_to_color: CANCER_TYPE_COLORS,
          legend_label: 'Cancer type',
        },
        sortCmpFn: byValue('cancer_type'),
        target_group: 0,
        cell_height: 20,
      },
      {
        key: 'age',
        label: 'Age',
        data_id_key: 'sample',
        data: toData((r) => (r.AGE !== null ? { age: r.AGE } : undefined)),
        rule_set_params: {
          type: RuleSetType.BAR,
          value_key: 'age',
          value_range: [0, maxOf(records.map((r) => r.AGE))],
          legend_label: 'Age',
        },
        sortCmpFn: byValue('age'),
        target_group: 0,
        cell_height: 30,
      },
      {
        key: 'mutation_count',
        label: 'Mutation count',
        data_id_key: 'sample',
        data: toData((r) =>
          r.MUTATION_COUNT !== null
            ? { mutation_count: r.MUTATION_COUNT }
            : undefined,
        ),
        rule_set_params: {
          type: RuleSetType.BAR,
          value_key: 'mutation_count',
          value_range: [0, maxOf(records.map((r) => r.MUTATION_COUNT))],
          log_scale: true,
          legend_label: 'Mutation count',
        },
        sortCmpFn: byValue('mutation_count'),
        target_group: 0,
        cell_height: 30,
      },
      {
        key: 'mutation_spectrum',
        label: 'Mutation spectrum',
        data_id_key: 'sample',
        data: toData((r) =>
          r.MUTATION_SPECTRUM
            ? { mutation_spectrum: r.MUTATION_SPECTRUM }
            : undefined,
        ),
        rule_set_params: {
          type: RuleSetType.STACKED_BAR,
          value_key: 'mutation_spectrum',
          categories: SPECTRUM_CATEGORIES,
          fills: SPECTRUM_FILLS,
          legend_label: 'Mutation spectrum',
        },
        sortCmpFn: { mandatory: () => 0, preferred: () => 0 },
        target_group: 0,
        cell_height: 30,
      },
    ];
  }, []);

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
