import React, { useEffect } from 'react';
import { render, screen } from '@testing-library/react';
import type { JSONObject } from '@gen3/core';
import type { DiscoveryItemDataHook, DiscoveryItemsDataHook } from '../types';
import type { SelectedResourcesWithItemData } from './useSelectedResourcesWithItemData';
import { useSelectedResourcesWithItemData } from './useSelectedResourcesWithItemData';

type Response = 'loading' | 'error' | JSONObject;

const idle = {
  data: undefined,
  isFetching: false,
  isLoading: false,
  isUninitialized: false,
  isSuccess: false,
  isError: false,
};

/** an item loader that answers from a table, and records which guids it ran for */
const fakeItemLoader = (responses: Record<string, Response>) => {
  const requested = new Set<string>();
  const hook: DiscoveryItemDataHook = ({ guid }) => {
    requested.add(guid ?? '');
    const response = responses[guid ?? ''];
    if (response === 'loading') return { ...idle, isLoading: true };
    if (response === 'error') return { ...idle, isError: true };
    return { ...idle, isSuccess: true, data: response };
  };
  return { hook, requested };
};

let latest: SelectedResourcesWithItemData;

const Harness = ({
  selectedResources,
  useItemData,
  useItemsData,
}: {
  selectedResources: Array<Record<string, unknown>>;
  useItemData?: DiscoveryItemDataHook;
  useItemsData?: DiscoveryItemsDataHook;
}) => {
  const result = useSelectedResourcesWithItemData({
    selectedResources,
    uidField: 'guid',
    useItemData,
    useItemsData,
  });
  useEffect(() => {
    latest = result;
  });
  return <div data-testid="harness">{result.loaders}</div>;
};

describe('useSelectedResourcesWithItemData', () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    // ItemDetailsLoader logs failed loads
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  test('uses the selected resources as is without an item loader', () => {
    const selected = [{ guid: 'a', name: 'A' }];
    render(<Harness selectedResources={selected} />);
    expect(latest.resources).toEqual(selected);
    expect(latest.isLoading).toBe(false);
    expect(latest.loaders).toBeNull();
  });

  test('merges the loaded item into the resource and keeps the uid', () => {
    const { hook } = fakeItemLoader({
      a: { name: 'Loaded A', __manifest: [{ object_id: '1' }] },
    });
    render(
      <Harness
        selectedResources={[{ guid: 'a', name: 'A', extra: 'kept' }]}
        useItemData={hook}
      />,
    );
    expect(latest.resources).toEqual([
      {
        guid: 'a',
        name: 'Loaded A',
        extra: 'kept',
        __manifest: [{ object_id: '1' }],
      },
    ]);
    expect(latest.isLoading).toBe(false);
    expect(latest.failedIds).toEqual([]);
  });

  test('is loading until every selected item is loaded', () => {
    const { hook } = fakeItemLoader({ a: { name: 'Loaded A' }, b: 'loading' });
    render(
      <Harness
        selectedResources={[
          { guid: 'a', name: 'A' },
          { guid: 'b', name: 'B' },
        ]}
        useItemData={hook}
      />,
    );
    expect(latest.isLoading).toBe(true);
    // loaded items are merged while the rest are still loading
    expect(latest.resources).toEqual([
      { guid: 'a', name: 'Loaded A' },
      { guid: 'b', name: 'B' },
    ]);
  });

  test('falls back to the resource and reports failed items', () => {
    const { hook } = fakeItemLoader({ a: 'error', b: { name: 'Loaded B' } });
    render(
      <Harness
        selectedResources={[
          { guid: 'a', name: 'A' },
          { guid: 'b', name: 'B' },
        ]}
        useItemData={hook}
      />,
    );
    expect(latest.failedIds).toEqual(['a']);
    expect(latest.isLoading).toBe(false);
    expect(latest.resources).toEqual([
      { guid: 'a', name: 'A' },
      { guid: 'b', name: 'Loaded B' },
    ]);
  });

  test('uses resources without a uid as is and does not request them', () => {
    const { hook, requested } = fakeItemLoader({});
    const selected = [{ name: 'No uid' }, { guid: '', name: 'Empty uid' }];
    render(<Harness selectedResources={selected} useItemData={hook} />);
    expect(requested.size).toBe(0);
    expect(latest.resources).toEqual(selected);
    expect(latest.isLoading).toBe(false);
  });

  test('requests each guid once, even when selected twice', () => {
    const { hook, requested } = fakeItemLoader({ a: { name: 'Loaded A' } });
    render(
      <Harness
        selectedResources={[
          { guid: 'a', n: 1 },
          { guid: 'a', n: 2 },
        ]}
        useItemData={hook}
      />,
    );
    expect([...requested]).toEqual(['a']);
  });

  test('limits how many items are requested at the same time', () => {
    const guids = Array.from({ length: 25 }, (_, i) => `g${i}`);
    const { hook, requested } = fakeItemLoader(
      Object.fromEntries(guids.map((guid) => [guid, 'loading' as const])),
    );
    render(
      <Harness
        selectedResources={guids.map((guid) => ({ guid }))}
        useItemData={hook}
      />,
    );
    expect(requested.size).toBe(10);
    expect(screen.getByTestId('harness')).toBeInTheDocument();
    expect(latest.isLoading).toBe(true);
  });

  test('keeps loaded items when the selection changes', () => {
    const { hook, requested } = fakeItemLoader({
      a: { name: 'Loaded A' },
      b: { name: 'Loaded B' },
    });
    const { rerender } = render(
      <Harness selectedResources={[{ guid: 'a' }]} useItemData={hook} />,
    );
    rerender(
      <Harness
        selectedResources={[{ guid: 'a' }, { guid: 'b' }]}
        useItemData={hook}
      />,
    );
    rerender(
      <Harness selectedResources={[{ guid: 'a' }]} useItemData={hook} />,
    );
    expect(latest.resources).toEqual([{ guid: 'a', name: 'Loaded A' }]);
    expect([...requested].sort()).toEqual(['a', 'b']);
  });

  describe('with an items hook', () => {
    const idleItems = {
      data: [],
      failures: [],
      isFetching: false,
      isLoading: false,
      isUninitialized: false,
      isSuccess: true,
      isError: false,
    };

    /** an items loader that answers from a table, and records the guids it was asked for */
    const fakeItemsLoader = (
      responses: Record<string, JSONObject>,
      overrides: Partial<ReturnType<DiscoveryItemsDataHook>> = {},
    ) => {
      const asked: string[][] = [];
      const hook: DiscoveryItemsDataHook = ({ guids }) => {
        asked.push(guids);
        const found = guids.filter((guid) => guid in responses);
        return {
          ...idleItems,
          data: found.map((id) => ({ id, data: responses[id] })),
          failures: guids
            .filter((guid) => !(guid in responses))
            .map((id) => ({ id, status: 404 })),
          ...overrides,
        };
      };
      return { hook, asked };
    };

    test('merges the loaded items without rendering item loaders', () => {
      const { hook } = fakeItemsLoader({ a: { name: 'Loaded A' } });
      render(
        <Harness
          selectedResources={[{ guid: 'a', name: 'A', extra: 'kept' }]}
          useItemsData={hook}
        />,
      );
      expect(latest.resources).toEqual([
        { guid: 'a', name: 'Loaded A', extra: 'kept' },
      ]);
      expect(latest.loaders).toBeNull();
      expect(latest.isLoading).toBe(false);
    });

    test('asks for all the guids at once, deduped', () => {
      const { hook, asked } = fakeItemsLoader({});
      render(
        <Harness
          selectedResources={[
            { guid: 'a' },
            { guid: 'b' },
            { guid: 'a' },
            { name: 'no uid' },
          ]}
          useItemsData={hook}
        />,
      );
      expect(asked.at(-1)).toEqual(['a', 'b']);
    });

    test('reports the failed ids and uses those resources as is', () => {
      const { hook } = fakeItemsLoader({ a: { name: 'Loaded A' } });
      render(
        <Harness
          selectedResources={[
            { guid: 'a', name: 'A' },
            { guid: 'b', name: 'B' },
          ]}
          useItemsData={hook}
        />,
      );
      expect(latest.failedIds).toEqual(['b']);
      expect(latest.resources).toEqual([
        { guid: 'a', name: 'Loaded A' },
        { guid: 'b', name: 'B' },
      ]);
    });

    test('is loading while the items are being fetched', () => {
      const { hook } = fakeItemsLoader({}, { isFetching: true });
      render(
        <Harness selectedResources={[{ guid: 'a' }]} useItemsData={hook} />,
      );
      expect(latest.isLoading).toBe(true);
    });

    test('fails every guid when the whole query fails', () => {
      const { hook } = fakeItemsLoader({}, { isError: true, failures: [] });
      render(
        <Harness
          selectedResources={[{ guid: 'a' }, { guid: 'b' }]}
          useItemsData={hook}
        />,
      );
      expect(latest.failedIds).toEqual(['a', 'b']);
    });

    test('is preferred over the single item hook', () => {
      const single = fakeItemLoader({ a: { name: 'Single A' } });
      const { hook } = fakeItemsLoader({ a: { name: 'Plural A' } });
      render(
        <Harness
          selectedResources={[{ guid: 'a' }]}
          useItemData={single.hook}
          useItemsData={hook}
        />,
      );
      expect(single.requested.size).toBe(0);
      expect(latest.resources).toEqual([{ guid: 'a', name: 'Plural A' }]);
    });
  });
});
