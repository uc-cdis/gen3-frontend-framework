import type {
  AuthzMapping,
  JSONObject,
  ResourceAuthzMapping,
} from '@gen3/core';
import type { DiscoveryIndexConfig } from '../types';
import { addCommonsToTags, processAuthorizations } from './utils';

export interface PrepareStudiesOptions {
  discoveryConfig?: DiscoveryIndexConfig;
  authMapping: AuthzMapping;
  meshAuthzMapping: ResourceAuthzMapping;
  /** add the study's commons to its tags (default true) */
  addCommons?: boolean;
}

/**
 * Per-study processing shared by every Discovery loader, for the whole list
 * or a single item (pass `[item]`): adds the commons tag and, when
 * authorization is enabled, stamps each study with its access level.
 * Returns new objects; the input (possibly frozen RTK Query data) is untouched.
 */
export const prepareStudies = (
  studies: Array<JSONObject>,
  {
    discoveryConfig,
    authMapping,
    meshAuthzMapping,
    addCommons = true,
  }: PrepareStudiesOptions,
): Array<JSONObject> => {
  const withCommons = addCommons ? studies.map(addCommonsToTags) : studies;
  if (discoveryConfig?.features?.authorization?.enabled) {
    return processAuthorizations(
      withCommons,
      discoveryConfig,
      { default: authMapping },
      meshAuthzMapping,
    );
  }
  return withCommons;
};
