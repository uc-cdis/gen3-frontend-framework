import React, { useMemo, useState } from 'react';
import { Button } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useDiscoveryContext } from '../../../../Discovery/DiscoveryProvider';
import {
  downloadVariableMetadata,
  getVariableMetadataRecords,
} from '../Utils/downloadVariableMetadata';
import { downloadJsonFile } from '../Utils/downloadJsonFile';
import { generateDownloadFilename } from '../Utils/generateDownloadFilename';
import { toString } from 'lodash';
import { JSONPath } from 'jsonpath-plus';
import {
  type CoreState,
  type ExportDatasetFields,
  type JSONObject,
  selectUserDetails,
  useCoreSelector,
} from '@gen3/core';
import GetMissingRequiredIdentityProviders from '../Utils/GetMissingRequiredIdentityProviders';
import downloadManifestClick from '../Utils/downloadManifest';
import ConditionalPopover from './ConditionalPopover';
import isManifestDataMissing from '../Utils/isManifestDataMissing';
import handleRedirectFromDiscoveryDetailsToLoginClick from '../Utils/handleRedirectFromDiscoveryDetailsToLoginClick';
import { AccessLevel } from '../../../../../utils';
import DownloadAllAsZipButton from '../../../../Discovery/ActionBar/DownloadAsZipButton';
import type { ZipExportActionButton } from '../../../../Discovery/types';

export interface DownloadButtonsRowProps {
  readonly data: JSONObject;
  /**
   * JSONPath of the field holding the files of the list this row belongs to: Download All Files
   * zips these and Download Manifest lists them. Defaults to exportToWorkspace.manifestFieldName.
   */
  readonly dataObjectField?: string;
  /** Show the Download All Files button (or its Login to variant); default true. */
  readonly enableDownloadAllFiles?: boolean;
}
const DownloadButtonsRow = ({
  data,
  dataObjectField,
  enableDownloadAllFiles = true,
}: DownloadButtonsRowProps) => {
  const { discoveryConfig } = useDiscoveryContext();
  const uidField = discoveryConfig.minimalFieldMapping.uid;
  const studyUID = uidField ? toString(data[uidField] ?? '') : '';

  /* Variable Metadata Logic */
  const variableMetadataFieldName = discoveryConfig.variableMetadataFieldName;
  const showDownloadVariableMetadataButton = Boolean(
    variableMetadataFieldName &&
    discoveryConfig.exportToWorkspace?.enableDownloadVariableMetadata,
  );
  const studyName = (
    data.study_metadata as
      { minimal_info?: { study_name?: string } } | undefined
  )?.minimal_info?.study_name;
  const variableMetadataRecords = useMemo(
    () => getVariableMetadataRecords(data, variableMetadataFieldName),
    [data, variableMetadataFieldName],
  );
  const [downloadingVariableMetadata, setDownloadingVariableMetadata] =
    useState(false);

  const onDownloadVariableLevelMetadata = async () => {
    if (!variableMetadataRecords) return;
    setDownloadingVariableMetadata(true);
    try {
      await downloadVariableMetadata(
        variableMetadataRecords,
        studyUID,
        studyName,
      );
    } catch (error) {
      console.error('Variable-level metadata download failed:', error);
      notifications.show({
        title: 'Download failed',
        color: 'red',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to download variable-level metadata. Please try again later.',
      });
    } finally {
      setDownloadingVariableMetadata(false);
    }
  };

  /* Download Manifest Logic */
  const noData = data.length === 0;
  const accessibleFieldName = '__accessible';
  let userHasAccessToDownload = true;
  // if auth is enabled, check if user have access to this study
  if (discoveryConfig.features.authorization.enabled) {
    userHasAccessToDownload =
      data[accessibleFieldName] === AccessLevel.ACCESSIBLE;
  }
  const showDownloadManifestButton =
    discoveryConfig.exportToWorkspace?.enableDownloadManifest;
  const manifestFieldName =
    discoveryConfig.exportToWorkspace?.manifestFieldName;
  const userInfo = useCoreSelector((state: CoreState) =>
    selectUserDetails(state),
  );
  const isUserLoggedIn = userInfo.active;
  const missingRequiredIdentityProviders = GetMissingRequiredIdentityProviders(
    [data],
    userInfo.idp,
  );
  const isHEALLoginNeeded = Boolean(missingRequiredIdentityProviders.length);
  const downloadManifestButtonText =
    discoveryConfig.exportToWorkspace?.downloadManifestButtonText ||
    'Download Manifest';

  /* Download Study level Metadata Logic */
  const studyMetadataFieldName =
    discoveryConfig.exportToWorkspace?.studyMetadataFieldName;
  const studyMetadata = studyMetadataFieldName
    ? data[studyMetadataFieldName]
    : undefined;
  const showDownloadStudyLevelMetadataButton = Boolean(
    discoveryConfig.exportToWorkspace?.enableDownloadStudyMetadata &&
    studyMetadata,
  );
  const onDownloadStudyLevelMetadata = () => {
    if (!studyMetadata) return;
    downloadJsonFile(
      `${generateDownloadFilename('metadata', studyUID)}.json`,
      studyMetadata,
    );
  };
  /* The list's files (by default the study's manifest): Download All Files zips them, Download Manifest lists them */
  const allFilesField = dataObjectField || manifestFieldName;
  // both read the files by key: put the files at the list's JSONPath under that key
  const listResource = useMemo(() => {
    if (!dataObjectField) return data;
    const [files] = JSONPath({ json: data, path: dataObjectField });
    return { ...data, [dataObjectField]: files ?? null } as JSONObject;
  }, [data, dataObjectField]);
  const zipExportDataFields: ExportDatasetFields | undefined =
    allFilesField && uidField
      ? {
          dataObjectField: allFilesField,
          datasetIdField: uidField,
          dataObjectIdField: 'object_id',
        }
      : undefined;
  const downloadAllFilesManifestMissing = zipExportDataFields
    ? isManifestDataMissing(listResource, zipExportDataFields.dataObjectField)
    : true;
  const downloadAllFilesButtonConfig: ZipExportActionButton = {
    type: 'zip',
    label: 'Download All Files',
    disabled: downloadAllFilesManifestMissing || !userHasAccessToDownload,
  };
  const zipSelectedResources = useMemo(() => [listResource], [listResource]);
  // placeholder, only read by the manifest and login buttons below
  const [downloadStatus] = useState({ inProgress: false });

  // Download All Files: its Login to variant when logged out, the zip button when it can export
  const showDownloadAllFilesButton =
    enableDownloadAllFiles &&
    (!isUserLoggedIn || isHEALLoginNeeded || Boolean(zipExportDataFields));
  // leave out the row, with its margins, when none of its buttons are shown
  if (
    !showDownloadVariableMetadataButton &&
    !showDownloadStudyLevelMetadataButton &&
    !showDownloadManifestButton &&
    !showDownloadAllFilesButton
  ) {
    return null;
  }

  return (
    <div
      className="flex flex-wrap gap-3 mt-3 mb-5"
      data-testid="download-buttons-row"
    >
      {showDownloadVariableMetadataButton && (
        <Button
          onClick={onDownloadVariableLevelMetadata}
          variant="outline"
          size="sm"
          disabled={!variableMetadataRecords}
          loading={downloadingVariableMetadata}
          data-testid="download-variable-level-metadata"
        >
          Download
          <br />
          Variable-Level Metadata
        </Button>
      )}
      {showDownloadStudyLevelMetadataButton && (
        <Button
          onClick={onDownloadStudyLevelMetadata}
          variant="outline"
          size="sm"
          disabled={downloadingVariableMetadata}
          data-testid="download-study-level-metadata"
        >
          Download
          <br />
          Study-Level Metadata
        </Button>
      )}
      {Boolean(showDownloadManifestButton) && (
        <>
          {isUserLoggedIn && !isHEALLoginNeeded && (
            <>
              <ConditionalPopover
                noData={noData}
                userHasAccessToDownload={userHasAccessToDownload}
                missingRequiredIdentityProviders={
                  missingRequiredIdentityProviders
                }
              >
                <Button
                  className="discovery-action-bar-button"
                  data-testid="download-manifest"
                  variant="outline"
                  size="sm"
                  disabled={
                    isManifestDataMissing(
                      listResource,
                      String(allFilesField),
                    ) ||
                    noData ||
                    downloadStatus.inProgress ||
                    !userHasAccessToDownload
                  }
                  onClick={() => {
                    downloadManifestClick(
                      discoveryConfig,
                      listResource,
                      missingRequiredIdentityProviders,
                      allFilesField,
                    );
                  }}
                >
                  {downloadManifestButtonText}
                </Button>
              </ConditionalPopover>
            </>
          )}
          {(!isUserLoggedIn || isHEALLoginNeeded) && (
            <>
              <ConditionalPopover
                noData={noData}
                userHasAccessToDownload={userHasAccessToDownload}
                missingRequiredIdentityProviders={
                  missingRequiredIdentityProviders
                }
              >
                <Button
                  className="discovery-action-bar-button"
                  data-testid="login-to-download-manifest"
                  variant="outline"
                  size="sm"
                  disabled={Boolean(noData) || downloadStatus.inProgress}
                  onClick={() => {
                    handleRedirectFromDiscoveryDetailsToLoginClick(studyUID);
                  }}
                >
                  Login to
                  <br /> {downloadManifestButtonText}
                </Button>
              </ConditionalPopover>
            </>
          )}
        </>
      )}
      {!showDownloadAllFilesButton ? null : isUserLoggedIn &&
        !isHEALLoginNeeded ? (
        zipExportDataFields && (
          <ConditionalPopover
            noData={downloadAllFilesManifestMissing}
            userHasAccessToDownload={userHasAccessToDownload}
            missingRequiredIdentityProviders={missingRequiredIdentityProviders}
          >
            <DownloadAllAsZipButton
              buttonConfig={downloadAllFilesButtonConfig}
              selectedResources={zipSelectedResources}
              exportDataFields={zipExportDataFields}
              variant="outline"
              size="sm"
            />
          </ConditionalPopover>
        )
      ) : (
        <ConditionalPopover
          noData={noData}
          userHasAccessToDownload={userHasAccessToDownload}
          missingRequiredIdentityProviders={missingRequiredIdentityProviders}
        >
          <Button
            className="discovery-action-bar-button"
            data-testid="login-to-download-all-files"
            variant="outline"
            size="sm"
            disabled={Boolean(noData) || downloadStatus.inProgress}
            onClick={() => {
              handleRedirectFromDiscoveryDetailsToLoginClick(studyUID);
            }}
          >
            Login to
            <br /> Download All Files
          </Button>
        </ConditionalPopover>
      )}
    </div>
  );
};
export default DownloadButtonsRow;
