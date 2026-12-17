import type { NavPageLayoutProps } from '../../features/Navigation';
import type { ErrorPageConfig } from '../ErrorPage/types';

export type Config404Props = ErrorPageConfig;

export interface Custom404PageProps extends NavPageLayoutProps {
  config404?: Config404Props;
}
