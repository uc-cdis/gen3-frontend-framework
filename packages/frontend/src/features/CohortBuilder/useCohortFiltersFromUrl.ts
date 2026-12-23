import { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { setCohortIndexFilters, useCoreDispatch } from '@gen3/core';
import {
  COHORT_FILTERS_PARAM,
  parseCohortFiltersParam,
} from './shareLink';

/**
 * Applies the `filters` query parameter (all indexes) to the current cohort once,
 * then removes it from the URL so later edits are not overwritten on re-render.
 * Works on any page, so call it once from the component that owns the cohort UI.
 */
export const useCohortFiltersFromUrl = (enabled = true) => {
  const router = useRouter();
  const coreDispatch = useCoreDispatch();
  const applied = useRef(false);

  useEffect(() => {
    if (!enabled || !router.isReady || applied.current) return;
    const param = router.query[COHORT_FILTERS_PARAM];
    if (param === undefined) return;
    applied.current = true;

    const filters = parseCohortFiltersParam(param);
    if (filters) {
      coreDispatch(setCohortIndexFilters({ filters }));
    } else {
      console.warn('Ignoring invalid cohort filters in URL');
    }

    const { [COHORT_FILTERS_PARAM]: _removed, ...query } = router.query;
    void router.replace({ pathname: router.pathname, query }, undefined, {
      shallow: true,
    });
  }, [enabled, router, coreDispatch]);
};
