import { fireEvent, render } from '../../../../../utils/testing';
import { downloadJsonFile } from '../Utils/downloadJsonFile';
import type { JSONObject } from '@gen3/core';
import DownloadButtonsRow from './DownloadButtonsRow';

let mockLoggedIn = true;
let mockExportToWorkspace: Record<string, unknown> = {};
jest.mock('@gen3/core', () => ({
  ...jest.requireActual('@gen3/core'),
  useCoreSelector: () => ({ active: mockLoggedIn, idp: 'google' }),
}));

beforeEach(() => {
  mockLoggedIn = true;
  mockExportToWorkspace = { manifestFieldName: 'default_files' };
});

jest.mock('../../../../Discovery/DiscoveryProvider', () => ({
  useDiscoveryContext: () => ({
    discoveryConfig: {
      minimalFieldMapping: { uid: 'guid' },
      features: { authorization: { enabled: false } },
      exportToWorkspace: mockExportToWorkspace,
    },
  }),
}));

jest.mock('../Utils/downloadJsonFile', () => ({
  downloadJsonFile: jest.fn(),
}));
const mockedDownloadJsonFile = downloadJsonFile as jest.Mock;
beforeEach(() => mockedDownloadJsonFile.mockClear());

// renders what Download All Files would zip: its field and the titles of the files under it
jest.mock('../../../../Discovery/ActionBar/DownloadAsZipButton', () => ({
  __esModule: true,
  default: ({
    selectedResources,
    exportDataFields,
    buttonConfig,
  }: {
    selectedResources: Array<Record<string, unknown>>;
    exportDataFields: { dataObjectField: string };
    buttonConfig: { disabled?: boolean };
  }) => {
    const files = selectedResources[0][exportDataFields.dataObjectField] as
      Array<{ title: string }> | undefined;
    return (
      <div data-testid="zip">
        {`${exportDataFields.dataObjectField}: ${(files ?? []).map((f) => f.title).join(', ')}${buttonConfig.disabled ? ' (disabled)' : ''}`}
      </div>
    );
  },
}));

const resource: JSONObject = {
  guid: 'study-1',
  default_files: [{ object_id: 'dg.1/a', title: 'default.zip' }],
  latest_files: [{ object_id: 'dg.1/b', title: 'latest.zip' }],
  legacy: { files: [{ object_id: 'dg.1/c', title: 'legacy.zip' }] },
  study_info: { name: 'Study 1' },
};

describe('DownloadButtonsRow, Download All Files', () => {
  it('zips the files of the list field', () => {
    const { getByTestId } = render(
      <DownloadButtonsRow data={resource} dataObjectField="latest_files" />,
    );
    expect(getByTestId('zip')).toHaveTextContent('latest_files: latest.zip');
  });

  it('zips the files at a nested list field', () => {
    const { getByTestId } = render(
      <DownloadButtonsRow data={resource} dataObjectField="legacy.files" />,
    );
    expect(getByTestId('zip')).toHaveTextContent('legacy.files: legacy.zip');
  });

  it('zips the manifestFieldName files without a list field', () => {
    const { getByTestId } = render(<DownloadButtonsRow data={resource} />);
    expect(getByTestId('zip')).toHaveTextContent('default_files: default.zip');
  });

  it('is disabled when the list field has no files', () => {
    const { getByTestId } = render(
      <DownloadButtonsRow data={resource} dataObjectField="no_such_field" />,
    );
    expect(getByTestId('zip')).toHaveTextContent('no_such_field: (disabled)');
  });

  it('enableDownloadAllFiles: false hides it when logged in', () => {
    const { queryByTestId } = render(
      <DownloadButtonsRow
        data={resource}
        dataObjectField="latest_files"
        enableDownloadAllFiles={false}
      />,
    );
    expect(queryByTestId('zip')).not.toBeInTheDocument();
  });

  it('enableDownloadAllFiles: false hides its Login to variant', () => {
    mockLoggedIn = false;
    const { queryByTestId, rerender } = render(
      <DownloadButtonsRow data={resource} dataObjectField="latest_files" />,
    );
    expect(queryByTestId('login-to-download-all-files')).toBeInTheDocument();
    rerender(
      <DownloadButtonsRow
        data={resource}
        dataObjectField="latest_files"
        enableDownloadAllFiles={false}
      />,
    );
    expect(
      queryByTestId('login-to-download-all-files'),
    ).not.toBeInTheDocument();
  });
});

describe('DownloadButtonsRow, empty row', () => {
  it('is left out when Download All Files is its only button and is disabled', () => {
    const { queryByTestId } = render(
      <DownloadButtonsRow
        data={resource}
        dataObjectField="latest_files"
        enableDownloadAllFiles={false}
      />,
    );
    expect(queryByTestId('download-buttons-row')).not.toBeInTheDocument();
  });

  it('is left out when logged in without a field to zip', () => {
    mockExportToWorkspace = {};
    const { queryByTestId } = render(<DownloadButtonsRow data={resource} />);
    expect(queryByTestId('download-buttons-row')).not.toBeInTheDocument();
  });

  it('stays when another button is shown', () => {
    mockExportToWorkspace = {
      manifestFieldName: 'default_files',
      enableDownloadStudyMetadata: true,
      studyMetadataFieldName: 'study_info',
    };
    const { getByTestId } = render(
      <DownloadButtonsRow
        data={resource}
        dataObjectField="latest_files"
        enableDownloadAllFiles={false}
      />,
    );
    expect(getByTestId('download-buttons-row')).toBeInTheDocument();
    expect(getByTestId('download-study-level-metadata')).toBeInTheDocument();
  });
});

describe('DownloadButtonsRow, Download Manifest', () => {
  beforeEach(() => {
    mockExportToWorkspace = {
      manifestFieldName: 'default_files',
      enableDownloadManifest: true,
    };
  });

  const downloadedManifest = (dataObjectField?: string) => {
    const { getByTestId } = render(
      <DownloadButtonsRow data={resource} dataObjectField={dataObjectField} />,
    );
    fireEvent.click(getByTestId('download-manifest'));
    expect(mockedDownloadJsonFile).toHaveBeenCalledTimes(1);
    return mockedDownloadJsonFile.mock.calls[0][1];
  };

  it('downloads the files of the list field', () => {
    expect(downloadedManifest('latest_files')).toEqual(resource.latest_files);
  });

  it('downloads the files at a nested list field', () => {
    expect(downloadedManifest('legacy.files')).toEqual([
      { object_id: 'dg.1/c', title: 'legacy.zip' },
    ]);
  });

  it('downloads the manifestFieldName files without a list field', () => {
    expect(downloadedManifest()).toEqual(resource.default_files);
  });

  it('is disabled when the list field has no files', () => {
    const { getByTestId } = render(
      <DownloadButtonsRow data={resource} dataObjectField="no_such_field" />,
    );
    expect(getByTestId('download-manifest')).toBeDisabled();
  });
});
