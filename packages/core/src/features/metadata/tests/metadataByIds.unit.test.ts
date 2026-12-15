import { configureStore } from '@reduxjs/toolkit';
import { gen3Api } from '../../gen3';
import { metadataApi } from '../metadataSlice.ts';

const stores: Array<{ dispatch: (action: unknown) => unknown }> = [];

const createStore = () => {
  const store = configureStore({
    reducer: { [gen3Api.reducerPath]: gen3Api.reducer },
    middleware: (getDefault) =>
      getDefault({ serializableCheck: false, immutableCheck: false }).concat(
        gen3Api.middleware,
      ),
  });
  stores.push(store as never);
  return store;
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('getMetadataByIds / getAggMetadataByIds', () => {
  let fetchMock: jest.SpyInstance;
  const requestedUrls = () =>
    fetchMock.mock.calls.map(([request]) => (request as Request).url);

  beforeEach(() => {
    fetchMock = jest
      .spyOn(global, 'fetch')
      .mockImplementation(async (input) => {
        const url = (input as Request).url;
        if (url.endsWith('/missing')) return jsonResponse({}, 404);
        return jsonResponse({ gen3_discovery: { id: url.split('/').pop() } });
      });
  });

  afterEach(() => {
    fetchMock.mockRestore();
    // stops the cache timers so the test worker can exit
    stores
      .splice(0)
      .forEach((store) => store.dispatch(gen3Api.util.resetApiState()));
  });

  test('returns { id, data } records in the order of the ids', async () => {
    const store = createStore();
    const result = await store.dispatch(
      metadataApi.endpoints.getMetadataByIds.initiate(['b', 'a']),
    );
    expect(result.data?.records.map((r) => r.id)).toEqual(['b', 'a']);
    expect(result.data?.records[0].data).toEqual({
      gen3_discovery: { id: 'b' },
    });
    expect(result.data?.failures).toEqual([]);
  });

  test('returns partial results with the status of failed ids', async () => {
    const store = createStore();
    const result = await store.dispatch(
      metadataApi.endpoints.getMetadataByIds.initiate(['a', 'missing']),
    );
    expect(result.isSuccess).toBe(true);
    expect(result.data?.records.map((r) => r.id)).toEqual(['a']);
    expect(result.data?.failures).toEqual([{ id: 'missing', status: 404 }]);
  });

  test('uses the aggregate endpoint for getAggMetadataByIds', async () => {
    const store = createStore();
    await store.dispatch(
      metadataApi.endpoints.getAggMetadataByIds.initiate(['a']),
    );
    expect(requestedUrls()[0]).toContain('/aggregate/metadata/guid/a');
  });

  test('seeds the single item cache with the fetched records', async () => {
    const store = createStore();
    await store.dispatch(
      metadataApi.endpoints.getMetadataByIds.initiate(['a', 'b']),
    );
    fetchMock.mockClear();
    const single = await store.dispatch(
      metadataApi.endpoints.getMetadataById.initiate('a'),
    );
    expect(single.data).toEqual({ gen3_discovery: { id: 'a' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('does not fetch ids the single item cache already has', async () => {
    const store = createStore();
    await store.dispatch(metadataApi.endpoints.getMetadataById.initiate('a'));
    fetchMock.mockClear();
    const result = await store.dispatch(
      metadataApi.endpoints.getMetadataByIds.initiate(['a', 'b']),
    );
    expect(requestedUrls()).toHaveLength(1);
    expect(requestedUrls()[0]).toMatch(/\/metadata\/b$/);
    expect(result.data?.records.map((r) => r.id)).toEqual(['a', 'b']);
  });

  test('keeps the mds and aggregate mds caches separate', async () => {
    const store = createStore();
    await store.dispatch(
      metadataApi.endpoints.getMetadataByIds.initiate(['a']),
    );
    fetchMock.mockClear();
    await store.dispatch(
      metadataApi.endpoints.getAggMetadataByIds.initiate(['a']),
    );
    expect(requestedUrls()).toHaveLength(1);
  });
});
