import type { NavPageLayoutProps } from '../../features/Navigation';
import type { ErrorPageConfig } from '../ErrorPage/types';

export type Config401Props = ErrorPageConfig;

export interface Custom401PageProps extends NavPageLayoutProps {
  config401?: Config401Props;
}
