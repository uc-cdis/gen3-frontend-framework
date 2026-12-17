import { createGen3App } from '@gen3/core';
import CohortComparisonApp from './CohortComparisonApp';

export const CohortComparisonAppName = 'CohortComparison'; // route name of the app

export const registerCohortComparisonApp = () =>
  createGen3App({
    App: CohortComparisonApp,
    name: CohortComparisonAppName,
    version: 'v1.0.0',
    requiredEntityTypes: [],
  });
