import type { NavPageLayoutProps } from '../../features/Navigation';

export interface StaticConfigPageProps extends NavPageLayoutProps {
  title: string;
  description?: string;
  /** already sanitized on the server */
  html: string;
  className?: string;
}
