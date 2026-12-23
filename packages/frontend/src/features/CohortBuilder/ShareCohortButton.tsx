import React from 'react';
import { Button, Tooltip } from '@mantine/core';
import { useClipboard } from '@mantine/hooks';
import { Icon } from '@iconify-icon/react';
import type { IndexedFilterSet } from '@gen3/core';
import { selectCohortFilters, useCoreSelector } from '@gen3/core';
import { getCombinedClassesExpandCollapseQuery } from './style';
import { buildCohortShareUrl } from './shareLink';

/** Copies a link to the current page with the current cohort's filters (all indexes). */
const ShareCohortButton = () => {
  const filters: IndexedFilterSet = useCoreSelector(selectCohortFilters);
  const clipboard = useClipboard({ timeout: 2000 });
  // each index can be present with an empty root, so look for an actual filter
  const hasFilters = Object.values(filters).some(
    (filterSet) => Object.keys(filterSet?.root ?? {}).length > 0,
  );

  return (
    <Tooltip
      label={
        !hasFilters
          ? 'No filters to share'
          : clipboard.copied
            ? 'Link copied'
            : 'Copy shareable cohort'
      }
    >
      <Button
        color="white"
        data-testid="button-share-cohort-link"
        aria-label="Copy shareable cohort link"
        disabled={!hasFilters}
        onClick={() =>
          clipboard.copy(buildCohortShareUrl(filters, window.location.href))
        }
        className={getCombinedClassesExpandCollapseQuery(true)}
      >
        <Icon icon="gen3:external-link" aria-hidden="true" height="1.5rem">
          {' '}
        </Icon>
      </Button>
    </Tooltip>
  );
};

export default ShareCohortButton;
