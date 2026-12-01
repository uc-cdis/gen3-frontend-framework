import { CustomTrackOption, RuleSetParams } from 'oncoprintjs';

export interface OncoprintAppConfiguration {
  clinicalTracks?: ClinicalTrackConfig[];
}

export type RGBA = [number, number, number, number];

export type Datum = { uid: string; attr_val?: unknown; na: boolean };

export type Row = { id: string; [field: string]: unknown };

export type ClinicalTrackConfig = {
  key: string; // unique, used for diffing
  field: string; // property on each row, e.g. "vital_status"
  label: string; // label for the track
  description?: string; // track description
  naLabel?: string; // legend label for missing values
  gapOn?: boolean;
  sortOrder?: 'asc' | 'desc';
} & (
  | { datatype: 'string'; colors?: Record<string, string> } // hex; unlisted values get auto colors
  | { datatype: 'number'; range?: [number, number]; logScale?: boolean } // omit range to compute from data
  | { datatype: 'counts'; categories: { label: string; color: string }[] } // field is {cat: n}
);

export type TrackSpec = {
  cfg: ClinicalTrackConfig;
  data: Datum[];
  ruleSetParams: RuleSetParams;
};

export type GeneticTrackDatum = {
  trackLabel: string;
  sample?: string;
  patient: string;
  study_id: string;
  uid: string;
  na?: boolean;
  disp_mut?: string;
  disp_cna?: string;
  disp_mrna?: string;
  disp_prot?: string;
  disp_structuralVariant?: string;
  disp_germ?: boolean;
};

export type GeneticTrackSpec = {
  key: string; // for efficient diffing, just like in React. must be unique
  label: string;
  sublabel?: string;
  oql?: string; // OQL corresponding to the track
  info: string;
  infoTooltip?: string;
  data: GeneticTrackDatum[];
  expansionCallback?: () => void;
  removeCallback?: () => void;
  expansionTrackList?: GeneticTrackSpec[];
  labelColor?: string;
  customOptions?: CustomTrackOption[];
};
