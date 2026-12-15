import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { DataLibraryStoreMode } from '@gen3/core';
import ActionBar from './ActionBar';
import type {
  DiscoveryItemDataHook,
  ExportSelectionActionButton,
} from '../types';

const manifestButton = {
  type: 'manifest',
  label: 'Download Manifest',
  icon: 'gen3:download',
} as ExportSelectionActionButton;

const libraryButton = {
  type: 'addToDataLibrary',
  label: 'Add to List',
  tooltip: 'Add selections to list',
} as ExportSelectionActionButton;

const selectedResources = [
  {
    dataset_id: '1010',
    __manifest: [
      {
        file_name: 'teach.csv',
        file_size: 932272,
        object_id: 'dg.5555/03ed62aa',
      },
    ],
  },
  {
    dataset_id: '1011',
    __manifest: [
      {
        file_name: 'tutorial.zip',
        file_size: 94535,
        object_id: 'dg.5555/0c8df5e3',
      },
    ],
  },
];

const idleItemResponse = {
  data: undefined,
  isFetching: false,
  isLoading: false,
  isUninitialized: false,
  isSuccess: false,
  isError: false,
};
const loadingItemLoader: DiscoveryItemDataHook = () => ({
  ...idleItemResponse,
  isLoading: true,
});
const failingItemLoader: DiscoveryItemDataHook = () => ({
  ...idleItemResponse,
  isError: true,
});

const meta = {
  component: ActionBar,
  decorators: [
    (Story) => (
      <div className="bg-base-lighter p-4 h-48">
        <Story />
      </div>
    ),
  ],
  args: {
    buttons: [manifestButton, libraryButton],
    selectedResources: [],
    exportDataFields: {
      dataObjectField: '__manifest',
      datasetIdField: 'dataset_id',
      dataObjectIdField: 'object_id',
    },
    dataLibraryStoreMode: DataLibraryStoreMode.LocalOnly,
  },
} satisfies Meta<typeof ActionBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NothingSelected: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('toolbar')).toBeInTheDocument();
    await expect(canvas.getByText('No resources selected')).toBeVisible();
  },
};

export const WithSelection: Story = {
  args: { selectedResources },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('2 selected')).toBeVisible();
  },
};

export const RepeatedButtonType: Story = {
  args: {
    selectedResources,
    buttons: [
      manifestButton,
      { ...manifestButton, label: 'Download Manifest (copy)' },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button')).toHaveLength(2);
  },
};

export const UnsupportedTypeSkipped: Story = {
  args: {
    selectedResources,
    buttons: [
      { type: 'download', label: 'Not shown' } as ExportSelectionActionButton,
      manifestButton,
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Not shown')).not.toBeInTheDocument();
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
  },
};

export const LoadingItemDetails: Story = {
  args: {
    selectedResources,
    uidField: 'dataset_id',
    itemLoader: loadingItemLoader,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Loading study details',
    );
    await expect(
      canvas.getByRole('button', { name: /Download Manifest/ }),
    ).toBeDisabled();
  },
};

export const ItemDetailsFailed: Story = {
  args: {
    selectedResources,
    uidField: 'dataset_id',
    itemLoader: failingItemLoader,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/Details could not be loaded for 2 of the selected/),
    ).toBeVisible();
  },
};
