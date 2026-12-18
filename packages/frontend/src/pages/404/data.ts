import type { GetServerSideProps } from 'next';
import { createErrorPageGetServerSideProps } from '../ErrorPage/data';
import type { ErrorPageConfig } from '../ErrorPage/types';
import type { NavPageLayoutProps } from '../../features/Navigation';

export const Custom404PageGetServerSideProps: GetServerSideProps<
  NavPageLayoutProps & Record<'config404', ErrorPageConfig>
> = createErrorPageGetServerSideProps(
  '404',
  'config404',
  "# 404: Page Not Found \n Sorry, we couldn't find the page you were looking for.",
);
