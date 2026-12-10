import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, within } from 'storybook/test';
import StudyDetailsPanel from './StudyDetailsPanel';
import type { JSONObject } from '@gen3/core';
import type { StudyDetailView } from '../types';
import {
  discoveryConfigTestTags,
  testData,
  testStudyConfig,
} from './StudyDetailsPanelTestData';
import type { DiscoveryIndexConfig } from '../../Discovery/types';
import DiscoveryProvider from '../../Discovery/DiscoveryProvider';
import { AccessLevel } from '../../../utils';

const meta = {
  component: StudyDetailsPanel,
  decorators: [
    (Story) => {
      const [selectedAccessLevels, setSelectedAccessLevels] = useState<
        number[]
      >([]);

      return (
        <DiscoveryProvider
          discoveryConfig={
            discoveryConfigTestTags as unknown as DiscoveryIndexConfig
          }
          selectedTags={{}}
          setSelectedTags={() => {}}
          selectedAccessLevels={selectedAccessLevels}
          setSelectedAccessLevels={setSelectedAccessLevels}
          enabledAccessLevels={
            new Set([
              AccessLevel.ACCESSIBLE,
              AccessLevel.UNACCESSIBLE,
              AccessLevel.WAITING,
            ])
          }
        >
          <div>
            <Story />
          </div>
        </DiscoveryProvider>
      );
    },
  ],
  parameters: { deepControls: { enabled: true } },
} satisfies Meta<typeof StudyDetailsPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    data: testData as unknown as JSONObject,
    studyConfig: testStudyConfig as unknown as StudyDetailView,
  },
};

export const DataTab: Story = {
  ...Default,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Data' }));
    await expect(
      await canvas.findByText(/Download All Files/),
    ).toBeInTheDocument();
  },
};
