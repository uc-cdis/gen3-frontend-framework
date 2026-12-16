import React from 'react';
import { NavPageLayout } from '../../features/Navigation';
import type { Custom401PageProps } from './types';
import TextContent from '../../components/Content/TextContent';
import Image from 'next/image';
import { Button } from '@mantine/core';

import { useRouter } from 'next/router';
import { withBasePath } from '../../utils/strings';

const Custom401Page = ({
  headerProps,
  footerProps,
  config401,
}: Custom401PageProps) => {
  const { basePath } = useRouter();

  return (
    <NavPageLayout
      {...{ headerProps, footerProps }}
      headerMetadata={{
        title: '401: Unauthorized',
        content: '401',
        key: 'gen3-not-authenticated',
        ...(config401?.headerMetadata ? config401.headerMetadata : {}),
      }}
    >
      <div className="w-full max-w-[500px] m-auto text-center">
        {config401?.topIcon && (
          <div className="bg-white rounded-lg inline-block p-3">
            <Image
              src={withBasePath(basePath, config401.topIcon.src)}
              alt={config401.topIcon.alt}
              width={36}
              height={36}
            />
          </div>
        )}
        {config401?.content?.map((content, index) => (
          <TextContent {...content} key={index} />
        ))}
        {config401?.button && (
          <Button
            component="a"
            variant={config401.button.variant}
            href={config401.button.href}
            target="_blank"
            className="mt-3"
          >
            {config401.button.text}
          </Button>
        )}
      </div>
    </NavPageLayout>
  );
};

export default Custom401Page;
