import type { GetServerSideProps } from 'next';
import { GEN3_COMMONS_NAME } from '@gen3/core';
import type { NavPageLayoutProps } from '../../features/Navigation';
import ContentSource from '../../lib/content';
import { getNavPageLayoutPropsFromConfig } from '../../lib/common/staticProps';
import { ContentType } from '../../components/Content/TextContent';
import type { ErrorPageConfig } from './types';

/**
 * Creates a getServerSideProps that loads `<commons>/<code>.json` and returns it
 * as the prop `configKey`; falls back to `fallbackText` if it cannot be loaded.
 */
export const createErrorPageGetServerSideProps =
  <K extends string>(
    code: string,
    configKey: K,
    fallbackText: string,
  ): GetServerSideProps<NavPageLayoutProps & Record<K, ErrorPageConfig>> =>
  async () => {
    let config: ErrorPageConfig;
    try {
      config = await ContentSource.getContentDatabase().get(
        `${GEN3_COMMONS_NAME}/${code}.json`,
      );
    } catch (err) {
      console.error(err);
      config = {
        content: [
          {
            type: ContentType.Markdown,
            text: fallbackText,
            className: 'text-center',
          },
        ],
      };
    }
    return {
      props: {
        ...(await getNavPageLayoutPropsFromConfig()),
        [configKey]: config,
      } as NavPageLayoutProps & Record<K, ErrorPageConfig>,
    };
  };
