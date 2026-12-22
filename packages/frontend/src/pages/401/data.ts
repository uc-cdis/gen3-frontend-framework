import type { GetServerSideProps } from 'next';
import { createErrorPageGetServerSideProps } from '../ErrorPage/data';
import type { ErrorPageConfig } from '../ErrorPage/types';
import type { NavPageLayoutProps } from '../../features/Navigation';

export const Custom401PageGetServerSideProps: GetServerSideProps<
  NavPageLayoutProps & Record<'config401', ErrorPageConfig>
> = createErrorPageGetServerSideProps(
  '401',
  'config401',
  '# 401: Unauthorized \n User is known but not authorized/activated in the system',
);
