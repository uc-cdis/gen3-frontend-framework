import React, { useEffect, useState } from 'react';
import type { SegmentedControlItem } from '@mantine/core';
import { ActionIcon, Card, Tooltip } from '@mantine/core';
import { useScrollIntoView } from '@mantine/hooks';
import type {
  FilterSet,
  HistogramDataAsStringKey,
  StatValues,
} from '@gen3/core';
import SegmentedControl from '../../../components/SegmentedControl';
// restore later when API and FacetDictionary are implemented
import { DownloadProgressContext } from '../../Analysis/context';
import type {
  ChartTypes,
  ClinicalDataFacetProps,
  DataDimension,
} from '../types';
import ContinuousData from './ContinuousData';
import CategoricalData from './CategoricalData';
import { CONTINUOUS_FACET_TYPES, MISSING_KEY } from '../constants';
import { toDisplayName, useDataDimension } from '../utils';
import { BarChartIcon, CloseIcon } from '../icons';

interface CDaveCardProps {
  facet: ClinicalDataFacetProps;
  data: Array<HistogramDataAsStringKey> | StatValues;
  updateFields: (field: string) => void;
  initialDashboardRender: boolean;
  cohortFilters: FilterSet;
  color: string;
  fieldsAreFlat?: boolean;
}

const CDaveCard: React.FC<Readonly<CDaveCardProps>> = ({
  facet,
  data,
  updateFields,
  initialDashboardRender,
  cohortFilters,
  color,
  fieldsAreFlat,
}: CDaveCardProps) => {
  const [chartType, setChartType] = useState<ChartTypes>('histogram');
  const [downloadInProgress, setDownloadInProgress] = useState(false);
  const { scrollIntoView, targetRef } = useScrollIntoView<HTMLDivElement>();
  const displayDataDimension = useDataDimension(facet);

  const [dataDimension, setDataDimension] = useState<DataDimension>(
    displayDataDimension && facet.dataDimension?.toggleUnit
      ? facet.dataDimension?.toggleUnit
      : (facet.dataDimension?.unit ?? 'Unset'),
  );

  const continuous = CONTINUOUS_FACET_TYPES.includes(facet.type);

  let noData = true; // start off assuming no data
  if (data) {
    // check if we have enough data to display
    if (continuous) {
      noData = (data as StatValues)?.count === 0;
    } else {
      noData = (data as Array<HistogramDataAsStringKey>)?.every(
        (bucket) => bucket.key === MISSING_KEY,
      );
    }
  }

  const fieldName = toDisplayName(facet.field);

  useEffect(() => {
    if (!initialDashboardRender) {
      scrollIntoView();
    }
    // this should only happen on the initial component mount
  }, []);

  const chartButtons: SegmentedControlItem[] = [
    {
      value: 'histogram',
      label: (
        <Tooltip
          label="Histogram"
          position="bottom-end"
          withArrow
          arrowSize={7}
        >
          <button
            data-testid="button-histogram-plot"
            aria-label={`Select ${fieldName} histogram plot`}
          >
            <BarChartIcon size={20} aria-hidden="true" />
          </button>
        </Tooltip>
      ),
    },
    /* -- No survival API
    {
      value: 'survival',
      label: (
        <Tooltip label={'Survival Plot'} withArrow arrowSize={7}>
          <button
            data-testid="button-survival-plot"

            aria-label={`Select ${fieldName} survival plot`}
          >
            <SurvivalChartIcon size={20} aria-hidden="true" />
          </button>
        </Tooltip>
      ),
    },

     */
  ];
  /** // TODO: add support for Pie charts instead of bar histogram
    {
      value: 'pie',
      label: (
        <Tooltip label={'Survival Plot'} withArrow arrowSize={7}>
          <button
            data-testid="button-pie-plot"
            aria-label={`Select ${fieldName} pie chart`}
          >
            <PieChartIcon size={20} aria-hidden="true" />
          </button>
        </Tooltip>
      ),
    },
  ];

  if (continuous && facet?.allowQQPlot) {
    // TODO: Re-enable when API is completed
    /* ----
    chartButtons.push({
      value: "boxqq",
      label: (
        <Tooltip label={"Box/QQ Plot"} withArrow arrowSize={7}>
          <div
            className="opacity-50"
            data-testid="button-box-qq-plot"
            aria-disabled={true}
            aria-label={`Select ${fieldName} Box/QQ Plot`}
            style={{ cursor: "not-allowed" }}
          >
            <BoxPlotIcon size={20} className={"rotate-90"} aria-hidden="true" />
          </div>
        </Tooltip>
      ),
    });
     */

  return (
    <Card
      data-testid={`${fieldName}-card`}
      padding="md"
      radius={0}
      ref={targetRef as React.Ref<HTMLDivElement>}
      className="border-1 border-base-lighter h-full flex flex-col relative"
    >
      <div className="flex justify-between mb-1">
        <h2 className="font-heading font-medium">{fieldName}</h2>
        <div className="flex gap-2 h-7 items-center">
          {displayDataDimension && (
            <SegmentedControl
              data={[
                facet.dataDimension?.toggleUnit ?? 'Unset',
                facet.dataDimension?.unit ?? 'Unset',
              ]}
              onChange={(d) => setDataDimension(d as DataDimension)}
              disabled={noData || downloadInProgress}
              padding={1}
            />
          )}
          {/* TODO: re-enable when survival API is available
          <SegmentedControl
            data={chartButtons}
            onChange={(c) => setChartType(c as ChartTypes)}
            disabled={noData || downloadInProgress}
            padding={1}
          />
          */}
          <Tooltip
            label="Remove Card"
            position="bottom-end"
            withArrow
            arrowSize={7}
          >
            <ActionIcon
              data-testid="button-remove-card"
              onClick={() => updateFields(facet.field)}
              className="border-primary bg-white"
              aria-label={`Remove ${fieldName} card`}
            >
              <CloseIcon
                className="text-primary"
                aria-hidden="true"
                size="1rem"
              />
            </ActionIcon>
          </Tooltip>
        </div>
      </div>
      <DownloadProgressContext.Provider
        value={{ downloadInProgress, setDownloadInProgress }}
      >
        {noData ? (
          <div className="h-[32.1rem] w-full flex flex-col justify-start">
            <p className="mx-auto my-2">No data for this property</p>
          </div>
        ) : continuous ? (
          <ContinuousData
            initialData={data as StatValues}
            facet={facet}
            chartType={chartType}
            noData={noData}
            cohortFilters={cohortFilters}
            dataDimension={dataDimension}
            index={facet.index}
            color={color}
            fieldsAreFlat={fieldsAreFlat}
          />
        ) : (
          <CategoricalData
            initialData={data as Array<HistogramDataAsStringKey>}
            facet={facet}
            chartType={chartType}
            noData={noData}
            color={color}
            fieldsAreFlat={fieldsAreFlat}
          />
        )}
      </DownloadProgressContext.Provider>
    </Card>
  );
};

export default CDaveCard;
