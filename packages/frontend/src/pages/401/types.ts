import { type NavPageLayoutProps } from '../../features/Navigation';
import type { TextContentProps } from '../../components/Content/TextContent';
import type { Gen3AppConfigData } from '../../lib/content/types';
import { type ButtonVariant } from '@mantine/core';

export interface Config401Props extends Gen3AppConfigData {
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

//& 401Props;
export interface Custom401PageProps extends NavPageLayoutProps {
  config401: Config401Props;
}
