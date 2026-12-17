import { formatBucket, formatLabel } from '../FacetCard/utils';
import makeIntersectionFilters from '../makeIntersectionFilters';

describe('formatBucket', () => {
  it('formats continuous ranges as years', () => {
    expect(formatBucket([40, 50])).toBe('40 to <50 years');
    expect(formatBucket([80, 90])).toBe('80+ years');
  });

  it('renames _missing and passes other strings through', () => {
    expect(formatBucket('_missing')).toBe('missing');
    expect(formatBucket('white')).toBe('white');
  });
});

describe('formatLabel', () => {
  it('uppercases first letter for vital status, display-names others', () => {
    expect(formatLabel('alive', true)).toBe('Alive');
    expect(formatLabel('not_reported')).toBe('Not Reported');
  });
});

describe('makeIntersectionFilters', () => {
  it('wraps each cohort filter in an and, empty when undefined', () => {
    const f = { in: { race: ['white'] } } as never;
    expect(makeIntersectionFilters(f, undefined)).toEqual({
      cohort1: { and: [f] },
      cohort2: { and: [] },
    });
  });
});
