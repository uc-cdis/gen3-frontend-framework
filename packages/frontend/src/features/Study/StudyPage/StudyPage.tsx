import type { ReactElement } from 'react';
import React from 'react';
import type { JSONObject } from '@gen3/core';
import type { StudyPageConfig } from '../types';
import { Stack, Text } from '@mantine/core';
import { getStringValueFromJSONObject } from '../utils';

interface StudyPagePanelProps {
  readonly studyDetails: JSONObject;
  readonly studyPageConfig: StudyPageConfig;
}

const StudyPagePanel = ({
  studyDetails,
  studyPageConfig,
}: StudyPagePanelProps): ReactElement => {
  const headerText = getStringValueFromJSONObject(
    studyDetails,
    studyPageConfig.header?.field,
  );
  return (
    <Stack>
      <Text size="lg" fw={700} className="mb-4">
        {headerText}
      </Text>
    </Stack>
  );
};

export default StudyPagePanel;
