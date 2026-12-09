import React from 'react';
import { NavPageLayout } from '../../features/Navigation';
import type { StaticConfigPageProps } from './types';

const StaticConfigPage = ({
  headerProps,
  footerProps,
  title,
  description,
  html,
  className = '',
}: StaticConfigPageProps) => (
  <NavPageLayout
    {...{ headerProps, footerProps }}
    headerMetadata={{
      title,
      content: description ?? title,
      key: 'gen3-static-config-page',
    }}
  >
    <div
      className={`gen3-static-page w-full ${className}`}
      // sanitized server-side in StaticConfigPageGetServerSideProps
      dangerouslySetInnerHTML={{ __html: html }}
    />
  </NavPageLayout>
);

export default StaticConfigPage;
