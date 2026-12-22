import React from 'react';
import ErrorPage from '../ErrorPage/ErrorPage';
import type { Custom403PageProps } from './types';

const Custom403Page = ({ config403, ...layoutProps }: Custom403PageProps) => (
  <ErrorPage
    {...layoutProps}
    config={config403}
    defaultHeaderMetadata={{
      title: '403: Not Authorized',
      content: '403',
      key: 'gen3-not-authorized',
    }}
  />
);

export default Custom403Page;
