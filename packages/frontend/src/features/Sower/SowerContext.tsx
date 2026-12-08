import type { ReactElement, ReactNode } from 'react';
import React, { useEffect, useRef } from 'react';
import {
  isPollableStatus,
  selectSowerJobsList,
  selectUserAuthStatus,
  SowerJobStage,
  SowerJobStatus,
  updateSowerJobStatus,
  useCoreDispatch,
  useCoreSelector,
  useLazyGetMultipleSowerJobStatusQuery,
  useLazyGetSowerJobListQuery,
  useLazyGetSowerOutputQuery,
} from '@gen3/core';
import useJobOutputAction from './useJobOutputAction';
import useSowerJobExpiration from './useSowerJobExpiration';
import useSowerUnknownTimeout from './useSowerUnknownTimeout';
import { useDeepCompareEffect } from 'use-deep-compare';
import { notifications } from '@mantine/notifications';
import type { SowerConfiguration } from './types';

/**
 * Polls the status of all Running and Unknown jobs tracked in the sower slice and
 * dispatches updateSowerJobStatus as statuses change. This drives
 * useJobOutputAction, which fires output callbacks when jobs complete.
 */
const POLL_INTERVAL_MS = 10000;

const useSowerPolling = () => {
  const dispatch = useCoreDispatch();
  const jobs = useCoreSelector(selectSowerJobsList);
  const [trigger, result] = useLazyGetMultipleSowerJobStatusQuery();

  // Unknown jobs may still resolve, so keep polling them until they time out
  // (statusStale), at which point the user must retry.
  const runningIds = jobs
    .filter((j) => isPollableStatus(j.status) && !j.statusStale)
    .map((j) => j.uid);

  const pollerKey = [...runningIds]
    .sort((a, b) => a.localeCompare(b))
    .join(',');

  // Manage our own interval so polling stops immediately when there are no
  // running jobs. RTK Query's built-in pollingInterval keeps the subscription
  // alive even after the trigger list empties.
  useDeepCompareEffect(() => {
    if (runningIds.length === 0) return;
    void trigger(runningIds);
    const id = setInterval(() => {
      void trigger(runningIds);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [pollerKey, trigger, runningIds]);

  useEffect(() => {
    if (!result.isSuccess || !result.currentData) return;
    for (const [uid, response] of Object.entries(result.currentData)) {
      dispatch(
        updateSowerJobStatus({
          jobId: uid,
          status: response.status as SowerJobStatus,
        }),
      );
    }
  }, [result, dispatch]);
};

/**
 * When the user (re)authenticates, fetches the server-side job list and
 * reconciles statuses for any jobs already tracked in the slice. This handles
 * page reloads and reconnects where the server may have advanced a job's
 * status while the client was away.
 */
const useSowerHydration = () => {
  const dispatch = useCoreDispatch();
  const userStatus = useCoreSelector(selectUserAuthStatus);
  const jobs = useCoreSelector(selectSowerJobsList);
  const [fetchJobList] = useLazyGetSowerJobListQuery();
  const prevStatusRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = userStatus;

    if (userStatus !== 'authenticated' || prev === 'authenticated') return;
    if (jobs.length === 0) return;

    void fetchJobList()
      .then(({ data }) => {
        if (!data) return;
        const statusMap = new Map(data.map((j) => [j.uid, j.status]));
        for (const job of jobs) {
          const apiStatus = statusMap.get(job.uid);
          if (apiStatus && apiStatus !== job.status) {
            dispatch(
              updateSowerJobStatus({ jobId: job.uid, status: apiStatus }),
            );
          }
        }
      })
      .catch(() => undefined);
    // jobs intentionally excluded: we only want this to fire on auth transition,
    // not every time a job is added.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userStatus, fetchJobList, dispatch]);
};

/**
 * Shows a notification once per job when it transitions to Failed, whether
 * the failure came from polling, hydration, or the output action stage.
 * Jobs already Failed when the provider mounts (restored from persisted
 * state) are not re-notified.
 */
const useSowerFailureNotifications = () => {
  const jobs = useCoreSelector(selectSowerJobsList);
  const notifiedRef = useRef<Set<string> | null>(null);
  const [fetchOutput] = useLazyGetSowerOutputQuery();

  useEffect(() => {
    if (notifiedRef.current === null) {
      notifiedRef.current = new Set(
        jobs
          .filter((j) => j.status === SowerJobStatus.Failed)
          .map((j) => j.uid),
      );
      return;
    }
    for (const job of jobs) {
      if (
        job.status !== SowerJobStatus.Failed ||
        notifiedRef.current.has(job.uid)
      )
        continue;
      notifiedRef.current.add(job.uid);
      if (job.actions.errorAction) {
        console.warn('useSowerFailureNotifications');
      } else
        notifications.show({
          id: `sower-failed-${job.uid}`,
          title: 'Job Failed',
          message:
            (job.outputGUID ?? job.stage === SowerJobStage.SendJobOutput)
              ? `${job.name} finished, but its output could not be processed`
              : `${job.name} failed`,
          color: 'red',
        });
    }
  }, [jobs]);
};

export const SowerProvider = ({
  children,
  config = {},
}: {
  children: ReactNode;
  config?: SowerConfiguration;
}): ReactElement => {
  useSowerJobExpiration(config);
  useSowerUnknownTimeout(config);
  useSowerPolling();
  useSowerHydration();
  useJobOutputAction();
  useSowerFailureNotifications();
  return <>{children}</>;
};
