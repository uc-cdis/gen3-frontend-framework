import { toString } from 'lodash';
import {
  type CoreState,
  type JSONObject,
  selectUserDetails,
  useCoreSelector,
} from '@gen3/core';
import { useDiscoveryContext } from '../../../../Discovery/DiscoveryProvider';
import { AccessLevel } from '../../../../../utils';
import GetMissingRequiredIdentityProviders from './GetMissingRequiredIdentityProviders';

const ACCESSIBLE_FIELD_NAME = '__accessible';

export interface StudyDownloadAccess {
  studyUID: string;
  isUserLoggedIn: boolean;
  userHasAccessToDownload: boolean;
  /** Logged out, but the authz mapping of anonymous users gives access to the study. */
  hasAnonymousAccess: boolean;
  missingRequiredIdentityProviders: string[];
}

export const useStudyDownloadAccess = (
  data: JSONObject,
): StudyDownloadAccess => {
  const { discoveryConfig } = useDiscoveryContext();
  const userInfo = useCoreSelector((state: CoreState) =>
    selectUserDetails(state),
  );

  const uidField = discoveryConfig.minimalFieldMapping.uid;
  const studyUID = uidField ? toString(data[uidField] ?? '') : '';

  // if auth is enabled, check if the user has access to this study
  let userHasAccessToDownload = true;
  if (discoveryConfig.features.authorization.enabled) {
    userHasAccessToDownload =
      data[ACCESSIBLE_FIELD_NAME] === AccessLevel.ACCESSIBLE;
  }

  return {
    studyUID,
    isUserLoggedIn: Boolean(userInfo.active),
    userHasAccessToDownload,
    // without authorization the access is unknown, not anonymous
    hasAnonymousAccess:
      !userInfo.active &&
      Boolean(discoveryConfig.features.authorization.enabled) &&
      userHasAccessToDownload,
    missingRequiredIdentityProviders: GetMissingRequiredIdentityProviders(
      [data],
      userInfo.idp,
    ),
  };
};
