import {
  combineManifests,
  getDisabledState,
  processZipFileMetadata,
} from '../utils';

jest.mock('@gen3/core', () => ({
  GEN3_DOMAIN: 'commons1.gen3.org',
}));

describe('combineManifests', () => {
  it('should return an empty array when selectedResources is empty', () => {
    const result = combineManifests([], 'files');
    expect(result).toEqual([]);
  });

  it('should return combined data objects for selected studies', () => {
    const studies = [
      {
        id: 'study-1',
        files: [{ file_id: 'f1', size: 100 }],
      },
      {
        id: 'study-2',
        files: [{ file_id: 'f2', size: 200 }],
      },
      {
        id: 'study-3',
        // missing files field
      },
    ];

    const result = combineManifests(studies, 'files');
    expect(result).toEqual([
      { file_id: 'f1', size: 100 },
      { file_id: 'f2', size: 200 },
    ]);
  });

  it('should inject commons_url from study when commons_url is not in GEN3_DOMAIN', () => {
    const studies = [
      {
        id: 'study-external',
        commons_url: 'external-commons.org',
        files: [
          { file_id: 'f1' },
          { file_id: 'f2', commons_url: 'specific-commons.org' },
        ],
      },
      {
        id: 'study-internal',
        commons_url: 'commons1.gen3.org',
        files: [{ file_id: 'f3' }],
      },
    ];

    const result = combineManifests(studies, 'files');
    expect(result).toEqual([
      { file_id: 'f1', commons_url: 'external-commons.org' },
      { file_id: 'f2', commons_url: 'specific-commons.org' },
      { file_id: 'f3' },
    ]);
  });
});

describe('getDisabledState', () => {
  it('should return disabled if login is required and user is not authenticated', () => {
    const state = getDisabledState(false, 2, true, 'manifest');
    expect(state.disabled).toBe(true);
    expect(state.disabledReason).toBe(
      'You must be logged in to download a manifest',
    );
  });

  it('should return disabled if no resources are selected', () => {
    const state = getDisabledState(true, 0, false, 'manifest');
    expect(state.disabled).toBe(true);
    expect(state.disabledReason).toBe(
      'You must select at least one study to download a manifest',
    );
  });

  it('should return enabled when authenticated and resources are selected', () => {
    const state = getDisabledState(true, 3, true, 'manifest');
    expect(state.disabled).toBe(false);
    expect(state.disabledReason).toBeUndefined();
  });
});

describe('processZipFileMetadata', () => {
  const run = (
    resources: Array<Record<string, unknown>>,
    category = 'all_files',
  ) => processZipFileMetadata('uid', 'files', category, resources);

  it('returns an empty object for an empty selection', () => {
    expect(run([])).toEqual({});
  });

  it('keys the manifest by uid for all_files', () => {
    const result = run([{ uid: 'study-1', files: [{ file_id: 'f1' }] }]);
    expect(result).toEqual({
      'study-1': {
        file_manifest: [{ file_id: 'f1' }],
        external_file_metadata: [],
      },
    });
  });

  it('defaults file_manifest to [] when only external_file_metadata is present', () => {
    const ext = [{ name: 'e1' }];
    expect(run([{ uid: 's', external_file_metadata: ext }])).toEqual({
      s: { file_manifest: [], external_file_metadata: ext },
    });
  });

  it('does not add external_file_metadata for non all_files categories', () => {
    const result = run([{ uid: 's', files: [{ file_id: 'f' }] }], 'file');
    expect(result.s).toEqual({ file_manifest: [{ file_id: 'f' }] });
  });

  it.each([
    ['missing', undefined],
    ['empty string', ''],
    ['number', 5],
    ['object', { a: 1 }],
    ['array', ['x']],
  ])('skips studies whose uid is %s', (_label, uid) => {
    const study: Record<string, unknown> = { files: [{ file_id: 'f1' }] };
    if (uid !== undefined) study.uid = uid;
    expect(run([study])).toEqual({});
  });

  it.each([
    ['string', 'not-an-array'],
    ['object', { file_id: 'f1' }],
    ['null', null],
    ['undefined', undefined],
  ])(
    'does not throw and omits file_manifest when manifest is %s',
    (_l, files) => {
      expect(() => run([{ uid: 'study-1', files }])).not.toThrow();
      expect(run([{ uid: 'study-1', files }])).toEqual({});
    },
  );

  it('injects commons_url when it is a string for another host', () => {
    const result = run([
      {
        uid: 'study-1',
        commons_url: 'other.example.org',
        files: [{ file_id: 'f1' }, { file_id: 'f2', commons_url: 'own.org' }],
      },
    ]);
    expect(result['study-1'].file_manifest).toEqual([
      { file_id: 'f1', commons_url: 'other.example.org' },
      { file_id: 'f2', commons_url: 'own.org' },
    ]);
  });

  it('does not inject commons_url when it is not a string', () => {
    const result = run([
      { uid: 'study-1', commons_url: 123, files: [{ file_id: 'f1' }] },
    ]);
    expect(result['study-1'].file_manifest).toEqual([{ file_id: 'f1' }]);
  });

  it('does not inject commons_url when it matches the current hostname', () => {
    const result = run([
      {
        uid: 'study-1',
        commons_url: window.location.hostname,
        files: [{ file_id: 'f1' }],
      },
    ]);
    expect(result['study-1'].file_manifest).toEqual([{ file_id: 'f1' }]);
  });

  it('includes external_file_metadata only for all_files and only if an array', () => {
    const ext = [{ name: 'e1' }];
    expect(
      run([
        { uid: 's', files: [{ file_id: 'f' }], external_file_metadata: ext },
      ]).s.external_file_metadata,
    ).toEqual(ext);
    expect(run([{ uid: 's', external_file_metadata: 'bad' }])).toEqual({});
    expect(
      run(
        [{ uid: 's', files: [{ file_id: 'f' }], external_file_metadata: ext }],
        'file',
      ).s.external_file_metadata,
    ).toBeUndefined();
  });

  it('keys by generated filename for non-file categories', () => {
    const result = run(
      [{ uid: 'study-1', files: [{ file_id: 'f1' }] }],
      'manifest',
    );
    const keys = Object.keys(result);
    expect(keys).toHaveLength(1);
    expect(keys[0]).toContain('study-1');
    expect(keys[0]).toMatch(/-manifest$/);
  });
});
