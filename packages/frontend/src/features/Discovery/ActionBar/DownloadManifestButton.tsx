import React from 'react';
import DiscoveryActionButton from './DiscoveryActionButton';
import FileSaver from 'file-saver';
import type { ExportActionButtonProps, ExportActionProps } from './types';
import { notifications } from '@mantine/notifications';
import { useIsAuthenticated } from '../../../lib/session/session';
import { combineManifests, getDisabledState } from './utils';
import { Icon } from '@iconify-icon/react';
import generateFilenameWithoutPrefix from '../../../utils/generateFilenameWithoutPrefix';

const handleDownloadManifestClick = <
  T extends Record<string, unknown> = Record<string, unknown>,
>({
  exportDataFields,
  selectedResources,
}: ExportActionProps<T>) => {
  const { dataObjectField, datasetIdField } = exportDataFields;
  if (!dataObjectField) {
    notifications.show({
      title: 'Error notification',
      message:
        'Missing required configuration field `config.features.export.manifestFieldName',
    });
    return;
  }

  // combine manifests from all selected studies
  const manifest = combineManifests<T>(selectedResources, dataObjectField);

  // download the manifest
  if (manifest.length === 0) {
    notifications.show({
      title: 'Export warning',
      message:
        'None of the selected studies have any data objects. Please select a different study or select a different data object field.',
    });
    return;
  }

  const datasetId = selectedResources[0]?.[datasetIdField];

  const filename = generateFilenameWithoutPrefix(
    'manifest',
    typeof datasetId === 'string' ? datasetId : undefined,
  );

  const blob = new Blob([JSON.stringify(manifest, null, 2)], {
    type: 'text/json',
  });
  FileSaver.saveAs(blob, `${filename}.json`);
};

const DownloadManifestButton = ({
  buttonConfig,
  selectedResources,
  exportDataFields,
}: ExportActionButtonProps) => {
  const { isAuthenticated } = useIsAuthenticated();
  const { disabled, disabledReason } = getDisabledState(
    isAuthenticated,
    selectedResources.length,
    buttonConfig.requiresLogin ?? false,
    'manifest',
  );
  const label = buttonConfig.label ?? 'Download Manifest';
  const needsLogin = (buttonConfig.requiresLogin ?? false) && !isAuthenticated;

  return (
    <DiscoveryActionButton
      data-testid="download-manifest-button"
      label={needsLogin ? `Login to ${label}` : label}
      icon={<Icon icon="gen3:download" width="1.25rem" height="1.25rem" />}
      disabled={disabled}
      tooltipText={
        disabledReason ??
        buttonConfig.tooltip ??
        'Download Manifest of selected studies'
      }
      onClick={() => {
        handleDownloadManifestClick({
          selectedResources: selectedResources,
          exportDataFields: exportDataFields,
        });
      }}
    />
  );
};

export default DownloadManifestButton;
