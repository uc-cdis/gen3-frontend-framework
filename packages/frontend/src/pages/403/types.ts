import type { NavPageLayoutProps } from '../../features/Navigation';
import type { ErrorPageConfig } from '../ErrorPage/types';

export type Config403Props = ErrorPageConfig;

export interface Custom403PageProps extends NavPageLayoutProps {
  config403?: Config403Props;
}
