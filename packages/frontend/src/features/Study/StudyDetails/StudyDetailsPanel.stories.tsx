import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import StudyDetailsPanel from './StudyDetailsPanel';
import { GEN3_FENCE_API, type JSONObject } from '@gen3/core';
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

export const LoggedIn: Story = {
  args: {
    data: {
      ...testData,
      variable_level_metadata: {
        data_dictionaries: { example_dictionary: 'HDPDD00001' },
        common_data_elements: {
          '5086 Brief Pain Inventory (BPI)': 'HDPCDE5086',
        },
      },
      __manifest: [
        {
          md5sum: 'a',
          file_size: 535337,
          file_name: 'File Name 1.pdf',
          commons_url: 'externaldata.healdata.org',
          object_id: '1',
        },
        {
          md5sum: 'b',
          file_size: 419168,
          file_name: 'File Name 2.pdf',
          commons_url: 'externaldata.healdata.org',
          object_id: '2',
        },
      ],
    } as unknown as JSONObject,
    studyConfig: testStudyConfig as unknown as StudyDetailView,
  },
  parameters: {
    msw: {
      handlers: [
        http.get(`${GEN3_FENCE_API}/user`, () =>
          HttpResponse.json({
            username: 'test.user@example.org',
            active: true,
          }),
        ),
      ],
    },
  },
};
