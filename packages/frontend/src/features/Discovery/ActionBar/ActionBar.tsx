import React from 'react';
import type { ExportFromDiscoveryActions } from '../types';
import type { ExportActionButtonProps } from './types';
import DownloadManifestButton from './DownloadManifestButton';
import AddToDataLibrary from './AddToDataLibrary';
import { DataLibraryStoreMode } from '@gen3/core';
import { Text } from '@mantine/core';
import ExportToWorkspaceButton from './ExportToWorkspaceButton';
import DownloadAsZipButton from './DownloadAsZipButton';
import { LoginGate } from '../../../components/Login/LoginGate';

const createActionButton = ({
  buttonConfig,
  selectedResources,
  exportDataFields,
  verifyExternalLogins,
  dataLibraryStoreMode,
}: ExportActionButtonProps) => {
  return {
    zip: (
      <DownloadAsZipButton
        buttonConfig={buttonConfig}
        selectedResources={selectedResources}
        exportDataFields={exportDataFields}
        key={buttonConfig.type}
      />
    ),
    manifest: (
      <DownloadManifestButton
        buttonConfig={buttonConfig}
        selectedResources={selectedResources}
        exportDataFields={exportDataFields}
        key={buttonConfig.type}
      />
    ),
    addToDataLibrary: (
      <AddToDataLibrary
        buttonConfig={buttonConfig}
        selectedResources={selectedResources}
        exportDataFields={exportDataFields}
        key={buttonConfig.type}
        verifyExternalLogins={verifyExternalLogins}
        dataLibraryStoreMode={dataLibraryStoreMode}
      />
    ),
    exportToWorkspace: (
      <ExportToWorkspaceButton
        buttonConfig={buttonConfig}
        selectedResources={selectedResources}
        exportDataFields={exportDataFields}
        key={buttonConfig.type}
      />
    ),
  }[buttonConfig.type as string];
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
