import type { GetServerSideProps } from 'next';
import { createErrorPageGetServerSideProps } from '../ErrorPage/data';
import type { ErrorPageConfig } from '../ErrorPage/types';
import type { NavPageLayoutProps } from '../../features/Navigation';

export const Custom403PageGetServerSideProps: GetServerSideProps<
  NavPageLayoutProps & Record<'config403', ErrorPageConfig>
> = createErrorPageGetServerSideProps(
  '403',
  'config403',
  '# 403: Not Authorized \n You are not authorized to access this page. If you believe this is an error, contact your administrator or support.',
);
