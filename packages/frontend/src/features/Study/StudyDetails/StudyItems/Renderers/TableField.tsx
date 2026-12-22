import React from 'react';
import Link from 'next/link';
import { Table, Text } from '@mantine/core';
import { JSONPath } from 'jsonpath-plus';
import { fieldNameToLabel } from '@gen3/core';
import type { JSONObject, JSONValue } from '@gen3/core';
import type { StudyTableColumn } from '../../../types';
import Label from './Label';
import { toSafeUrl } from './safeUrl';

interface TableFieldParams {
  columns?: StudyTableColumn[];
  keyLabel?: string;
  valueLabel?: string;
}

const isObject = (value: JSONValue): value is JSONObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const cellContent = (value: JSONValue | undefined, type?: string) => {
  if (value === undefined || value === null) return '';
  if (type === 'link' && typeof value === 'string') {
    const href = toSafeUrl(value);
    if (!href) return value; // falls back to plain text
    return (
      <Link href={href} target="_blank" rel="noreferrer">
        <Text c="utility.0" className="underline" size="sm" component="span">
          {value}
        </Text>
      </Link>
    );
  }
  if (type === 'number' && typeof value === 'number')
    return value.toLocaleString();
  if (Array.isArray(value)) return value.map((v) => String(v)).join(', ');
  if (isObject(value)) return JSON.stringify(value);
  return String(value);
};

const toTable = (
  value: JSONValue,
  params: TableFieldParams,
): { columns: StudyTableColumn[]; rows: JSONObject[] } | undefined => {
  if (Array.isArray(value)) {
    const rows = value.filter(isObject);
    if (rows.length === 0) return undefined;
    const columns =
      params.columns ??
      Object.keys(rows[0]).map((field) => ({
        field,
        label: fieldNameToLabel(field),
      }));
    return { columns, rows };
  }
  if (isObject(value)) {
    const entries = Object.entries(value);
    if (entries.length === 0) return undefined;
    return {
      columns: [
        { field: 'key', label: params.keyLabel ?? 'Key' },
        { field: 'value', label: params.valueLabel ?? 'Value' },
      ],
      rows: entries.map(([key, entryValue]) => ({ key, value: entryValue })),
    };
  }
  return undefined;
};

/**
 * Renders an array of objects, or an object, as a table
 *
 * @param {JSONValue} fieldValue - Value to render
 * @param {string} labelText - Label shown above the table
 * @param {Record<string, any>} params - columns, keyLabel and valueLabel
 * @returns {ReactElement} Returns a table
 */
const TableField = (
  fieldValue: JSONValue,
  labelText?: string,
  params?: Record<string, any>,
) => {
  const table = toTable(fieldValue, (params ?? {}) as TableFieldParams);
  if (!table) return <React.Fragment />;
  const { columns, rows } = table;
  return (
    <div className="w-full px-1 mb-2">
      {Label(labelText)}
      <Table.ScrollContainer minWidth={0}>
        <Table striped withTableBorder verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              {columns.map((column) => (
                <Table.Th key={column.field}>
                  {column.label ?? fieldNameToLabel(column.field)}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row, i) => (
              <Table.Tr key={i}>
                {columns.map((column) => {
                  const [value] = JSONPath({ json: row, path: column.field });
                  return (
                    <Table.Td key={column.field}>
                      <Text size="sm" component="div">
                        {cellContent(value, column.type)}
                      </Text>
                    </Table.Td>
                  );
                })}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </div>
  );
};

export default TableField;
