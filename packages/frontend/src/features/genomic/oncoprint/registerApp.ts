import { createGen3App } from '@gen3/core';
import OncoprintApp from './OncoprintApp';

const _APP_NAME = 'Oncoprint';
const _APP_VERSION = '1.0.0';

export const registerOncoprintApp = () =>
  createGen3App({
    App: OncoprintApp,
    name: _APP_NAME,
    version: _APP_VERSION,
    requiredEntityTypes: [],
  });

export const OncoprintAppName = _APP_NAME;
