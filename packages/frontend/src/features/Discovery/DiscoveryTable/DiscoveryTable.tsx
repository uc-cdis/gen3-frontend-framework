import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  MRT_Cell,
  MRT_ColumnDef,
  MRT_Row,
  MRT_RowData,
  MRT_SortingFn,
  MRT_SortingFns,
} from 'mantine-react-table-open';
import {
  MantineReactTable,
  type MRT_PaginationState,
  type MRT_RowSelectionState,
  type MRT_SortingState,
  useMantineReactTable,
} from 'mantine-react-table-open';
import { CloseButton, Loader, LoadingOverlay, Text } from '@mantine/core';
import { useDeepCompareEffect, useDeepCompareMemo } from 'use-deep-compare';
import { getManualSortingAndPagination, jsonPathAccessor } from '../utils';
import { DiscoveryTableCellRenderer } from './TableRenderers/CellRendererFactory';
import { useDiscoveryContext } from '../DiscoveryProvider';
import { useStudyContext } from '../../Study/StudyProvider';
import StudyDetails from '../../Study/StudyDetails/StudyDetails';
import type { CellRendererFunction } from './TableRenderers/types';
import type { JSONObject } from '@gen3/core';
import { TableIcons } from '../../../components/Tables/TableIcons';
import type {
  OnChangeFn,
  PaginationState,
  SortingState,
} from '@tanstack/table-core';
import type {
  DataRequestStatus,
  DiscoveryIndexConfig,
  RowSelectCompareFunctions,
  SelectableRowConfiguration,
} from '../types';
import HighlightSearchTerm from './SearchHighlighting/HighlightSearchTerm';
import RowDetailPanel from './TableRenderers/RowDetailPanel';
import { IsColumnSearchable } from './SearchHighlighting/IsColumnSearchable';
import DataAccessFilterDropdown from './DataAccessFilterDropdown';
import { createNumericSort, defaultStringSort } from './sorting';
import { getDiscoveryItemDataLoader } from '../DataLoaders/registeredItemDataLoaders';
import ItemDetailsLoader from './ItemDetailsLoader';
import { ErrorCard } from '../../../components/MessageCards';

const CompareFn = (fieldValue: string, cmpOp: RowSelectCompareFunctions) => {
  switch (cmpOp) {
    case 'alwaysTrue':
      return true;
    case 'arrayNotEmpty':
      return Array.isArray(fieldValue) && fieldValue.length > 0;
    case 'valueGreaterThanZero':
      return Number(fieldValue) > 0;
    default:
      return true;
  }
};

const getSortingFunction = <TData extends MRT_RowData>(
  type?: string,
): keyof typeof MRT_SortingFns | MRT_SortingFn<TData> => {
  if (!type) return defaultStringSort();
  if (type === 'number') return createNumericSort();
  return defaultStringSort();
};

const isSelectable = (
  row: MRT_RowData,
  config?: SelectableRowConfiguration,
) => {
  if (!config) return false;
  if (!Object.hasOwn(row.original, config.field)) return false;
  const fieldValue = row.original[config.field];
  return CompareFn(fieldValue, config.comparer);
};

interface DiscoveryTableProps {
  data: Array<MRT_RowData>;
  hits: number;
  studyIdFromWindow?: string;
  dataRequestStatus: DataRequestStatus;
  pagination: MRT_PaginationState;
  sorting: MRT_SortingState;
  setPagination: OnChangeFn<PaginationState>;
  setSorting: OnChangeFn<SortingState>;
  setSelection: (selection: Array<string>) => void;
  searchTerm: string;
  selectedFieldsForSearchIndexing: string[];
  discoveryConfig: DiscoveryIndexConfig;
}
const DiscoveryTable = ({
  data,
  hits,
  studyIdFromWindow,
  dataRequestStatus,
  setSorting,
  setPagination,
  setSelection,
  pagination,
  sorting,
  searchTerm,
  selectedFieldsForSearchIndexing,
  discoveryConfig,
}: DiscoveryTableProps) => {
  const { discoveryConfig: configuration } = useDiscoveryContext();
  const { setStudyDetails } = useStudyContext();
  const { isLoading, isError, isFetching } = dataRequestStatus;
  const manualSortingAndPagination =
    getManualSortingAndPagination(configuration);
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({}); //ts type available
  const size = discoveryConfig.tableConfig.size || 'sm';
  const shouldLoadStudyDetails = configuration.features?.itemLoader ?? false;
  // resolved from config; stable for the lifetime of the page
  const itemLoader = shouldLoadStudyDetails
    ? getDiscoveryItemDataLoader(configuration.features.itemLoader)
    : undefined;
  // each request gets a nonce so re-selecting the same study (after closing the
  // drawer) remounts the loader and reports the item again
  const [itemRequest, setItemRequest] = useState<
    { guid: string; nonce: number } | undefined
  >(undefined);
  const [isItemLoading, setIsItemLoading] = useState(false);
  const [itemError, setItemError] = useState<string | undefined>(undefined);
  const requestItem = useCallback((guid: string) => {
    setItemError(undefined);
    setItemRequest((prev) => ({ guid, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  console.log('requestItem', requestItem);

  // with an item loader the drawer opens once the item is loaded;
  // otherwise it opens right away with the row data
  const selectStudy = useCallback(
    (study: JSONObject) => {
      if (!itemLoader) {
        setStudyDetails({ ...study });
        return;
      }
      const guid = study[configuration.minimalFieldMapping.uid];
      if (guid) {
        requestItem(String(guid));
      } else {
        setItemError(
          'This study has no identifier, so its details cannot be loaded.',
        );
      }
    },
    [
      setStudyDetails,
      itemLoader,
      requestItem,
      configuration.minimalFieldMapping.uid,
    ],
  );
  const onItemLoaded = useCallback(
    (item: JSONObject) => {
      if (!itemRequest) return;
      // the drawer keys off the uid field, which the item may not contain
      setStudyDetails({
        [configuration.minimalFieldMapping.uid]: itemRequest.guid,
        ...item,
      });
      // one-shot: otherwise remounting the loader (e.g. the table's loading
      // state after a header sort/filter) would replay it and reopen the drawer
      setItemRequest(undefined);
    },
    [setStudyDetails, itemRequest, configuration.minimalFieldMapping.uid],
  );
  const onItemError = useCallback(() => {
    setItemError(
      'Unable to load the details for this study. It may not exist or you may not have access to it.',
    );
    setItemRequest(undefined);
  }, []);

  // the study id from the URL should open the details drawer only once per page
  // load; otherwise any later data change (e.g. clearing the search) reopens it
  const openedFromWindowRef = useRef(false);

  useEffect(() => {
    if (openedFromWindowRef.current || !studyIdFromWindow) return;
    if (itemLoader) {
      // the item loader supplies the study details; the drawer opens when
      // they are ready (onItemLoaded), independent of the table data
      requestItem(studyIdFromWindow);
      openedFromWindowRef.current = true;
      return;
    }
    const uidKey = configuration.minimalFieldMapping.uid;
    if (Array.isArray(data)) {
      const foundStudy = data.find(
        (item) => item[uidKey] === studyIdFromWindow,
      );
      if (foundStudy) {
        setStudyDetails(foundStudy);
        openedFromWindowRef.current = true;
      }
    }
  }, [
    studyIdFromWindow,
    data,
    itemLoader,
    requestItem,
    setStudyDetails,
    configuration.minimalFieldMapping.uid,
  ]);

  const extractCellValue =
    (func: CellRendererFunction) =>
    ({
      cell,
      row,
    }: {
      cell: MRT_Cell<JSONObject>;
      row: MRT_Row<MRT_RowData>;
    }) => {
      return IsColumnSearchable(
        cell.column,
        discoveryConfig,
        selectedFieldsForSearchIndexing,
      )
        ? func({
            value: HighlightSearchTerm(
              (cell.getValue() as string[])[0] as string,
              searchTerm,
            ),
          })
        : func({ value: cell.getValue() as never, cell, row });
    };

  // TODO: Note when adding serverside sorting, filtering, and pagination this config will need to be updated
  const cols = useDeepCompareMemo(() => {
    return configuration.studyColumns.map((columnDef, idx) => {
      const sortingFn = getSortingFunction(columnDef.contentType);
      const isDataAccessFilter = columnDef.contentType === 'dataAccess';
      return {
        key: `${columnDef.field}-${idx}`,
        field: columnDef.field,
        accessorKey: columnDef.field,
        header: columnDef.name,
        Header: (
          <>
            {columnDef.name}
            {isDataAccessFilter && <DataAccessFilterDropdown />}
          </>
        ),
        accessorFn: jsonPathAccessor(columnDef.field),
        enableSorting: columnDef.sortable ?? true,
        sortingFn: sortingFn,
        Cell: columnDef.contentType
          ? extractCellValue(
              DiscoveryTableCellRenderer(
                columnDef.contentType,
                columnDef.cellRenderFunction ?? 'default',
                {
                  ...columnDef.params,
                  size: size,
                  valueIfNotAvailable: columnDef.valueIfNotAvailable ?? '',
                },
              ),
            )
          : extractCellValue(
              DiscoveryTableCellRenderer(
                'string',
                columnDef.cellRenderFunction ?? 'default',
                {
                  ...columnDef.params,
                  size: size,
                  valueIfNotAvailable: columnDef.valueIfNotAvailable ?? '',
                },
              ),
            ),
      } as MRT_ColumnDef<MRT_RowData>;
    });
  }, [configuration.studyColumns, searchTerm, selectedFieldsForSearchIndexing]);

  const checkIfRowIsSelectable = (row: MRT_RowData) => {
    if (configuration.tableConfig.selectableRows) return true; // if we just want to select any row
    if (configuration.tableConfig.selectableRowConfiguration) {
      // otherwise we want to select only some rows using a pre-defined function
      return isSelectable(
        row,
        configuration.tableConfig.selectableRowConfiguration,
      );
    }
    return false;
  };

  const table = useMantineReactTable({
    columns: cols,
    data,
    manualSorting: manualSortingAndPagination,
    manualPagination: manualSortingAndPagination,
    paginateExpandedRows: false,
    ...(manualSortingAndPagination
      ? {
          onPaginationChange: setPagination,
          onSortingChange: setSorting,
        }
      : {}),
    enableRowSelection: checkIfRowIsSelectable,
    rowCount: hits,
    icons: TableIcons,
    enableTopToolbar: false,
    enableColumnFilters: false,
    enableColumnActions: false,
    enableStickyHeader: true,
    enableStickyFooter: true,
    getRowId: (originalRow) =>
      configuration.minimalFieldMapping.uid &&
      configuration.minimalFieldMapping.uid in originalRow
        ? originalRow[configuration.minimalFieldMapping.uid]
        : (originalRow.id ?? undefined),
    renderDetailPanel: ({ row }) => (
      <RowDetailPanel row={row} searchTerm={searchTerm} />
    ),
    onRowSelectionChange: setRowSelection,
    state: {
      density: 'xs',
      rowSelection,
      isLoading,
      ...(manualSortingAndPagination
        ? {
            pagination,
            sorting,
          }
        : {}),
      showProgressBars: isFetching || isItemLoading,
      showAlertBanner: isError,
      expanded:
        configuration.tableConfig.expandableRows === true ? true : undefined,
      columnVisibility: {
        'mrt-row-expand': false,
      },
    },
    layoutMode: 'grid',
    mantineDetailPanelProps: {
      style: {
        boxShadow: '0 -2px 0px 0px var(--table-border-color) inset',
        width: '100%',
        fontSize: `var(--mantine-font-size-${size})`,
      },
    },
    mantineTableHeadCellProps: {
      style: {
        backgroundColor: 'var(--mantine-color-table-1)',
        color: 'var(--mantine-color-table-contrast-1)',
        textAlign: 'center',
        padding: 'var(--mantine-spacing-md)',
        fontWeight: 600,
        fontSize: `var(--mantine-font-size-${size})`,
        textTransform: 'uppercase',
      },
    },
    mantineSelectCheckboxProps: ({ row }) => {
      if (checkIfRowIsSelectable(row))
        // TODO: make these messages configurable https://ctds-planx.atlassian.net/browse/GFF-609
        return {
          title: 'Click to select item for download or open in workspace',
        };
      else
        return {
          title: 'No data available to export or download',
        };
    },
    mantineTableBodyRowProps: ({ row }) => ({
      onClick: () => {
        selectStudy(row.original);
      },
      style: {
        borderWidth: 0,
        fontSize: `var(--mantine-font-size-${size})`,
      },
    }),
    mantineTableProps: {
      style: {
        backgroundColor: 'var(--mantine-color-base-1)',
        '--mrt-striped-row-background-color': 'var(--mantine-color-base-3)',
        width: '100%',
        fontSize: `var(--mantine-font-size-${size})`,
      },
    },
    mantineTableBodyCellProps: {
      style: {
        fontSize: `var(--mantine-font-size-${size})`,
        wrap: 'break-word',
      },
    },
  });

  useDeepCompareEffect(() => {
    //fetch data based on row selection state
    setSelection(Object.keys(rowSelection));
  }, [rowSelection, setSelection]);

  if (dataRequestStatus.isLoading) {
    return (
      <div className="flex w-full py-24 relative justify-center">
        <Loader variant="dots" />
      </div>
    );
  }
  if (dataRequestStatus.isError) {
    return (
      <div className="flex w-full py-24 h-100 relative justify-center">
        <Text size="xl">Error loading discovery data</Text>
      </div>
    );
  }
  return (
    <React.Fragment>
      {itemLoader && itemRequest && (
        <ItemDetailsLoader
          key={`${itemRequest.guid}-${itemRequest.nonce}`}
          guid={itemRequest.guid}
          useItemData={itemLoader}
          onLoaded={onItemLoaded}
          onLoadingChange={setIsItemLoading}
          onError={onItemError}
        />
      )}
      <StudyDetails />
      {itemError && (
        <div className="relative mb-2">
          <ErrorCard message={itemError} />
          <CloseButton
            className="absolute top-1 right-1"
            aria-label="Dismiss error"
            onClick={() => setItemError(undefined)}
          />
        </div>
      )}
      <div className="grow w-auto inline-block overflow-x-scroll">
        <LoadingOverlay visible={dataRequestStatus.isLoading} />
        <MantineReactTable table={table} />
      </div>
    </React.Fragment>
  );
};

export default DiscoveryTable;
