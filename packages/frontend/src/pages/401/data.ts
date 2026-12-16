import type { GetServerSideProps } from 'next';
import type { NavPageLayoutProps } from '../../features/Navigation';
import ContentSource from '../../lib/content';
import { getNavPageLayoutPropsFromConfig } from '../../lib/common/staticProps';
import type { Config401Props } from './types';
import { GEN3_COMMONS_NAME } from '@gen3/core';

export const Custom401PageGetServerSideProps: GetServerSideProps<
  NavPageLayoutProps
> = async () => {
  try {
    const config401: Config401Props =
      await ContentSource.getContentDatabase().get(
        `${GEN3_COMMONS_NAME}/401.json`,
      );

    return {
      props: {
        ...(await getNavPageLayoutPropsFromConfig()),
        config401: config401,
      },
    };
  } catch (err) {
    console.error(err);
    return {
      props: {
        ...(await getNavPageLayoutPropsFromConfig()),
        config401: {
          content: [
            {
              type: 'markdown',
              text: '# 401: Unauthorized \n User is known but not authorized/activated in the system',
              className: 'text-center',
            },
          ],
        },
      },
    };
  }
};
