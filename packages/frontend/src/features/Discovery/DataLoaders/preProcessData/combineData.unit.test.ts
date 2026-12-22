import type { JSONObject } from '@gen3/core';
import combineData, { getCombineDataOptions } from './combineData';

const aggregate = (
  entries: Record<string, JSONObject[]>,
): Record<string, JSONObject[]> => entries;

describe('combineData', () => {
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  describe('aggregate data', () => {
    test('sets study_id, commons and frontend_uid', () => {
      const result = combineData(
        aggregate({
          alpha: [
            { s1: { gen3_discovery: { name: 'one' } } },
            { s2: { gen3_discovery: { name: 'two' } } },
          ],
          beta: [{ s3: { gen3_discovery: { name: 'three' } } }],
        }),
        [],
      );
      expect(result).toMatchObject([
        { study_id: 's1', commons: 'alpha', frontend_uid: 'alpha_0' },
        { study_id: 's2', commons: 'alpha', frontend_uid: 'alpha_1' },
        { study_id: 's3', commons: 'beta', frontend_uid: 'beta_0' },
      ]);
    });

    test('adds the Commons tag and keeps existing tags', () => {
      const [study] = combineData(
        aggregate({
          alpha: [
            {
              s1: {
                gen3_discovery: { tags: [{ category: 'Type', name: 'A' }] },
              },
            },
          ],
        }),
        [],
      );
      expect(study.tags).toEqual([
        { category: 'Type', name: 'A' },
        { category: 'Commons', name: 'alpha' },
      ]);
    });

    test('dedupes tags and drops tags without a name', () => {
      const [study] = combineData(
        aggregate({
          alpha: [
            {
              s1: {
                gen3_discovery: {
                  tags: [
                    { category: 'Type', name: 'A' },
                    { category: 'Type', name: 'A' },
                    { category: 'Type', name: '' },
                    { category: 'Other', name: 'A' },
                  ],
                },
              },
            },
          ],
        }),
        [],
      );
      expect(study.tags).toEqual([
        { category: 'Type', name: 'A' },
        { category: 'Other', name: 'A' },
        { category: 'Commons', name: 'alpha' },
      ]);
    });

    test('adds tags from fields matching configured tag categories', () => {
      const [study] = combineData(
        aggregate({
          alpha: [
            {
              s1: {
                gen3_discovery: {
                  disease: 'Cancer',
                  focus: ['Lung', 'Liver'],
                  untouched: 'x',
                },
              },
            },
          ],
        }),
        [],
        undefined,
        { tagCategories: ['disease', 'focus', 'missing'] },
      );
      expect(study.tags).toEqual([
        { category: 'Commons', name: 'alpha' },
        { category: 'disease', name: 'Cancer' },
        { category: 'focus', name: 'Lung' },
        { category: 'focus', name: 'Liver' },
      ]);
    });

    test('does not add field tags without configured tag categories', () => {
      const [study] = combineData(
        aggregate({
          alpha: [{ s1: { gen3_discovery: { disease: 'Cancer' } } }],
        }),
        [],
      );
      expect(study.tags).toEqual([{ category: 'Commons', name: 'alpha' }]);
    });

    test('copies variable level metadata using the default field', () => {
      const [study] = combineData(
        aggregate({
          alpha: [
            {
              s1: {
                gen3_discovery: {},
                variable_level_metadata: { vars: 1 },
              },
            },
          ],
        }),
        [],
      );
      expect(study.variable_level_metadata).toEqual({ vars: 1 });
    });

    test('copies variable level metadata using a configured field', () => {
      const [study] = combineData(
        aggregate({
          alpha: [
            {
              s1: {
                gen3_discovery: {},
                custom_vlmd: { vars: 2 },
                variable_level_metadata: { vars: 1 },
              },
            },
          ],
        }),
        [],
        undefined,
        { variableMetadataField: 'custom_vlmd' },
      );
      expect(study.custom_vlmd).toEqual({ vars: 2 });
      expect(study).not.toHaveProperty('variable_level_metadata');
    });

    test('does not mutate the input', () => {
      const input = Object.freeze({
        alpha: Object.freeze([
          Object.freeze({
            s1: Object.freeze({
              gen3_discovery: Object.freeze({
                tags: Object.freeze([{ category: 'Type', name: 'A' }]),
              }),
            }),
          }),
        ]),
      }) as unknown as Record<string, JSONObject[]>;
      expect(() => combineData(input, [])).not.toThrow();
    });

    test('skips entries without gen3_discovery data and warns', () => {
      const result = combineData(
        aggregate({
          alpha: [{}, { s1: {} }, { s2: { gen3_discovery: { name: 'ok' } } }],
        }),
        [],
      );
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        study_id: 's2',
        frontend_uid: 'alpha_2',
      });
      expect(warnSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('metadata data', () => {
    test('unpacks gen3_discovery from a keyed response', () => {
      const result = combineData(
        {},
        {
          s1: { gen3_discovery: { name: 'one' } },
          s2: { gen3_discovery: { name: 'two' } },
        },
      );
      expect(result).toEqual([{ name: 'one' }, { name: 'two' }]);
    });

    test('unpacks gen3_discovery from a list response', () => {
      const result = combineData({}, [{ gen3_discovery: { name: 'one' } }]);
      expect(result).toEqual([{ name: 'one' }]);
    });

    test('copies variable level metadata', () => {
      const [study] = combineData({}, [
        {
          gen3_discovery: { name: 'one' },
          variable_level_metadata: { vars: 1 },
        },
      ]);
      expect(study.variable_level_metadata).toEqual({ vars: 1 });
    });
  });

  describe('combining', () => {
    test('metadata studies win over aggregate studies with the same uid', () => {
      const result = combineData(
        aggregate({
          alpha: [
            { s1: { gen3_discovery: { uid: 'u1', source: 'aggregate' } } },
            { s2: { gen3_discovery: { uid: 'u2', source: 'aggregate' } } },
          ],
        }),
        [{ gen3_discovery: { uid: 'u1', source: 'metadata' } }],
        'uid',
      );
      expect(result.map((s) => [s.uid, s.source])).toEqual([
        ['u1', 'metadata'],
        ['u2', 'aggregate'],
      ]);
    });

    test('keeps studies that have no uid', () => {
      const result = combineData(
        aggregate({
          alpha: [{ s1: { gen3_discovery: { name: 'a' } } }],
        }),
        [{ gen3_discovery: { name: 'b' } }],
        'uid',
      );
      expect(result).toHaveLength(2);
    });

    test('uses _hdp_uid as the default uid field', () => {
      const result = combineData({}, [
        { gen3_discovery: { _hdp_uid: 'x', n: 1 } },
        { gen3_discovery: { _hdp_uid: 'x', n: 2 } },
      ]);
      expect(result).toEqual([{ _hdp_uid: 'x', n: 1 }]);
    });
  });
});

describe('getCombineDataOptions', () => {
  test('returns empty options without a config', () => {
    expect(getCombineDataOptions()).toEqual({
      tagCategories: undefined,
      variableMetadataField: undefined,
    });
  });

  test('maps tag categories and the variable metadata field name', () => {
    expect(
      getCombineDataOptions({
        tags: { tagCategories: [{ name: 'disease' }, { name: 'focus' }] },
        variableMetadataFieldName: 'vlmd',
      }),
    ).toEqual({
      tagCategories: ['disease', 'focus'],
      variableMetadataField: 'vlmd',
    });
  });
});
