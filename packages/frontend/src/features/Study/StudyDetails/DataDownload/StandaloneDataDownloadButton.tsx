import React from 'react';
import { Button } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Icon } from '@iconify-icon/react';
import { useLazyGetDownloadQuery } from '@gen3/core';
import handleRedirectFromDiscoveryDetailsToLoginClick from './Utils/handleRedirectFromDiscoveryDetailsToLoginClick';

interface StandaloneDataDownloadButtonProps {
  readonly title: string;
  readonly guid: string;
  readonly studyUID: string;
  readonly isUserLoggedIn: boolean;
  readonly userHasAccessToDownload: boolean;
  readonly missingRequiredIdentityProviders: readonly string[];
}

const getDownloadErrorMessage = (error: unknown): string => {
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? error.status
      : undefined;
  if (status === 401 || status === 403) {
    return 'Unable to authorize this download. Please make sure you are logged in and have access to this file.';
  }
  if (status === 404) {
    return 'This file could not be found.';
  }
  return 'There was a problem preparing your download. Please try again later.';
};

const StandaloneDataDownloadButton = ({
  title,
  guid,
  studyUID,
  isUserLoggedIn,
  userHasAccessToDownload,
  missingRequiredIdentityProviders,
}: StandaloneDataDownloadButtonProps) => {
  const [getDownload, { isFetching }] = useLazyGetDownloadQuery();

  const onDownload = async () => {
    const result = await getDownload(guid);
    if (result.isError || !result.data?.url) {
      notifications.show({
        title: 'Download failed',
        color: 'red',
        message: getDownloadErrorMessage(result.error),
      });
      return;
    }
    // navigate (not fetch) so the browser streams large files straight to disk
    window.location.assign(result.data.url);
  };

  const loginNeeded =
    !isUserLoggedIn || missingRequiredIdentityProviders.length > 0;

  return (
    <div className="flex items-center gap-3 mt-3 pb-3 border-b border-gray-300">
      <div className="flex-1">{title}</div>
      {loginNeeded ? (
        <Button
          data-testid="login-to-download-file"
          onClick={() => {
            handleRedirectFromDiscoveryDetailsToLoginClick(studyUID);
          }}
          variant="outline"
          size="md"
        >
          Login to Download File
        </Button>
      ) : (
        <Button
          data-testid="download-file"
          onClick={onDownload}
          disabled={!guid || !userHasAccessToDownload}
          loading={isFetching}
          variant="outline"
          size="md"
          rightSection={
            <Icon icon="gen3:download" width="1.25rem" height="1.25rem" />
          }
        >
          Download File
        </Button>
      )}
      <hr />
    </div>
  );
};
export default StandaloneDataDownloadButton;
