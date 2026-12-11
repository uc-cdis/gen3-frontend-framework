import type { ReactElement } from 'react';
import React from 'react';
import { Tabs, Text } from '@mantine/core';
import type { JSONObject } from '@gen3/core';
import type { StudyDetailView } from '../types';
import StudyGroupPanel from './StudyGroupPanel';
import { JSONPath } from 'jsonpath-plus';

interface StudyDetailsPanelProps {
  readonly data: JSONObject;
  readonly studyConfig: StudyDetailView;
}

const StudyDetailsPanel = ({
  data,
  studyConfig,
}: StudyDetailsPanelProps): ReactElement => {
  const headerText = JSONPath({
    json: data,
    path: studyConfig?.headerField ?? '',
  });
  const subHeaderText = JSONPath({
    json: data,
    path: studyConfig?.subHeaderField ?? '',
  });

  console.log('Study details panel', data);
  return (
    <div>
      <Text size="lg" fw={700} className="mb-4">
        {headerText}
      </Text>
      <Text size="sm" className="mb-4">
        {subHeaderText}
      </Text>
      <Tabs defaultValue={studyConfig?.tabs?.[0]?.tabName}>
        <Tabs.List>
          {studyConfig?.tabs.map((tab) => {
            return (
              <Tabs.Tab value={tab.tabName} key={`${tab.tabName}-details-tab`}>
                {tab.tabName}
              </Tabs.Tab>
            );
          })}
        </Tabs.List>
        {studyConfig?.tabs.map((tab) => {
          return (
            <Tabs.Panel
              value={tab.tabName}
              key={`${tab.tabName}-details-tab-panel`}
            >
              <StudyGroupPanel data={data} groups={tab.groups} />
            </Tabs.Panel>
          );
        })}
      </Tabs>
    </div>
  );
};

export default StudyDetailsPanel;
