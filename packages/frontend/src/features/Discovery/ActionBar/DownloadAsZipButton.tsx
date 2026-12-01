import React from 'react';
import DiscoveryActionButton from './DiscoveryActionButton';
import type { ExportActionButtonProps } from './types';
import { FiDownload as DownloadIcon } from 'react-icons/fi';
import { useIsAuthenticated } from '../../../lib/session/session';
import { getDisabledState } from './utils';

const DownloadAsZipButton = ({
  buttonConfig,
  selectedResources,
}: ExportActionButtonProps) => {
  const { isAuthenticated } = useIsAuthenticated();
  const { disabled, disabledReason } = getDisabledState(
    isAuthenticated,
    selectedResources.length,
    buttonConfig.requiresLogin ?? false,
    'zip',
  );
  const label = buttonConfig.label ?? 'Download Zip';
  const needsLogin = (buttonConfig.requiresLogin ?? false) && !isAuthenticated;

  return (
    <DiscoveryActionButton
      data-testid="download-zip-button"
      label={needsLogin ? `Login to ${label}` : label}
      icon={<DownloadIcon />}
      disabled={disabled}
      tooltip={disabledReason ?? buttonConfig.tooltip ?? 'Download Zip'}
      onClick={() => alert('Pending sower implementation')}
    />
  );
};

export default DownloadAsZipButton;
