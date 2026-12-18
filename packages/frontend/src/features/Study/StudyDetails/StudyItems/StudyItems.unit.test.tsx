import { render } from '../../../../utils/testing';
import type { JSONObject } from '@gen3/core';
import { createFieldRendererElement } from './StudyItems';
import type { StudyDetailsField } from '../../types';

jest.mock('../../../Discovery/DiscoveryProvider', () => ({
  useDiscoveryContext: () => ({
    discoveryConfig: {
      features: {
        exportFromDiscovery: {
          exportDataFields: { dataObjectField: 'default_files' },
        },
      },
    },
  }),
}));

// shows whether the list's Download All Files button is enabled
jest.mock('../DataDownload/DownloadButtonsRow/DownloadButtonsRow', () => ({
  __esModule: true,
  default: ({
    enableDownloadAllFiles,
  }: {
    enableDownloadAllFiles?: boolean;
  }) => (
    <div data-testid="download-all-files">
      {String(enableDownloadAllFiles ?? true)}
    </div>
  ),
}));

jest.mock('../DataDownload/Utils/useStudyDownloadAccess', () => ({
  useStudyDownloadAccess: () => ({
    studyUID: 'study-1',
    isUserLoggedIn: true,
    userHasAccessToDownload: true,
    missingRequiredIdentityProviders: [],
  }),
}));

jest.mock('../DataDownload/StandaloneDataDownloadButton', () => ({
  __esModule: true,
  default: ({ title }: { title: string }) => <div>{title}</div>,
}));

const resource: JSONObject = {
  default_files: [{ object_id: 'dg.1/a', title: 'default.zip' }],
  latest_files: [{ object_id: 'dg.1/b', title: 'latest.zip' }],
  legacy: {
    files: [
      { object_id: 'dg.1/c', title: 'legacy-1.zip' },
      { object_id: 'dg.1/d', file_name: 'legacy-2.zip' },
    ],
  },
};

const downloadList = (field = ''): StudyDetailsField => ({
  name: 'Files',
  field,
  contentType: 'dataDownloadList',
  includeLabel: false,
});

describe('dataDownloadList fields', () => {
  it('each list shows the files of its own field', () => {
    const { getByText, queryByText } = render(
      <>
        <div data-testid="latest">
          {createFieldRendererElement(downloadList('latest_files'), resource)}
        </div>
        <div data-testid="legacy">
          {createFieldRendererElement(downloadList('legacy.files'), resource)}
        </div>
      </>,
    );
    expect(getByText('latest.zip')).toBeInTheDocument();
    expect(getByText('legacy-1.zip')).toBeInTheDocument();
    expect(getByText('legacy-2.zip')).toBeInTheDocument();
    expect(queryByText('default.zip')).not.toBeInTheDocument();
  });

  it('a list without field shows exportDataFields.dataObjectField', () => {
    const { getByText, queryByText } = render(
      <>{createFieldRendererElement(downloadList(), resource)}</>,
    );
    expect(getByText('default.zip')).toBeInTheDocument();
    expect(queryByText('latest.zip')).not.toBeInTheDocument();
  });

  it('params.enableDownloadAllFiles: false hides Download All Files', () => {
    const { getAllByTestId } = render(
      <>
        {createFieldRendererElement(downloadList('latest_files'), resource)}
        {createFieldRendererElement(
          {
            ...downloadList('legacy.files'),
            params: { enableDownloadAllFiles: false },
          },
          resource,
        )}
      </>,
    );
    expect(
      getAllByTestId('download-all-files').map((e) => e.textContent),
    ).toEqual(['true', 'false']);
  });

  it('a list whose field is missing is left out', () => {
    const field = {
      ...downloadList('no_such_field'),
      includeIfNotAvailable: false,
    };
    expect(createFieldRendererElement(field, resource)).toBeNull();
  });
});
