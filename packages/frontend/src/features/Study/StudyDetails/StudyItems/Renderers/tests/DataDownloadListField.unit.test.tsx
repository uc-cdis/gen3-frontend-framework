import { fireEvent, render, waitFor } from '../../../../../../utils/testing';
import type { JSONObject } from '@gen3/core';
import { AccessLevel } from '../../../../../../utils';
import { createFieldRendererElement } from '../../StudyItems';
import handleLogin from '../../../DataDownload/Utils/handleRedirectFromDiscoveryDetailsToLoginClick';

let mockLoggedIn = true;
let mockAuthorization = false;
const mockGetDownload = jest.fn();
jest.mock('@gen3/core', () => ({
  ...jest.requireActual('@gen3/core'),
  useCoreSelector: () => ({ active: mockLoggedIn, idp: 'google' }),
  useLazyGetDownloadQuery: () => [mockGetDownload, { isFetching: false }],
}));

jest.mock('../../../../../Discovery/DiscoveryProvider', () => ({
  useDiscoveryContext: () => ({
    discoveryConfig: {
      minimalFieldMapping: { uid: 'guid' },
      features: { authorization: { enabled: mockAuthorization } },
    },
  }),
}));

jest.mock(
  '../../../DataDownload/DownloadButtonsRow/DownloadButtonsRow',
  () => ({
    __esModule: true,
    default: () => null,
  }),
);

jest.mock(
  '../../../DataDownload/Utils/handleRedirectFromDiscoveryDetailsToLoginClick',
  () => ({ __esModule: true, default: jest.fn() }),
);

beforeEach(() => {
  mockLoggedIn = true;
  mockAuthorization = false;
  mockGetDownload.mockReset().mockResolvedValue({ isError: true });
  (handleLogin as jest.Mock).mockClear();
});

const resource: JSONObject = {
  guid: 'study-1',
  __manifest: [
    { object_id: 'dg.1/a', title: 'a.txt', file_size: 9465325 },
    { object_id: 'dg.1/b', title: 'b.txt', file_size: '144' },
    { object_id: 'dg.1/c', title: 'c.txt', file_size: 0 },
    { object_id: 'dg.1/d', title: 'd.txt' },
    { object_id: 'dg.1/e', title: 'e.txt', file_size: 'unknown' },
  ],
};

const renderList = (
  params?: Record<string, unknown>,
  data: JSONObject = resource,
) =>
  render(
    <>
      {createFieldRendererElement(
        {
          name: 'Files',
          field: '__manifest',
          contentType: 'dataDownloadList',
          params,
        },
        data,
      )}
    </>,
  );

describe('dataDownloadList params', () => {
  it('shows text buttons and no sizes by default', () => {
    const { getAllByTestId, queryByTestId } = renderList();
    const buttons = getAllByTestId('download-file');
    expect(buttons).toHaveLength(5);
    expect(buttons[0]).toHaveTextContent('Download File');
    expect(queryByTestId('file-size')).not.toBeInTheDocument();
  });

  it.each([false, true])(
    'showFileSize shows the sizes of files that have one (compact: %s)',
    (compact) => {
      const { getAllByTestId } = renderList({ showFileSize: true, compact });
      expect(getAllByTestId('file-size').map((e) => e.textContent)).toEqual([
        '9.47 MB',
        '144 B',
        '0 B',
      ]);
    },
  );

  it('compact downloads the file of its icon button', async () => {
    const { getByRole, queryByText, queryByTestId } = renderList({
      compact: true,
    });
    expect(queryByText('Download File')).not.toBeInTheDocument();
    expect(queryByTestId('file-size')).not.toBeInTheDocument();
    fireEvent.click(getByRole('button', { name: 'Download File: b.txt' }));
    await waitFor(() => expect(mockGetDownload).toHaveBeenCalledWith('dg.1/b'));
  });

  it('compact has login buttons with text when logged out', () => {
    mockLoggedIn = false;
    const { getAllByRole, queryByTestId } = renderList({ compact: true });
    const buttons = getAllByRole('button', { name: 'Login to Download File' });
    expect(buttons).toHaveLength(5);
    expect(queryByTestId('download-file')).not.toBeInTheDocument();
    fireEvent.click(buttons[0]);
    expect(handleLogin).toHaveBeenCalledWith('study-1');
    expect(mockGetDownload).not.toHaveBeenCalled();
  });

  it.each([
    ['download icons with', AccessLevel.ACCESSIBLE, 'download-file'],
    [
      'login buttons without',
      AccessLevel.UNACCESSIBLE,
      'login-to-download-file',
    ],
  ])(
    'compact shows a logged out user %s anonymous access',
    (_name, access, testId) => {
      mockLoggedIn = false;
      mockAuthorization = true;
      const { getAllByTestId } = renderList(
        { compact: true },
        { ...resource, __accessible: access },
      );
      expect(getAllByTestId(testId)).toHaveLength(5);
    },
  );

  it('the default list keeps its login buttons with anonymous access', () => {
    mockLoggedIn = false;
    mockAuthorization = true;
    const { getAllByTestId } = renderList(undefined, {
      ...resource,
      __accessible: AccessLevel.ACCESSIBLE,
    });
    expect(getAllByTestId('login-to-download-file')).toHaveLength(5);
  });
});
