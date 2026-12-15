import React from 'react';
import { screen } from '@testing-library/react';
import { DataLibraryStoreMode } from '@gen3/core';
import { render } from '../../../utils/testing/render';
import type { ActionBarProps } from './ActionBar';
import ActionBar from './ActionBar';
import type {
  DiscoveryItemDataHook,
  DiscoveryItemsDataHook,
  ExportSelectionActionButton,
} from '../types';

// the buttons are tested on their own: stub them to show the props they get
jest.mock('./DownloadManifestButton', () => ({
  __esModule: true,
  default: (props: { buttonConfig: { label?: string } }) => (
    <button data-testid="manifest">{props.buttonConfig.label}</button>
  ),
}));
jest.mock('./DownloadAsZipButton', () => ({
  __esModule: true,
  default: (props: { buttonConfig: { label?: string } }) => (
    <button data-testid="zip">{props.buttonConfig.label}</button>
  ),
}));
jest.mock('./ExportToWorkspaceButton', () => ({
  __esModule: true,
  default: (props: { buttonConfig: { label?: string } }) => (
    <button data-testid="exportToWorkspace">{props.buttonConfig.label}</button>
  ),
}));
jest.mock('./AddToDataLibrary', () => ({
  __esModule: true,
  default: (props: {
    buttonConfig: { label?: string };
    dataLibraryStoreMode?: string;
    verifyExternalLogins?: boolean;
    selectedResources: unknown[];
  }) => (
    <button
      data-testid="addToDataLibrary"
      data-store-mode={props.dataLibraryStoreMode}
      data-verify={String(props.verifyExternalLogins)}
      data-selected={props.selectedResources.length}
      data-resources={JSON.stringify(props.selectedResources)}
    >
      {props.buttonConfig.label}
    </button>
  ),
}));
jest.mock('../../../components/Login/LoginGate', () => ({
  __esModule: true,
  LoginGate: (props: { children: React.ReactNode; loginLabel?: string }) => (
    <div data-testid="login-gate" data-login-label={props.loginLabel}>
      {props.children}
    </div>
  ),
}));

const exportDataFields = {
  dataObjectField: '__manifest',
  datasetIdField: 'dataset_id',
  dataObjectIdField: 'object_id',
};

const renderBar = (props: Partial<ActionBarProps> = {}) =>
  render(
    <ActionBar
      buttons={[]}
      selectedResources={[]}
      exportDataFields={exportDataFields}
      {...props}
    />,
  );

const button = (config: Record<string, unknown>): ExportSelectionActionButton =>
  config as unknown as ExportSelectionActionButton;

describe('ActionBar', () => {
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  test('is a labelled toolbar', () => {
    renderBar();
    expect(
      screen.getByRole('toolbar', { name: 'Export actions' }),
    ).toBeInTheDocument();
  });

  test('says when nothing is selected', () => {
    renderBar();
    expect(screen.getByText('No resources selected')).toBeInTheDocument();
  });

  test('shows the number of selected resources', () => {
    renderBar({ selectedResources: [{ id: 1 }, { id: 2 }, { id: 3 }] });
    expect(screen.getByText('3 selected')).toBeInTheDocument();
  });

  test('announces the selection count politely', () => {
    renderBar({ selectedResources: [{ id: 1 }] });
    expect(screen.getByText('1 selected')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  test('renders the button for each supported type', () => {
    renderBar({
      buttons: [
        button({ type: 'manifest', label: 'Manifest' }),
        button({ type: 'zip', label: 'Zip' }),
        button({ type: 'exportToWorkspace', label: 'Workspace' }),
        button({ type: 'addToDataLibrary', label: 'Library' }),
      ],
    });
    expect(screen.getByTestId('manifest')).toHaveTextContent('Manifest');
    expect(screen.getByTestId('zip')).toHaveTextContent('Zip');
    expect(screen.getByTestId('exportToWorkspace')).toHaveTextContent(
      'Workspace',
    );
    expect(screen.getByTestId('addToDataLibrary')).toHaveTextContent('Library');
  });

  test('renders buttons in the configured order', () => {
    renderBar({
      buttons: [
        button({ type: 'zip', label: 'Zip' }),
        button({ type: 'manifest', label: 'Manifest' }),
      ],
    });
    const rendered = screen.getAllByRole('button').map((b) => b.textContent);
    expect(rendered).toEqual(['Zip', 'Manifest']);
  });

  test('renders repeated buttons of the same type without key warnings', () => {
    renderBar({
      buttons: [
        button({ type: 'zip', label: 'Zip A' }),
        button({ type: 'zip', label: 'Zip B' }),
        button({ type: 'zip' }),
      ],
    });
    expect(screen.getAllByTestId('zip')).toHaveLength(3);
    const keyWarnings = errorSpy.mock.calls.filter((call) =>
      String(call[0]).includes('unique "key"'),
    );
    expect(keyWarnings).toHaveLength(0);
  });

  test('skips unsupported button types and warns', () => {
    renderBar({
      buttons: [
        button({ type: 'download', label: 'Download' }),
        button({ type: 'link', label: 'Link', params: { url: 'x' } }),
        button({ type: 'manifest', label: 'Manifest' }),
      ],
    });
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByTestId('manifest')).toBeInTheDocument();
    expect(warnSpy).toHaveBeenCalledTimes(2);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('unsupported action button type "download"'),
    );
  });

  test('does not render a login gate for an unsupported type', () => {
    renderBar({
      buttons: [
        button({
          type: 'download',
          label: 'Download',
          enableRedirectToLogin: true,
        }),
      ],
    });
    expect(screen.queryByTestId('login-gate')).not.toBeInTheDocument();
  });

  test('wraps buttons that enable redirect to login in a login gate', () => {
    renderBar({
      buttons: [
        button({ type: 'zip', label: 'Zip', enableRedirectToLogin: true }),
        button({ type: 'manifest', label: 'Manifest' }),
      ],
    });
    const gates = screen.getAllByTestId('login-gate');
    expect(gates).toHaveLength(1);
    expect(gates[0]).toContainElement(screen.getByTestId('zip'));
    expect(gates[0]).not.toContainElement(screen.getByTestId('manifest'));
  });

  test('labels each login gate with its button label', () => {
    renderBar({
      buttons: [
        button({ type: 'zip', label: 'Zip', enableRedirectToLogin: true }),
        button({
          type: 'manifest',
          label: 'Manifest',
          enableRedirectToLogin: true,
        }),
      ],
    });
    const labels = screen
      .getAllByTestId('login-gate')
      .map((gate) => gate.getAttribute('data-login-label'));
    expect(labels).toEqual(['Zip', 'Manifest']);
  });

  test('passes the shared props to the buttons', () => {
    renderBar({
      buttons: [button({ type: 'addToDataLibrary', label: 'Library' })],
      selectedResources: [{ id: 1 }, { id: 2 }],
      verifyExternalLogins: true,
      dataLibraryStoreMode: DataLibraryStoreMode.LocalOnly,
    });
    const library = screen.getByTestId('addToDataLibrary');
    expect(library).toHaveAttribute('data-selected', '2');
    expect(library).toHaveAttribute('data-verify', 'true');
    expect(library).toHaveAttribute(
      'data-store-mode',
      DataLibraryStoreMode.LocalOnly,
    );
  });

  test('defaults the data library store mode to apiOnly', () => {
    renderBar({
      buttons: [button({ type: 'addToDataLibrary', label: 'Library' })],
    });
    expect(screen.getByTestId('addToDataLibrary')).toHaveAttribute(
      'data-store-mode',
      DataLibraryStoreMode.ApiOnly,
    );
  });

  describe('item data loading', () => {
    const idle = {
      data: undefined,
      isFetching: false,
      isLoading: false,
      isUninitialized: false,
      isSuccess: false,
      isError: false,
    };
    const loadedLoader: DiscoveryItemDataHook = ({ guid }) => ({
      ...idle,
      isSuccess: true,
      data: { name: `Loaded ${guid}` },
    });
    const loadingLoader: DiscoveryItemDataHook = () => ({
      ...idle,
      isLoading: true,
    });
    const failingLoader: DiscoveryItemDataHook = () => ({
      ...idle,
      isError: true,
    });
    const libraryButtons = [
      button({ type: 'addToDataLibrary', label: 'Library' }),
    ];

    test('passes the loaded item data to the buttons', () => {
      renderBar({
        buttons: libraryButtons,
        selectedResources: [{ guid: 'a', name: 'A' }],
        uidField: 'guid',
        itemLoader: loadedLoader,
      });
      const resources = JSON.parse(
        screen.getByTestId('addToDataLibrary').getAttribute('data-resources') ??
          '[]',
      );
      expect(resources).toEqual([{ guid: 'a', name: 'Loaded a' }]);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    test('shows a loading status and disables the buttons while loading', () => {
      renderBar({
        buttons: libraryButtons,
        selectedResources: [{ guid: 'a' }],
        uidField: 'guid',
        itemLoader: loadingLoader,
      });
      expect(screen.getByRole('status')).toHaveTextContent(
        'Loading study details',
      );
      expect(screen.getByTestId('addToDataLibrary')).toBeDisabled();
    });

    test('shows an error and uses the table data when loading fails', () => {
      renderBar({
        buttons: libraryButtons,
        selectedResources: [{ guid: 'a', name: 'A' }],
        uidField: 'guid',
        itemLoader: failingLoader,
      });
      expect(
        screen.getByText(/Details could not be loaded for 1 of the selected/),
      ).toBeInTheDocument();
      const library = screen.getByTestId('addToDataLibrary');
      expect(library).toBeEnabled();
      expect(
        JSON.parse(library.getAttribute('data-resources') ?? '[]'),
      ).toEqual([{ guid: 'a', name: 'A' }]);
    });

    test('uses the items loader to load all selected items', () => {
      const itemsLoader: DiscoveryItemsDataHook = ({ guids }) => ({
        data: guids.map((id) => ({ id, data: { name: `Loaded ${id}` } })),
        failures: [],
        isFetching: false,
        isLoading: false,
        isUninitialized: false,
        isSuccess: true,
        isError: false,
      });
      renderBar({
        buttons: libraryButtons,
        selectedResources: [{ guid: 'a' }, { guid: 'b' }],
        uidField: 'guid',
        itemsLoader,
      });
      const resources = JSON.parse(
        screen.getByTestId('addToDataLibrary').getAttribute('data-resources') ??
          '[]',
      );
      expect(resources).toEqual([
        { guid: 'a', name: 'Loaded a' },
        { guid: 'b', name: 'Loaded b' },
      ]);
    });

    test('shows the failures reported by the items loader', () => {
      const itemsLoader: DiscoveryItemsDataHook = () => ({
        data: [],
        failures: [{ id: 'a', status: 404 }],
        isFetching: false,
        isLoading: false,
        isUninitialized: false,
        isSuccess: true,
        isError: false,
      });
      renderBar({
        buttons: libraryButtons,
        selectedResources: [{ guid: 'a' }],
        uidField: 'guid',
        itemsLoader,
      });
      expect(
        screen.getByText(/Details could not be loaded for 1 of the selected/),
      ).toBeInTheDocument();
    });

    test('does not run the item loader without a uid field', () => {
      const loader = jest.fn(loadedLoader);
      renderBar({
        buttons: libraryButtons,
        selectedResources: [{ guid: 'a' }],
        itemLoader: loader,
      });
      expect(loader).not.toHaveBeenCalled();
    });

    test('does not load anything without an item loader', () => {
      renderBar({
        buttons: libraryButtons,
        selectedResources: [{ guid: 'a' }],
        uidField: 'guid',
      });
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.getByTestId('addToDataLibrary')).toBeEnabled();
    });
  });
});
