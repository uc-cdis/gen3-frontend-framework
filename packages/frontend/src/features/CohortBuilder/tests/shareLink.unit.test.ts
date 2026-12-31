import type { IndexedFilterSet } from '@gen3/core';
import { buildCohortShareUrl, parseCohortFiltersParam } from '../shareLink';

const filters = {
  imaging_series: {
    mode: 'and',
    root: {
      PatientSex: {
        operator: 'in',
        field: 'PatientSex',
        operands: ['Male & "Female"'],
      },
    },
  },
  case: { mode: 'and', root: {} },
} as unknown as IndexedFilterSet;

describe('cohort share link', () => {
  it('builds a single-line, URL-encoded link and round-trips all indexes', () => {
    const url = buildCohortShareUrl(
      filters,
      'https://example.org/portal/Explorer?activeTab=Files&filters=old#top',
    );
    expect(
      url.startsWith('https://example.org/portal/Explorer?activeTab=Files&filters='),
    ).toBe(true);
    expect(url).not.toContain('#');
    expect(url).not.toMatch(/[\n\r ]/);
    const value = new URL(url).searchParams.get('filters') as string;
    expect(parseCohortFiltersParam(value)).toEqual(filters);
  });

  it.each([undefined, '', 'not json', '[]', '{"a":1}', '{"a":{"mode":"and"}}'])(
    'rejects invalid value %p',
    (value) => {
      expect(parseCohortFiltersParam(value)).toBeUndefined();
    },
  );
});
