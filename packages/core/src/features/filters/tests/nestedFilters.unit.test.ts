import {
  convertFilterSetToNestedFilterSet,
  convertOperationToNestedOperation,
} from '../nestedFilters';
import type { FilterSet, Operation } from '../types';

describe('convertOperationToNestedOperation', () => {
  test('leaves fields without a dot unchanged', () => {
    const op: Operation = { operator: '=', field: 'gender', operand: 'F' };
    expect(convertOperationToNestedOperation(op)).toEqual(op);
  });

  test('wraps a single-level dotted field in one nested filter', () => {
    const op: Operation = {
      operator: 'in',
      field: 'subject.sex',
      operands: ['F', 'M'],
    };
    expect(convertOperationToNestedOperation(op)).toEqual({
      operator: 'nested',
      path: 'subject',
      operand: { operator: 'in', field: 'sex', operands: ['F', 'M'] },
    });
  });

  test('creates one nested filter per path segment with full parent paths', () => {
    const op: Operation = { operator: '>=', field: 'a.b.c', operand: 5 };
    expect(convertOperationToNestedOperation(op)).toEqual({
      operator: 'nested',
      path: 'a',
      operand: {
        operator: 'nested',
        path: 'a.b',
        operand: { operator: '>=', field: 'c', operand: 5 },
      },
    });
  });

  test('preserves operator-specific properties', () => {
    const op: Operation = {
      operator: 'excludes',
      field: 'a.b',
      operands: ['x'],
    };
    expect(convertOperationToNestedOperation(op)).toEqual({
      operator: 'nested',
      path: 'a',
      operand: { operator: 'excludes', field: 'b', operands: ['x'] },
    });
  });

  test('recurses into and/or operands', () => {
    const op: Operation = {
      operator: 'or',
      operands: [
        { operator: '=', field: 'a.b', operand: 1 },
        { operator: '=', field: 'plain', operand: 2 },
      ],
    };
    expect(convertOperationToNestedOperation(op)).toEqual({
      operator: 'or',
      operands: [
        {
          operator: 'nested',
          path: 'a',
          operand: { operator: '=', field: 'b', operand: 1 },
        },
        { operator: '=', field: 'plain', operand: 2 },
      ],
    });
  });

  test('passes existing nested filters through unchanged', () => {
    const op: Operation = {
      operator: 'nested',
      path: 'a',
      operand: { operator: '=', field: 'b', operand: 1 },
    };
    expect(convertOperationToNestedOperation(op)).toEqual(op);
  });

  test('leaves malformed dotted fields unchanged', () => {
    const op: Operation = { operator: '=', field: 'a..b', operand: 1 };
    expect(convertOperationToNestedOperation(op)).toEqual(op);
  });

  test('does not mutate the input', () => {
    const op: Operation = { operator: '=', field: 'a.b', operand: 1 };
    const copy = JSON.parse(JSON.stringify(op));
    convertOperationToNestedOperation(op);
    expect(op).toEqual(copy);
  });
});

describe('convertFilterSetToNestedFilterSet', () => {
  test('returns an empty root for an empty FilterSet', () => {
    expect(
      convertFilterSetToNestedFilterSet({ mode: 'and', root: {} }),
    ).toEqual({ mode: 'and', root: {} });
  });

  test('keeps mode and root keys, nesting each filter', () => {
    const fs: FilterSet = {
      mode: 'or',
      root: {
        'a.b': { operator: '=', field: 'a.b', operand: 'x' },
        plain: { operator: 'in', field: 'plain', operands: [1] },
      },
    };
    expect(convertFilterSetToNestedFilterSet(fs)).toEqual({
      mode: 'or',
      root: {
        'a.b': {
          operator: 'nested',
          path: 'a',
          operand: { operator: '=', field: 'b', operand: 'x' },
        },
        plain: { operator: 'in', field: 'plain', operands: [1] },
      },
    });
  });
});
