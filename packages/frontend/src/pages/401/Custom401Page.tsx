import React from 'react';
import ErrorPage from '../ErrorPage/ErrorPage';
import type { Custom401PageProps } from './types';

const Custom401Page = ({ config401, ...layoutProps }: Custom401PageProps) => (
  <ErrorPage
    {...layoutProps}
    config={config401}
    defaultHeaderMetadata={{
      title: '401: Unauthorized',
      content: '401',
      key: 'gen3-not-authenticated',
    }}
  />
);

export default Custom401Page;
