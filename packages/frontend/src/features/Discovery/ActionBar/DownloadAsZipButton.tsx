import React from 'react';
import type { ButtonProps } from '@mantine/core';
import type { ExportActionButtonProps } from './types';
import type { ExportSelectionActionButton } from '../types';
import SubmitSowerJobButton from '../../Sower/actions/SubmitSowerJobButton';
import generateFilenameWithoutPrefix from '../../../utils/generateFilenameWithoutPrefix';
import { getDisabledState, processZipFileMetadata } from './utils';
import { useIsAuthenticated } from '../../../lib/session/session';
import { Icon } from '@iconify-icon/react';

const DownloadAllAsZipButton = ({
  buttonConfig,
  selectedResources,
  exportDataFields,
  size,
  variant,
}: ExportActionButtonProps<
  Record<string, unknown>,
  Extract<ExportSelectionActionButton, { type: 'zip' }>
> &
  Pick<ButtonProps, 'size' | 'variant'>) => {
  const { dataObjectField, datasetIdField } = exportDataFields;
  const { isAuthenticated } = useIsAuthenticated();
  const { disabled, disabledReason } = getDisabledState(
    isAuthenticated,
    selectedResources.length,
    buttonConfig.requiresLogin ?? false,
    'zip',
  );

  const fileMetadata = processZipFileMetadata(
    datasetIdField,
    dataObjectField,
    'all_files',
    selectedResources,
  );
  let zipFilename;
  if (Object.keys(fileMetadata).length === 1) {
    zipFilename = generateFilenameWithoutPrefix(
      'all_files',
      Object.keys(fileMetadata)[0],
    );
  } else {
    zipFilename = generateFilenameWithoutPrefix('all_files');
  }

  return (
    <SubmitSowerJobButton
      data-testid="download-zip-button"
      label={buttonConfig.label ?? 'Export Zip'}
      rightSection={
        <Icon icon="gen3:download" width="1.25rem" height="1.25rem" />
      }
      tooltipText={
        disabledReason ??
        buttonConfig.tooltip ??
        'Directly download data (up to 250Mb) from selected studies'
      }
      disabled={disabled || buttonConfig.disabled}
      size={size}
      variant={variant}
      actions={{
        jobAction: {
          name: 'export-files-to-zip', // sower job name
          parameters: {
            zipFilename: `${zipFilename}.zip`,
            fileMetadata,
          },
        },
        outputAction: {
          name: 'showSowerJobComplete',
          parameters: buttonConfig.params?.output,
        },
      }}
    />
  );
};

export default DownloadAllAsZipButton;
