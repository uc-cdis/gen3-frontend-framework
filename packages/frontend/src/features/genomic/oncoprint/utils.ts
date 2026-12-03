/**
 * Extracts data type from headers
 *
 * cBioPortal headers are in the form sample	AGE(number)	CANCER_TYPE	MUTATION_COUNT(lognumber)	MUTATION_SPECTRUM(C>A/C>G/C>T/T>A/T>C/T>G)
 * @param header
 */
import type { RuleSetParams } from 'oncoprintjs';
import { RuleSetType, type TrackSortSpecification } from 'oncoprintjs';
import type {
  ClinicalDatum,
  ClinicalTrackConfig,
  ClinicalTrackConfigOf,
  ClinicalTrackSpec,
  ClinicalValueMap,
  OncoprintTrack,
  RGBA,
  Row,
} from './types';

export function hexToRGBA(hex: string): RGBA {
  let h = hex.replace('#', '');
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
}

const NA_VALUES = new Set<unknown>([undefined, null, '', 'NA', 'N/A']);

const asString = (v: unknown): string | undefined => String(v);

const asNumber = (v: unknown): number | undefined => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

const asCounts = (v: unknown): Record<string, number> | undefined => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined;
  const entries = Object.entries(v);
  return entries.every(([, n]) => typeof n === 'number' && Number.isFinite(n))
    ? (v as Record<string, number>)
    : undefined;
};

/** Values that are missing or fail validation for the datatype become NA. */
function toData<V>(
  rows: Row[],
  field: string,
  parse: (v: unknown) => V | undefined,
): ClinicalDatum<V>[] {
  return rows.map((r) => {
    const raw = r[field];
    const attr_val = NA_VALUES.has(raw) ? undefined : parse(raw);
    return { uid: r.id, attr_val, na: attr_val === undefined };
  });
}

export function buildClinicalTrack(
  cfg: ClinicalTrackConfig,
  rows: Row[],
): ClinicalTrackSpec {
  switch (cfg.datatype) {
    case 'number': {
      const data = toData(rows, cfg.field, asNumber);
      return { cfg, data, ruleSetParams: numberRuleSet(cfg, data) };
    }
    case 'counts': {
      const data = toData(rows, cfg.field, asCounts);
      return { cfg, data, ruleSetParams: countsRuleSet(cfg) };
    }
    case 'string': {
      const data = toData(rows, cfg.field, asString);
      return { cfg, data, ruleSetParams: stringRuleSet(cfg, data) };
    }
  }
}

export function makeRuleSet(spec: ClinicalTrackSpec, showLegends?: boolean) {
  return {
    ...spec.ruleSetParams,
    legend_label: spec.cfg.label,
    exclude_from_legend: !showLegends,
    na_legend_label: spec.cfg.naLabel,
  };
}

export interface ConvertTrackOptions {
  /** Defaults to true when onRemove is provided. */
  removable?: boolean;
  showLegends?: boolean;
  onRemove?: (key: string) => void;
}

export function convertToOncoprintJsTracks(
  track: ClinicalTrackSpec,
  { removable = true, showLegends, onRemove }: ConvertTrackOptions = {},
): OncoprintTrack<ClinicalDatum> {
  const { cfg, data } = track;
  return {
    key: cfg.key,
    rule_set_params: makeRuleSet(track, showLegends),
    data,
    data_id_key: 'uid',
    label: cfg.label,
    description: cfg.description === cfg.label ? undefined : cfg.description,
    removable: removable && !!onRemove,
    onClickRemoveInTrackMenu: () => onRemove?.(cfg.key),
    sort_direction_changeable: true,
    sortCmpFn: makeSortCmp(cfg),
    tooltipFn: makeTooltip(cfg),
    track_can_show_gaps: cfg.datatype === 'string',
    show_gaps_on_init: cfg.gapOn,
  };
}

const PALETTE = [
  '#3366cc',
  '#dc3912',
  '#ff9900',
  '#109618',
  '#990099',
  '#0099c6',
];

function assignColors(
  data: ClinicalDatum<string>[],
  configured: Record<string, string> = {},
) {
  const cats = Array.from(
    new Set(data.filter((d) => !d.na).map((d) => d.value as string)),
  ).sort();
  const out: Record<string, RGBA> = {};
  let i = 0;
  for (const c of cats) {
    out[c] = hexToRGBA(configured[c] ?? PALETTE[i++ % PALETTE.length]);
  }
  return out;
}

function numberRuleSet(
  cfg: ClinicalTrackConfigOf<'number'>,
  data: ClinicalDatum<ClinicalValueMap['number']>[],
): RuleSetParams {
  const vals = data.flatMap((d) => (d.value === undefined ? [] : [d.value]));
  const computed: [number, number] = vals.length
    ? [Math.min(...vals), Math.max(...vals)]
    : [0, 1];
  return {
    type: RuleSetType.BAR,
    value_key: 'attr_val',
    value_range: cfg.range ?? computed,
    log_scale: cfg.logScale,
  } as RuleSetParams;
}

function countsRuleSet(cfg: ClinicalTrackConfigOf<'counts'>): RuleSetParams {
  return {
    type: RuleSetType.STACKED_BAR,
    value_key: 'attr_val',
    categories: cfg.categories.map((c) => c.label),
    fills: cfg.categories.map((c) => hexToRGBA(c.color)),
  } as RuleSetParams;
}

function stringRuleSet(
  cfg: ClinicalTrackConfigOf<'string'>,
  data: ClinicalDatum<ClinicalValueMap['string']>[],
): RuleSetParams {
  return {
    type: RuleSetType.CATEGORICAL,
    category_key: 'attr_val',
    category_to_color: assignColors(data, cfg.colors),
  } as RuleSetParams;
}

// ---------- Tooltip / sort ----------
export function makeTooltip(
  cfg: ClinicalTrackConfig,
): HTMLElement | string | any {
  return (d: ClinicalDatum) => {
    const el = document.createElement('div');
    el.textContent = `${cfg.label}: ${d.na ? 'N/A' : JSON.stringify(d.value)}`;
    return el; // check the tooltipFn return type oncoprintjs expects (string | JQuery | HTMLElement)
  };
}

export function makeSortCmp(
  _cfg: ClinicalTrackConfig,
): TrackSortSpecification<ClinicalDatum> {
  // TODO: honour cfg.sortOrder; see getClinicalTrackSortComparator in cBioPortal
  return { mandatory: () => 0, preferred: () => 0 };
}
