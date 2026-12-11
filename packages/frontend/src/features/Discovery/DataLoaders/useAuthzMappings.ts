import type { CoreState, ResourceAuthzMapping } from '@gen3/core';
import {
  selectAuthzMappingData,
  selectMeshAuthzMapping,
  useCoreSelector,
} from '@gen3/core';
import type { DiscoveryIndexConfig } from '../types';

const EMPTY_MESH_AUTHZ: ResourceAuthzMapping = {};

/**
 * Reads the user's authz mapping and, for mesh commons, the per-commons
 * mapping from the store (both are fetched once at app level).
 * Non-mesh commons are resolved right away; mesh commons wait for the mesh
 * mapping to load, and a failure sets isError.
 */
export const useAuthzMappings = (discoveryConfig?: DiscoveryIndexConfig) => {
  const authMapping = useCoreSelector((state: CoreState) =>
    selectAuthzMappingData(state),
  );
  const meshAuthz = useCoreSelector((state: CoreState) =>
    selectMeshAuthzMapping(state),
  );

  const isMesh = !!discoveryConfig?.features?.authorization?.isMesh;
  const meshAuthzMapping =
    isMesh && meshAuthz.data ? meshAuthz.data : EMPTY_MESH_AUTHZ;
  const isResolved = !isMesh || meshAuthz.isSuccess;

  return {
    authMapping,
    meshAuthzMapping,
    isResolved,
    /** mesh mapping is being fetched */
    isFetching: isMesh && meshAuthz.isLoading,
    /** mesh mapping is still needed and has not failed */
    isPending: isMesh && !isResolved && !meshAuthz.isError,
    isError: isMesh && meshAuthz.isError,
  };
};
