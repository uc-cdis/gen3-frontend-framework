import { fireEvent, render, waitFor } from '../../../../../../utils/testing';
import type { JSONObject } from '@gen3/core';
import { createFieldRendererElement } from '../../StudyItems';
import handleLogin from '../../../DataDownload/Utils/handleRedirectFromDiscoveryDetailsToLoginClick';

let mockLoggedIn = true;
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
      features: { authorization: { enabled: false } },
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

const renderList = (params?: Record<string, unknown>) =>
  render(
    <>
      {createFieldRendererElement(
        {
          name: 'Files',
          field: '__manifest',
          contentType: 'dataDownloadList',
          params,
        },
        resource,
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

  it('compact sends a logged out user to the login', () => {
    mockLoggedIn = false;
    const { getByRole } = renderList({ compact: true });
    fireEvent.click(
      getByRole('button', { name: 'Login to Download File: a.txt' }),
    );
    expect(handleLogin).toHaveBeenCalledWith('study-1');
    expect(mockGetDownload).not.toHaveBeenCalled();
  });
});
