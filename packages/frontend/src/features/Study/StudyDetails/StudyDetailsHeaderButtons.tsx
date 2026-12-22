import React, { useMemo } from 'react';
import { Button, CopyButton } from '@mantine/core';
import { MdKeyboardDoubleArrowLeft as BackIcon } from 'react-icons/md';
import { FiLogIn as LoginIcon } from 'react-icons/fi';
import type { CoreState, UserProfile } from '@gen3/core';
import {
  selectAuthzMappingData,
  selectUserDetails,
  useCoreSelector,
  useGetAuthzMappingsQuery,
  userHasMethodForServiceOnResource,
} from '@gen3/core';
import { useDiscoveryContext } from '../../Discovery/DiscoveryProvider';
import { useRouter } from 'next/router';
import { useStudyContext } from '../StudyProvider';
import { toString } from 'lodash';
import { Icon } from '@iconify-icon/react';

interface StudyDetailsHeaderButtonsProps {
  onClose: () => void;
  permalink: string;
}

const StudyDetailsHeaderButtons: React.FC<StudyDetailsHeaderButtonsProps> = ({
  onClose,
  permalink,
}) => {
  type ActiveUser = Partial<UserProfile> & { active: boolean };
  const userInfo = useCoreSelector(
    (state: CoreState) => selectUserDetails(state) as ActiveUser,
  );
  const requiresLogin = !userInfo.active;
  const { discoveryConfig: config } = useDiscoveryContext();
  const router = useRouter();
  const index = config.minimalFieldMapping.uid;
  const { studyDetails } = useStudyContext();
  const studyUID = toString(studyDetails[index]);
  const studyName = studyDetails.study_metadata?.minimal_info?.study_name;
  const studyRegistrationAuthZ = studyDetails.registration_authz;
  const studyProjectNumber = studyDetails.project_number;
  const showSubmitButton = config.detailView?.showSubmitButton;

  const { isLoading: authzLoading } = useGetAuthzMappingsQuery();

  const userAuthMapping = useCoreSelector((state: CoreState) =>
    selectAuthzMappingData(state),
  );

  const userHasStudyRegistrationAccess = userHasMethodForServiceOnResource(
    'access',
    'study_registration',
    toString(studyRegistrationAuthZ),
    userAuthMapping,
  );

  const isStudyRegistered = studyDetails.is_registered;

  // Study is not yet registered — show register/request-access/login button
  const showStudyRegistrationButton =
    showSubmitButton && isStudyRegistered === false;

  // Study is registered — show appropriate VLMD submission button based on auth state
  const showSubmitVLMDButton =
    showSubmitButton &&
    isStudyRegistered &&
    !requiresLogin &&
    !authzLoading &&
    userHasStudyRegistrationAccess;

  const showRequestVLMDAccessButton =
    showSubmitButton &&
    isStudyRegistered &&
    !requiresLogin &&
    !authzLoading &&
    !userHasStudyRegistrationAccess;

  const showLoginToSubmitVLMDButton =
    showSubmitButton && isStudyRegistered && requiresLogin;

  const variableMetadataFieldName = config.variableMetadataFieldName;
  const variableMetadata = variableMetadataFieldName
    ? (studyDetails[variableMetadataFieldName] as
        Record<string, unknown> | undefined)
    : undefined;

  const studyNavQuery = {
    studyUID,
    studyName,
    studyRegistrationAuthZ: toString(studyRegistrationAuthZ),
    studyProjectNumber,
  };

  const handleStudyRegistrationClick = () => {
    if (requiresLogin) {
      void router.push('/Login');
    } else if (userHasStudyRegistrationAccess) {
      void router.push(
        { pathname: '/study-reg', query: studyNavQuery },
        '/study-reg',
      );
    } else {
      void router.push(
        { pathname: '/study-reg/request-access', query: studyNavQuery },
        '/study-reg/request-access',
      );
    }
  };

  const handleSubmitVLMDClick = () => {
    const existingDDNames = Object.keys(
      (variableMetadata?.data_dictionaries as Record<string, unknown>) || {},
    ).join(',');
    const existingCDENames = Object.keys(
      (variableMetadata?.common_data_elements as Record<string, unknown>) || {},
    ).join(',');
    const disableCDESubmissionForm = String(
      Boolean(studyDetails.use_cde_from_redcap),
    );
    void router.push(
      {
        pathname: '/vlmd-submission',
        query: {
          ...studyNavQuery,
          existingDDNames,
          existingCDENames,
          disableCDESubmissionForm,
        },
      },
      '/vlmd-submission',
    );
  };

  const handleRequestVLMDAccessClick = () => {
    void router.push(
      { pathname: '/vlmd-submission/request-access', query: studyNavQuery },
      '/vlmd-submission/request-access',
    );
  };

  const studyRegistrationButtonText = useMemo(() => {
    // TODO: replace with custom messages
    if (requiresLogin) return 'Login to Register This Study';
    if (userHasStudyRegistrationAccess) return 'Register This Study';
    return 'Request Access to Register This Study';
  }, [requiresLogin, userHasStudyRegistrationAccess]);

  return (
    <>
      <Button leftSection={<BackIcon />} onClick={onClose} variant="outline">
        Back
      </Button>
      {showStudyRegistrationButton && (
        <Button
          test-id="study-registration-button"
          leftSection={<LoginIcon size={14} />}
          variant="subtle"
          color="black"
          size="sm"
          onClick={handleStudyRegistrationClick}
        >
          {studyRegistrationButtonText}
        </Button>
      )}
      {showSubmitVLMDButton && (
        <Button
          test-id="submit-vlmd-button"
          leftSection={<LoginIcon size={14} />}
          variant="subtle"
          color="black"
          size="sm"
          onClick={handleSubmitVLMDClick}
        >
          Submit Variable-level Metadata
        </Button>
      )}
      {showRequestVLMDAccessButton && (
        <Button
          test-id="request-vlmd-access-button"
          leftSection={<LoginIcon size={14} />}
          variant="subtle"
          color="black"
          size="sm"
          onClick={handleRequestVLMDAccessClick}
        >
          Request Access to Submit Variable-level Metadata
        </Button>
      )}
      {showLoginToSubmitVLMDButton && (
        <Button
          test-id="login-to-submit-vlmd-button"
          leftSection={<LoginIcon size={14} />}
          variant="subtle"
          color="black"
          size="sm"
          onClick={() => void router.push('/Login')}
        >
          Login to Submit Variable-level Metadata
        </Button>
      )}
      <CopyButton value={permalink}>
        {({ copied, copy }) => (
          <Button
            test-id="copy-permalink-button"
            variant="subtle"
            size="sm"
            color={copied ? 'primary.4' : 'secondary.4'}
            onClick={copy}
            leftSection={
              <Icon
                icon="gen3:link"
                width={16}
                height={16}
                className={copied ? 'text-primary.5' : 'secondary.4'}
              />
            }
          >
            {copied ? 'Copied Permalink' : 'Permalink'}
          </Button>
        )}
      </CopyButton>
    </>
  );
};
export default StudyDetailsHeaderButtons;
