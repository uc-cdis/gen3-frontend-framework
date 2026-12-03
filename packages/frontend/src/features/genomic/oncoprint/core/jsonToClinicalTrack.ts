import type { ClinicalTrackConfig, ClinicalTrackSpec, Row } from '../types';
import { buildClinicalTrack } from SKIP=eslint'../utils';

/** Clinical JSON keyed by sample id: { "TCGA-25-2392-01": { AGE: 66, ... } } */
export type ClinicalJson = Record<string, Record<string, unknown>>;

/** Flattens the id-keyed map into rows, using the key as the row id. */
export const clinicalJsonToRows = (data: ClinicalJson): Row[] =>
  Object.entries(data).map(([id, record]) => ({ ...record, id }));

/*
  * Given a clinical track config and data, return a clinical track spec
  * The data in the form:
  *
  "TCGA-25-2392-01": {
      "AGE": 66,
      "CANCER_TYPE": "Lung",
      "MUTATION_COUNT": 94,
      "MUTATION_SPECTRUM": {
        "C>A": 0,
        "C>G": 81,
        "C>T": 25,
        "T>A": 40,
        "T>C": 82,
        "T>G": 80
      }
    },
  *
  * And the config
  {
    key: 'AGE',
    field: 'AGE'
    datatype: 'number'
  }

  * returns the ClinicalTrackSpec
 */

export function jsonToClinicalTrack(
  trackConfig: ClinicalTrackConfig,
  data: ClinicalJson,
): ClinicalTrackSpec {
  return buildClinicalTrack(trackConfig, clinicalJsonToRows(data));
}
