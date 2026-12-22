import downloadManifest from './downloadManifest';
import { downloadJsonFile } from './downloadJsonFile';
import type { DiscoveryIndexConfig } from '../../../../Discovery/types';
import type { JSONObject } from '@gen3/core';

jest.mock('./downloadJsonFile', () => ({ downloadJsonFile: jest.fn() }));

const config = {
  minimalFieldMapping: { uid: 'study_id' },
  exportToWorkspace: { manifestFieldName: '__manifest' },
} as unknown as DiscoveryIndexConfig;

const downloaded = () =>
  (downloadJsonFile as jest.Mock).mock.calls[0][1] as JSONObject[];

describe('downloadManifest', () => {
  beforeEach(() => jest.clearAllMocks());

  it('adds the study commons_url to entries when it differs from the hostname', () => {
    const resource = {
      study_id: 'study-1',
      commons_url: 'other-commons.example.org',
      __manifest: [
        { object_id: 'a' },
        { object_id: 'b', commons_url: 'entry-commons.example.org' },
      ],
    } as unknown as JSONObject;
    downloadManifest(config, resource, []);
    expect(downloaded()).toEqual([
      { object_id: 'a', commons_url: 'other-commons.example.org' },
      { object_id: 'b', commons_url: 'entry-commons.example.org' },
    ]);
  });

  it('downloads the manifest unchanged when the study has no commons_url', () => {
    const manifest = [{ object_id: 'a' }];
    downloadManifest(
      config,
      { study_id: 'study-1', __manifest: manifest } as unknown as JSONObject,
      [],
    );
    expect(downloaded()).toEqual(manifest);
  });

  it('downloads nothing when a required identity provider is missing', () => {
    downloadManifest(
      config,
      { study_id: 's', __manifest: [{ object_id: 'a' }] } as unknown as JSONObject,
      ['idp'],
    );
    expect(downloadJsonFile).not.toHaveBeenCalled();
  });
});
