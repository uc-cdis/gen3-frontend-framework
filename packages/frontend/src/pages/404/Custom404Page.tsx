import React from 'react';
import ErrorPage from '../ErrorPage/ErrorPage';
import type { Custom404PageProps } from './types';

const Custom404Page = ({ config404, ...layoutProps }: Custom404PageProps) => (
  <ErrorPage
    {...layoutProps}
    config={config404}
    defaultHeaderMetadata={{
      title: '404: Page Not Found',
      content: '404',
      key: 'gen3-page-not-found',
    }}
  />
);

export default Custom404Page;
