import { renderHook } from '@testing-library/react';
import type { LoginStatus } from '@gen3/core';
import { useManageSession } from '../hooks';

// only useManageSession is under test; stub the server-side token helpers' deps
jest.mock('jose', () => ({}));
jest.mock('cookies-next', () => ({}));
jest.mock('../../auth/utils', () => ({}));
jest.mock('swr', () => ({ __esModule: true, default: jest.fn() }));

describe('useManageSession', () => {
  it('starts pending', () => {
    const { result } = renderHook(() => useManageSession('not present'));
    expect(result.current.pending).toBe(true);
    expect(result.current.status).toBe('not present');
  });

  it('keeps an issued session while /user is revalidating', () => {
    const { result, rerender } = renderHook(
      ({ userStatus }: { userStatus: LoginStatus }) =>
        useManageSession(userStatus),
      { initialProps: { userStatus: 'authenticated' as LoginStatus } },
    );
    expect(result.current).toMatchObject({ status: 'issued', pending: false });

    rerender({ userStatus: 'pending' });
    expect(result.current).toMatchObject({ status: 'issued', pending: false });

    rerender({ userStatus: 'unauthenticated' });
    expect(result.current).toMatchObject({ status: 'invalid', pending: false });
  });

  it('is pending while the first /user request is in flight', () => {
    const { result } = renderHook(() => useManageSession('pending'));
    expect(result.current).toMatchObject({
      status: 'not present',
      pending: true,
    });
  });
});
