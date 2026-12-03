import type { CustomTrackOption, RuleSetParams } from 'oncoprintjs';
import { type UserTrackSpec } from 'oncoprintjs';

export interface OncoprintAppConfiguration {
  clinicalTracks?: ClinicalTrackConfig[];
}

export type RGBA = [number, number, number, number];

/**
 *  Configure a clinical track. `key` is the identity for the track (like a
 *  React key); oncoprint's numeric TrackId is managed internally.
 */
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

export type ClinicalDatatype = ClinicalTrackConfig['datatype'];

/** Maps each clinical datatype to the type of its attr_val. */
export type ClinicalValueMap = {
  string: string;
  number: number;
  counts: Record<string, number>;
};

export type ClinicalValue = ClinicalValueMap[ClinicalDatatype];

export type ClinicalDatum<V = ClinicalValue> = {
  uid: string;
  field?: string;
  value?: V;
  valueCount?: Record<string, number>;
  na: boolean;
};

/** Raw input row; values are validated against cfg.datatype in buildClinicalTrack. */
export type Row = { id: string; [field: string]: unknown };

/** Config narrowed to a single datatype. */
export type ClinicalTrackConfigOf<K extends ClinicalDatatype> = Extract<
  ClinicalTrackConfig,
  { datatype: K }
>;

/**
 * Configured track with data and oncoprintjs rule set params.
 * Distributive over K: the default is a union of the per-datatype specs,
 * so narrowing on `spec.cfg.datatype` is correlated with `spec.data`.
 */
export type ClinicalTrackSpec<K extends ClinicalDatatype = ClinicalDatatype> =
  K extends K
    ? {
        cfg: ClinicalTrackConfigOf<K>;
        data: ClinicalDatum<ClinicalValueMap[K]>[];
        ruleSetParams: RuleSetParams;
      }
    : never;

// Genetic types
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

/**
 * A declarative track. `key` is the identity for the track (like a
 * React key); oncoprint's numeric TrackId is managed internally.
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
