import React, { useContext, useEffect, useState } from 'react';
import {
  type Cohort,
  EmptyFilterSet,
  selectCohortById,
  selectCohortIds,
  selectCurrentCohort,
  useCoreSelector,
  usePrevious,
} from '@gen3/core';
import { SelectionScreenContext } from '../Analysis/context';
import CohortManager from '../CohortBuilder/CohortManager/CohortManager';
import QueryExpression from '../CohortBuilder/QueryExpression';
import CountsPanel from '../CountsPanel/CountsPanel';
import CohortComparison from './CohortComparison';
import AdditionalCohortSelection from './AdditionalCohortSelection';
import {
  type CohortComparisonConfig,
  type CohortInfo,
  DEFAULT_COHORT_COMPARISON_FIELDS,
  DEFAULT_COHORT_INDEX,
} from './types';

const toCohortInfo = (
  cohort: Cohort | null | undefined,
  index: string,
): CohortInfo => ({
  filter: cohort?.filters[index] ?? EmptyFilterSet,
  name: cohort?.name ?? 'uninitialized',
  id: cohort?.id ?? 'uninitialized',
  counts: cohort?.counts?.[index] ?? 0,
});

const CohortComparisonApp = ({
  index = DEFAULT_COHORT_INDEX,
  indexPrefix,
  dataTypename = 'Case',
  fields = DEFAULT_COHORT_COMPARISON_FIELDS,
}: Partial<CohortComparisonConfig>) => {
  const { selectionScreenOpen, setSelectionScreenOpen, app, setActiveApp } =
    useContext(SelectionScreenContext);

  const allCohortIds = useCoreSelector(selectCohortIds);
  const primaryCohort = useCoreSelector(selectCurrentCohort);
  const [comparisonCohortId, setComparisonCohortId] = useState<string>();
  const comparisonCohort = useCoreSelector((state) =>
    comparisonCohortId ? selectCohortById(state, comparisonCohortId) : null,
  );

  const cohorts = {
    primary_cohort: toCohortInfo(primaryCohort, index),
    comparison_cohort: toCohortInfo(comparisonCohort, index),
  };

  // reopen the selection screen if either cohort has been deleted
  const prevPrimaryCohortId = usePrevious(primaryCohort.id);
  const prevComparisonCohortId = usePrevious(comparisonCohortId);
  useEffect(() => {
    if (
      (prevPrimaryCohortId && !allCohortIds.includes(prevPrimaryCohortId)) ||
      (prevComparisonCohortId && !allCohortIds.includes(prevComparisonCohortId))
    ) {
      setSelectionScreenOpen?.(true);
    }
  }, [
    allCohortIds,
    prevPrimaryCohortId,
    prevComparisonCohortId,
    setSelectionScreenOpen,
  ]);

  return (
    <div className="w-full flex flex-col gap-4 bg-white z-10">
      <CohortManager
        rightPanel={
          <CountsPanel
            index={index}
            indexPrefix={indexPrefix}
            unitTypename={dataTypename}
          />
        }
      />
      <QueryExpression index={index} />
      {selectionScreenOpen ? (
        <AdditionalCohortSelection
          app={app}
          setOpen={setSelectionScreenOpen}
          setActiveApp={setActiveApp}
          setComparisonCohort={(cohort) => setComparisonCohortId(cohort?.id)}
          index={index}
        />
      ) : (
        <CohortComparison cohorts={cohorts} index={index} fields={fields} />
      )}
    </div>
  );
};

export default CohortComparisonApp;
