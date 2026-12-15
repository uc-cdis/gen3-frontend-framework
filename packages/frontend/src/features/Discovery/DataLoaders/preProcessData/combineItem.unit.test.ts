import combineItem from './combineItem';

describe('combineItem', () => {
  test('returns undefined when neither source is available', () => {
    expect(combineItem(undefined, undefined)).toBeUndefined();
  });

  test('returns the mds item when there is no aggregate item', () => {
    const mds = { name: 'mds' };
    expect(combineItem(mds, undefined)).toBe(mds);
  });

  test('returns the aggregate item when there is no mds item', () => {
    const agg = { name: 'agg' };
    expect(combineItem(undefined, agg)).toBe(agg);
  });

  test('aggregate values override mds values', () => {
    expect(combineItem({ a: 1, b: 'mds' }, { b: 'agg', c: 3 })).toEqual({
      a: 1,
      b: 'agg',
      c: 3,
    });
  });

  test('merges and dedupes tags from both sources', () => {
    const result = combineItem(
      { tags: [{ category: 'Type', name: 'A' }] },
      {
        tags: [
          { category: 'Type', name: 'A' },
          { category: 'Commons', name: 'alpha' },
          { category: 'Type', name: '' },
        ],
      },
    );
    expect(result?.tags).toEqual([
      { category: 'Type', name: 'A' },
      { category: 'Commons', name: 'alpha' },
    ]);
  });

  test('adds tags from fields matching configured tag categories', () => {
    const result = combineItem(
      { disease: 'Cancer' },
      { focus: ['Lung', 'Liver'] },
      { tagCategories: ['disease', 'focus'] },
    );
    expect(result?.tags).toEqual([
      { category: 'disease', name: 'Cancer' },
      { category: 'focus', name: 'Lung' },
      { category: 'focus', name: 'Liver' },
    ]);
  });

  test('does not add a tags field when there are no tags', () => {
    expect(combineItem({ a: 1 }, { b: 2 })).toEqual({ a: 1, b: 2 });
  });

  test('does not mutate its inputs', () => {
    const mds = Object.freeze({
      tags: Object.freeze([{ category: 'Type', name: 'A' }]),
    });
    const agg = Object.freeze({ name: 'agg' });
    expect(() => combineItem(mds as never, agg)).not.toThrow();
  });
});
