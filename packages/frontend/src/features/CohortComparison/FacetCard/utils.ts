import { upperFirst } from 'lodash';
import { toDisplayName } from '../../../utils/strings';

/** Bucket keys are strings, or [from, to] ranges (in years) for continuous fields. */
export type FacetBucketKey = string | ReadonlyArray<number>;

export const formatBucket = (bucket: FacetBucketKey): string => {
  if (typeof bucket !== 'string') {
    const [from, to] = bucket;
    return from >= 80 ? '80+ years' : `${from} to <${to} years`;
  }
  return bucket === '_missing' ? 'missing' : bucket;
};

export const formatLabel = (value: string, capitalizeFirst = false): string =>
  capitalizeFirst ? upperFirst(value) : toDisplayName(value);
