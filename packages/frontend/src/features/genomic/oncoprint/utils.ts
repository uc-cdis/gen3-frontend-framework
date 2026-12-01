/**
 * Extracts data type from headers
 *
 * cBioPortal headers are in the form sample	AGE(number)	CANCER_TYPE	MUTATION_COUNT(lognumber)	MUTATION_SPECTRUM(C>A/C>G/C>T/T>A/T>C/T>G)
 * @param header
 */
import { RuleSetParams, RuleSetType } from 'oncoprintjs';
import type { ClinicalTrackConfig, Datum, RGBA, Row, TrackSpec } from './types';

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

const NA_VALUES = new Set([undefined, null, '', 'NA', 'N/A']);

export function buildTrack(cfg: ClinicalTrackConfig, rows: Row[]): TrackSpec {
  const data: Datum[] = rows.map((r) => {
    const v = r[cfg.field];
    const na = NA_VALUES.has(v as any);
    return { uid: r.id, attr_val: na ? undefined : v, na };
  });
  return { cfg, data, ruleSetParams: getRuleSetParams(cfg, data) };
}

const PALETTE = [
  '#3366cc',
  '#dc3912',
  '#ff9900',
  '#109618',
  '#990099',
  '#0099c6',
];

function assignColors(data: Datum[], configured: Record<string, string> = {}) {
  const cats = Array.from(
    new Set(data.filter((d) => !d.na).map((d) => String(d.attr_val))),
  ).sort();
  const out: Record<string, RGBA> = {};
  let i = 0;
  for (const c of cats) {
    out[c] = hexToRGBA(configured[c] ?? PALETTE[i++ % PALETTE.length]);
  }
  return out;
}

export function getRuleSetParams(
  cfg: ClinicalTrackConfig,
  data: Datum[],
): RuleSetParams {
  switch (cfg.datatype) {
    case 'number': {
      const vals = data.filter((d) => !d.na).map((d) => d.attr_val as number);
      return {
        type: RuleSetType.BAR,
        value_key: 'attr_val',
        value_range: cfg.range ?? [Math.min(...vals), Math.max(...vals)],
        log_scale: cfg.logScale,
      } as RuleSetParams;
    }
    case 'counts':
      return {
        type: RuleSetType.STACKED_BAR,
        value_key: 'attr_val',
        categories: cfg.categories.map((c) => c.label),
        fills: cfg.categories.map((c) => hexToRGBA(c.color)),
      } as RuleSetParams;
    default:
      return {
        type: RuleSetType.CATEGORICAL,
        category_key: 'attr_val',
        category_to_color: assignColors(data, cfg.colors),
      } as RuleSetParams;
  }
}

// ---------- Tooltip / sort ----------
export function makeTooltip(
  cfg: ClinicalTrackConfig,
): HTMLElement | string | any {
  return (d: Datum) => {
    const el = document.createElement('div');
    el.textContent = `${cfg.label}: ${d.na ? 'N/A' : JSON.stringify(d.attr_val)}`;
    return el; // check the tooltipFn return type oncoprintjs expects (string | JQuery | HTMLElement)
  };
}

export function makeSortCmp(cfg: ClinicalTrackConfig) {
  // oncoprintjs expects { preferred, ... } style comparators; see getClinicalTrackSortComparator
  return undefined;
}
