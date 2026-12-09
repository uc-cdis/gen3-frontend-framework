import {
  combineReducers,
  configureStore,
  createListenerMiddleware,
} from '@reduxjs/toolkit';
import type { CoreStartListening } from '../../../listeners';
import { addSowerJob, sowerJobsListReducer } from '../sowerJobListSlice';
import {
  registerSowerJobsPersistence,
  sowerJobsStorageKey,
} from '../sowerJobsPersistence';
import type { JobWithActions } from '../types';

const mockStore: Record<string, string> = {};
jest.mock('../../../storage-persist', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((k: string) => Promise.resolve(mockStore[k] ?? null)),
    setItem: jest.fn((k: string, v: string) => {
      mockStore[k] = v;
      return Promise.resolve();
    }),
    removeItem: jest.fn((k: string) => {
      delete mockStore[k];
      return Promise.resolve();
    }),
  },
}));

type UserState = {
  loginStatus: string;
  status: string;
  data?: { username: string };
};
const login = (username: string) => ({ type: 'test/login', payload: username });
const logout = () => ({ type: 'test/logout' });

const userReducer = (
  state: UserState = { loginStatus: 'unauthenticated', status: 'fulfilled' },
  action: { type: string; payload?: string },
): UserState => {
  if (action.type === 'test/login')
    return {
      loginStatus: 'authenticated',
      status: 'fulfilled',
      data: { username: action.payload as string },
    };
  if (action.type === 'test/logout')
    return { loginStatus: 'unauthenticated', status: 'fulfilled' };
  return state;
};

const flush = () => new Promise((r) => setTimeout(r, 0));

const makeStore = () => {
  const listener = createListenerMiddleware();
  registerSowerJobsPersistence(
    listener.startListening as unknown as CoreStartListening,
  );
  return configureStore({
    reducer: combineReducers({
      user: userReducer,
      sower: combineReducers({ sowerJobsList: sowerJobsListReducer }),
    }),
    middleware: (gdm) => gdm().prepend(listener.middleware),
  });
};

const job = (uid: string) =>
  ({ uid, status: 'Running', updated: 1 }) as unknown as JobWithActions;
const ids = (store: ReturnType<typeof makeStore>) =>
  store.getState().sower.sowerJobsList.ids;

describe('sower job persistence', () => {
  beforeEach(() => Object.keys(mockStore).forEach((k) => delete mockStore[k]));

  test('jobs are stored per user and not shown to another user', async () => {
    const store = makeStore();
    store.dispatch(login('A'));
    await flush();
    store.dispatch(addSowerJob(job('j1')));
    await flush();
    expect(mockStore[sowerJobsStorageKey('A')]).toContain('j1');

    store.dispatch(logout());
    await flush();
    expect(ids(store)).toEqual([]);

    store.dispatch(login('B'));
    await flush();
    expect(ids(store)).toEqual([]);

    store.dispatch(login('A'));
    await flush();
    expect(ids(store)).toEqual(['j1']);
  });

  test('anonymous users store nothing', async () => {
    const store = makeStore();
    store.dispatch(addSowerJob(job('j1')));
    await flush();
    expect(Object.keys(mockStore)).toEqual([]);
  });

  test('corrupt stored data is ignored', async () => {
    mockStore[sowerJobsStorageKey('A')] = '{not json';
    const store = makeStore();
    store.dispatch(login('A'));
    await flush();
    expect(ids(store)).toEqual([]);
  });
});
