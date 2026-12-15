import React, { useMemo, useState } from 'react';
import { capitalize } from 'lodash';
import type {
  MRT_Cell,
  MRT_ColumnDef,
  MRT_Row,
  MRT_RowSelectionState,
} from 'mantine-react-table-open';
import {
  MantineReactTable,
  useMantineReactTable,
} from 'mantine-react-table-open';
import type { DictionaryProperty } from './types';
import { useDeepCompareEffect } from 'use-deep-compare';
import { List } from '@mantine/core';
import { FaCircle as DiscIcon } from 'react-icons/fa';

interface PropertyTableRowData {
  property: string;
  type: string[];
  required: string;
  description: string;
  property_id: string;
}

interface PropertiesTableProps {
  properties: Record<string, DictionaryProperty>;
  required?: string[];
  category: string;
  subCategory: string;
  selectedProperty: string;
  appendRef: (id: string, el: HTMLSpanElement | null) => void;
}

const PropertiesTable = ({
  properties,
  required,
  category,
  subCategory,
  selectedProperty,
  appendRef,
}: PropertiesTableProps) => {
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});

  useDeepCompareEffect(() => {
    if (selectedProperty) {
      setRowSelection({ [selectedProperty]: true });
    } else setRowSelection({});
  }, [selectedProperty]);

  const columns = useMemo<Array<MRT_ColumnDef<PropertyTableRowData>>>(() => {
    return [
      /** TODO: add line to match design
       {
       id: 'decorator',
       header: '',
       Cell: ({ cell, row }: { cell: MRT_Cell; row: MRT_Row }) => {
       return <LineCell />;
       },
       },
       */
      {
        accessorKey: 'property',
        header: 'Property',
        size: 75,
        Cell: ({
          cell,
          row,
        }: {
          cell: MRT_Cell<PropertyTableRowData>;
          row: MRT_Row<PropertyTableRowData>;
        }) => {
          const itemId = `${category}-${subCategory}-${row.original.property_id}`;
          return (
            <span ref={(el) => appendRef(itemId, el)} id={itemId}>
              {cell.getValue<string>()}
            </span>
          );
        },
      },
      {
        accessorKey: 'type',
        header: 'Type',
        size: 90,
        Cell: ({
          cell,
          row,
        }: {
          cell: MRT_Cell<PropertyTableRowData>;
          row: MRT_Row<PropertyTableRowData>;
        }) => {
          return (
            <List
              size="sm"
              spacing="xs"
              center
              classNames={{
                itemWrapper: 'flex items-center',
              }}
              icon={<DiscIcon size="0.5rem" />}
              id={`${category}-${subCategory}-${row.original.property_id}-list`}
            >
              {cell.getValue<string[]>().map((type, index) => (
                <List.Item key={`${row.original.property_id}-${type}-${index}`}>
                  {type}
                </List.Item>
              ))}
            </List>
          );
        },
      },
      {
        accessorKey: 'required',
        header: 'Required',
        size: 60,
      },
      {
        accessorKey: 'description',
        header: 'Description',
      },
    ];
  }, []);

  const tableData = useMemo(() => {
    const keys = properties ? Object.keys(properties ?? {}) : [];
    return keys.length
      ? keys.map((k) => {
          if (!properties || !Object.keys(properties).includes(k))
            return {
              property: '',
              type: [],
              required: 'No',
              description: '',
              property_id: k,
            } as PropertyTableRowData;
          const row = properties[k];
          return {
            property_id: k,
            property: k
              .split('_')
              .map((name) => capitalize(name))
              .join(' '),
            type: Object.keys(row).includes('anyOf')
              ? row.anyOf?.map(({ type }) => type)
              : Object.keys(row).includes('oneOf')
                ? row.oneOf?.map(({ type }) => type)
                : Object.keys(row).includes('enum')
                  ? row.enum
                  : [row.type],
            required: required?.includes(k) ? 'Required' : 'No',
            description:
              row?.description ?? row?.term?.description ?? 'No Description',
          } as PropertyTableRowData;
        })
      : ([] as PropertyTableRowData[]);
  }, []);
  const table = useMantineReactTable<PropertyTableRowData>({
    columns,
    data: tableData,
    enablePagination: false,
    enableBottomToolbar: false,
    enableTopToolbar: false,
    enableRowSelection: false,
    getRowId: (originalRow: PropertyTableRowData) => originalRow.property_id,
    mantineTableBodyRowProps: ({ row }) => {
      // highlights the left border of the selected row in the table
      if (Object.keys(rowSelection).includes(row.original.property_id))
        return {
          style: {
            borderLeftWidth: '8px',
            borderLeftColor: 'var(--mantine-color-accent-5)',
          },
        };
      else return {};
    },
    state: { rowSelection },
    mantineTableHeadRowProps: {
      style: {
        '--mrt-base-background-color': 'var(--mantine-color-accentCool-3)',
      },
    },
    mantineTableHeadCellProps: {
      style: {
        color: 'var(--mantine-color-accent-contrast-cool-3)',
      },
    },
    // mantineTableProps: {
    //   style: {
    //     borderSpacing: '0rem 0rem',
    //     borderCollapse: 'separate',
    //     tableLayout: 'fixed',
    //   },
    // },
  });

  return <MantineReactTable table={table} />;
};

export default React.memo(PropertiesTable);
