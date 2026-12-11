import type { JSONObject } from '@gen3/core';
import { prepareStudies } from './prepareStudies';
import { extractStudy } from './itemDataLoaderFactory';
import type { DiscoveryIndexConfig } from '../types';
import { METADATA_ITEM_AUTHORIZATION_FIELD } from '../constants';
import { AccessLevel } from '../../../utils';

const mappings = { authMapping: {}, meshAuthzMapping: {} };

const authConfig = {
  minimalFieldMapping: { uid: 'guid', authzField: 'authz' },
  features: {
    authorization: {
      enabled: true,
      supportedValues: { waiting: { enabled: true } },
    },
  },
} as unknown as DiscoveryIndexConfig;

describe('prepareStudies', () => {
  const study: JSONObject = {
    guid: '1',
    commons: 'MyCommons',
    tags: [{ name: 'a', category: 'b' }],
  };

  test('adds the commons tag without mutating the input', () => {
    const frozen = Object.freeze({ ...study });
    const [result] = prepareStudies([frozen], mappings);
    expect(result.tags).toEqual([
      { name: 'a', category: 'b' },
      { name: 'MyCommons', category: 'Commons' },
    ]);
    expect(frozen.tags).toHaveLength(1);
  });

  test('skips the commons tag when addCommons is false', () => {
    const [result] = prepareStudies([study], {
      ...mappings,
      addCommons: false,
    });
    expect(result.tags).toHaveLength(1);
  });

  test('does not stamp access levels when authorization is disabled', () => {
    const [result] = prepareStudies([study], mappings);
    expect(result[METADATA_ITEM_AUTHORIZATION_FIELD]).toBeUndefined();
  });

  test('stamps the access level when authorization is enabled', () => {
    const [result] = prepareStudies([{ guid: '1' }], {
      ...mappings,
      discoveryConfig: authConfig,
    });
    // no authz field value + waiting enabled => WAITING
    expect(result[METADATA_ITEM_AUTHORIZATION_FIELD]).toBe(AccessLevel.WAITING);
  });

  test('handles an empty list', () => {
    expect(prepareStudies([], mappings)).toEqual([]);
  });
});

describe('extractStudy', () => {
  test('returns undefined for no record', () => {
    expect(extractStudy(undefined, 'gen3_discovery')).toBeUndefined();
  });

  test('extracts the study field from an MDS record', () => {
    expect(
      extractStudy(
        { gen3_discovery: { guid: '1' }, other: 1 },
        'gen3_discovery',
      ),
    ).toEqual({ guid: '1' });
  });

  test('treats the record as the study when the field is absent', () => {
    expect(extractStudy({ guid: '1' }, 'gen3_discovery')).toEqual({
      guid: '1',
    });
  });
});
