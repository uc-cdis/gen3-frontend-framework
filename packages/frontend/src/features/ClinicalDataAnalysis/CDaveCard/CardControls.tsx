import React, { useMemo } from 'react';
import { Button } from '@mantine/core';
import { saveAs } from 'file-saver';
import type { FilterSet } from '@gen3/core';
import { convertFilterSetToNestedFilterSet, EmptyFilterSet } from '@gen3/core';
import { DropdownWithIcon } from '../../../components/DropdownWithIcon/DropdownWithIcon';
import { getFormattedTimestamp } from '../../../utils/time';
import type {
  CategoricalBins,
  ClinicalDataFacetProps,
  CustomBinData,
  CustomInterval,
  DisplayData,
  NamedFromTo,
  SelectedFacet,
} from '../types';
import {
  createFiltersFromSelectedValues,
  formatPercent,
  useDataDimension,
} from '../utils';
import { DropdownIcon } from '../icons';

import CreateCohortFromFiltersButton from './CreateCohortFromFiltersButton';
import { labelToPlural } from '../../../utils/labels';

interface CardControlsProps {
  readonly continuous: boolean;
  readonly facet: ClinicalDataFacetProps;
  readonly displayedData: DisplayData;
  readonly yTotal: number;
  readonly setBinningModalOpen: (open: boolean) => void;
  readonly customBinnedData: CustomBinData | null;
  readonly setCustomBinnedData:
    | ((bins: CategoricalBins) => void)
    | ((bins: NamedFromTo[] | CustomInterval) => void)
    | ((bins?: any) => void);
  readonly selectedFacets: SelectedFacet[];
  readonly dataDimension?: string;
  readonly fieldsAreFlat?: boolean; // set to true if the fields are flattened i.e a.b.c is a single field
}

const CardControls: React.FC<CardControlsProps> = ({
  continuous,
  facet,
  displayedData,
  yTotal,
  setBinningModalOpen,
  customBinnedData,
  setCustomBinnedData,
  selectedFacets,
  dataDimension,
  fieldsAreFlat,
}: CardControlsProps) => {
  const displayDataDimension = useDataDimension(facet);

  const downloadTSVFile = () => {
    const header = [
      displayDataDimension ? `${facet.label} (${dataDimension})` : facet.label,
      `# ${labelToPlural(facet.dataTypename)}`,
    ];
    const body = displayedData.map(({ displayName, count }) =>
      [displayName, `${count} (${formatPercent(count, yTotal)})`].join('\t'),
    );
    const tsv = [header.join('\t'), body.join('\n')].join('\n');

    saveAs(
      new Blob([tsv], {
        type: 'text/tsv',
      }),
      `${facet.label?.replaceAll(' ', '-')}-table.${getFormattedTimestamp()}.tsv`,
    );
  };

  const filters: FilterSet = useMemo(() => {
    const filters = createFiltersFromSelectedValues(
      continuous,
      facet.field,
      selectedFacets,
      customBinnedData,
      fieldsAreFlat,
    );
    if (fieldsAreFlat) {
      return filters;
    }
    return convertFilterSetToNestedFilterSet(filters);
  }, [
    continuous,
    facet.field,
    selectedFacets,
    customBinnedData,
    fieldsAreFlat,
  ]);

  return (
    <>
      <div className="flex justify-between gap-2 py-2 flex-reverse-wrap md:flex-wrap">
        <div className="flex flex-wrap gap-2">
          <div className="order-2 md:order-1">
            <CreateCohortFromFiltersButton
              filters={selectedFacets.length === 0 ? EmptyFilterSet : filters}
              numObjects={
                selectedFacets.length === 0
                  ? 0
                  : selectedFacets
                      .map((facet) => facet.count)
                      .reduce((a, b) => a + b)
              }
              index={facet.index}
              uniqueIdField={facet.uniqueIdField}
              dataTypename={facet.dataTypename}
              fieldsAreFlat={fieldsAreFlat}
            />
          </div>
          <Button
            data-testid="button-tsv-cdave-card"
            className="bg-base-max text-primary border-primary order-1 md:order-2"
            onClick={downloadTSVFile}
          >
            TSV
          </Button>
        </div>
        <div className="flex items-end">
          <DropdownWithIcon
            customTargetButtonDataTestId="button-customize-bins"
            RightSection={
              <div className="border-l pl-1 -mr-2">
                <DropdownIcon size={20} aria-hidden="true" />
              </div>
            }
            TargetButtonChildren={'Customize Bins'}
            disableTargetWidth={true}
            dropdownElements={[
              {
                title: 'Edit Bins',
                onClick: () => setBinningModalOpen(true),
              },
              {
                title: 'Reset to Default',
                disabled: customBinnedData === null,
                onClick: () => setCustomBinnedData(null),
              },
            ]}
          />
        </div>
      </div>
    </>
  );
};

export default CardControls;
