import React from 'react';
import type { ExportFromDiscoveryActions } from '../types';
import type { ExportActionButtonProps } from './types';
import DownloadManifestButton from './DownloadManifestButton';
import AddToDataLibrary from './AddToDataLibrary';
import { DataLibraryStoreMode } from '@gen3/core';
import { Text } from '@mantine/core';
import ExportToWorkspaceButton from './ExportToWorkspaceButton';
import { LoginGate } from '../../../components/Login/LoginGate';
import DownloadAllAsZipButton from './DownloadAsZipButton';

const createActionButton = ({
  buttonConfig,
  selectedResources,
  exportDataFields,
  verifyExternalLogins,
  dataLibraryStoreMode,
}: ExportActionButtonProps) => {
  const key = buttonConfig.type;
  switch (buttonConfig.type) {
    case 'manifest':
      return (
        <DownloadManifestButton
          buttonConfig={buttonConfig}
          selectedResources={selectedResources}
          exportDataFields={exportDataFields}
          key={key}
        />
      );
    case 'addToDataLibrary':
      return (
        <AddToDataLibrary
          buttonConfig={buttonConfig}
          selectedResources={selectedResources}
          exportDataFields={exportDataFields}
          key={key}
          verifyExternalLogins={verifyExternalLogins}
          dataLibraryStoreMode={dataLibraryStoreMode}
        />
      );
    case 'exportToWorkspace':
      return (
        <ExportToWorkspaceButton
          buttonConfig={buttonConfig}
          selectedResources={selectedResources}
          exportDataFields={exportDataFields}
          key={key}
        />
      );
    case 'zip':
      return (
        <DownloadAllAsZipButton
          buttonConfig={buttonConfig}
          selectedResources={selectedResources}
          exportDataFields={exportDataFields}
          key={key}
        />
      );
    default:
      return undefined;
  }
};

interface ActionBarProps extends ExportFromDiscoveryActions {
  selectedResources: Array<Record<string, unknown>>;
}

const ActionBar: React.FC<ActionBarProps> = ({
  buttons,
  selectedResources,
  exportDataFields,
  verifyExternalLogins,
  dataLibraryStoreMode = DataLibraryStoreMode.ApiOnly,
}) => {
  console.log('ActionBar', selectedResources);
  return (
    <div className="flex items-center justify-end py-1 px-2 mb-1 w-full gap-x-1.5 ">
      <Text fw={600}>
        {selectedResources.length === 0
          ? 'No resources selected'
          : `${selectedResources.length} selected`}
      </Text>
      {buttons.map((button) => {
        const btn = createActionButton({
          buttonConfig: button,
          selectedResources,
          exportDataFields,
          verifyExternalLogins,
          dataLibraryStoreMode,
        });

        if (button.enableRedirectToLogin) {
          return <LoginGate key={button.label}>{btn}</LoginGate>;
        } else return btn;
      })}
    </div>
  );
};

export default ActionBar;
