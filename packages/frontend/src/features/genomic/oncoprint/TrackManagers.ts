import type { OncoprintJS, TrackId } from 'oncoprintjs';
import { TrackSpec } from './types';
import { makeSortCmp, makeTooltip } from './utils';

/** Track manager for clinical tracks */
// TODO add Genomic Tracks
export class ClinicalTrackManager {
  private keyToId: Record<string, TrackId> = {};
  private prev: Record<string, TrackSpec> = {};

  constructor(
    private oncoprint: OncoprintJS,
    private opts: {
      showLegends?: boolean;
      onRemove?: (key: string) => void;
    } = {},
  ) {}

  update(next: TrackSpec[]) {
    const nextByKey = Object.fromEntries(next.map((t) => [t.cfg.key, t]));

    // remove
    for (const key of Object.keys(this.prev)) {
      if (!nextByKey[key]) {
        this.oncoprint.removeTrack(this.keyToId[key]);
        delete this.keyToId[key];
      }
    }

    for (const spec of next) {
      const prev = this.prev[spec.cfg.key];
      if (!prev) this.add(spec);
      else this.change(spec, prev);
    }
    this.prev = nextByKey;
  }

  private ruleSet(spec: TrackSpec) {
    return {
      ...spec.ruleSetParams,
      legend_label: spec.cfg.label,
      exclude_from_legend: !this.opts.showLegends,
      na_legend_label: spec.cfg.naLabel,
    };
  }

  private add({ cfg, data, ruleSetParams }: TrackSpec) {
    const spec = { cfg, data, ruleSetParams };
    const [id] = this.oncoprint.addTracks([
      {
        rule_set_params: this.ruleSet(spec),
        data,
        data_id_key: 'uid',
        label: cfg.label,
        description:
          cfg.description === cfg.label ? undefined : cfg.description,
        removable: !!this.opts.onRemove,
        removeCallback: () => delete this.keyToId[cfg.key],
        onClickRemoveInTrackMenu: () => this.opts.onRemove?.(cfg.key),
        sort_direction_changeable: true,
        sortCmpFn: makeSortCmp(cfg),
        tooltipFn: makeTooltip(cfg),
        track_can_show_gaps: cfg.datatype === 'string',
        show_gaps_on_init: cfg.gapOn,
      } as any,
    ]);
    this.keyToId[cfg.key] = id;
  }

  private change(next: TrackSpec, prev: TrackSpec) {
    const id = this.keyToId[next.cfg.key];
    if (next.data !== prev.data)
      this.oncoprint.setTrackData(id, next.data, 'uid');
    if (next.cfg !== prev.cfg) {
      this.oncoprint.setTrackTooltipFn(id, makeTooltip(next.cfg));
      this.oncoprint.setRuleSet(id, this.ruleSet(next));
    }
  }
}
