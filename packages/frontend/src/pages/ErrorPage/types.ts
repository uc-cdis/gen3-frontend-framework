import type { ButtonVariant } from '@mantine/core';
import type { NavPageLayoutProps } from '../../features/Navigation';
import type { TextContentProps } from '../../components/Content/TextContent';
import type { Gen3AppConfigData } from '../../lib/content/types';

export interface ErrorPageConfig extends Gen3AppConfigData {
  content?: ReadonlyArray<TextContentProps>;
  topIcon?: {
    src: string;
    alt: string;
  };
  button?: {
    href: string;
    variant?: ButtonVariant;
    text: string;
  };
}

export interface ErrorPageProps extends NavPageLayoutProps {
  config?: ErrorPageConfig;
  /** Default header metadata, overridable by config.headerMetadata */
  defaultHeaderMetadata: {
    title: string;
    content: string;
    key: string;
  };
}
