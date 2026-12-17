import React, { useMemo, useState } from 'react';
import { Pagination, Table, Tooltip } from '@mantine/core';
import {
  type Cohort,
  selectAvailableCohorts,
  selectCurrentCohort,
  useCoreSelector,
} from '@gen3/core';
import FunctionButton from '../../components/FunctionButton';
import DarkFunctionButton from '../../components/StyledComponents/DarkFunctionButton';

const PAGE_SIZE = 10;

interface AdditionalCohortSelectionProps {
  readonly app?: string;
  readonly setActiveApp?: (id?: string, demoMode?: boolean) => void;
  readonly setOpen?: (open: boolean) => void;
  readonly setComparisonCohort: (cohort?: Cohort) => void;
  readonly index: string;
}

/**
 * "Selection screen" shown before the comparison: pick the cohort to compare
 * with the current cohort.
 */
const AdditionalCohortSelection = ({
  setActiveApp,
  setOpen,
  setComparisonCohort,
  index,
}: AdditionalCohortSelectionProps) => {
  const primaryCohort = useCoreSelector(selectCurrentCohort);
  const availableCohorts = useCoreSelector(selectAvailableCohorts);
  const [selectedCohort, setSelectedCohort] = useState<Cohort>();
  const [page, setPage] = useState(1);

  const cohorts = useMemo(
    () => availableCohorts.filter((cohort) => cohort.id !== primaryCohort.id),
    [primaryCohort.id, availableCohorts],
  );
  const displayed = cohorts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="bg-base-max">
      <div className="p-4 w-full xl:w-3/4">
        <h2 className="font-heading text-lg font-bold py-2">
          Select a cohort to compare with {primaryCohort.name}
        </h2>
        <p className="font-content pb-2">
          Compare characteristics of your cohorts such as sex, vital status and
          age at diagnosis. Create cohorts in the Analysis Center.
        </p>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Select</Table.Th>
              <Table.Th>Name</Table.Th>
              <Table.Th># Cases</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {displayed.map((cohort) => {
              const count = cohort.counts?.[index] ?? 0;
              const disabled = count === 0;
              return (
                <Table.Tr key={cohort.id}>
                  <Table.Td>
                    <Tooltip label="Cohort is empty" disabled={!disabled}>
                      <input
                        type="radio"
                        name="additional-cohort-selection"
                        id={cohort.id}
                        aria-label={`Select ${cohort.name}`}
                        checked={selectedCohort?.id === cohort.id}
                        onChange={() => setSelectedCohort(cohort)}
                        disabled={disabled}
                      />
                    </Tooltip>
                  </Table.Td>
                  <Table.Td>
                    <label
                      htmlFor={cohort.id}
                      className={disabled ? 'text-base-light' : undefined}
                    >
                      {cohort.name}
                    </label>
                  </Table.Td>
                  <Table.Td
                    className={disabled ? 'text-base-light' : undefined}
                  >
                    {count.toLocaleString()}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
        <Pagination
          className="mt-2"
          value={page}
          onChange={setPage}
          total={Math.max(1, Math.ceil(cohorts.length / PAGE_SIZE))}
        />
      </div>
      <div className="flex flex-row justify-end w-full sticky bottom-0 bg-base-lightest py-2 px-4">
        <FunctionButton
          className="mr-4"
          onClick={() => {
            setActiveApp?.(undefined);
            setOpen?.(false);
          }}
        >
          Cancel
        </FunctionButton>
        <DarkFunctionButton
          disabled={selectedCohort === undefined}
          onClick={() => {
            setOpen?.(false);
            setComparisonCohort(selectedCohort);
          }}
        >
          Run
        </DarkFunctionButton>
      </div>
    </div>
  );
};

export default AdditionalCohortSelection;
