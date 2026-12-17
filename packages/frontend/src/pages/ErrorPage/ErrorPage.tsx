import React from 'react';
import Image from 'next/image';
import { Button } from '@mantine/core';
import { useRouter } from 'next/router';
import { NavPageLayout } from '../../features/Navigation';
import TextContent from '../../components/Content/TextContent';
import { withBasePath } from '../../utils/strings';
import type { ErrorPageProps } from './types';

/**
 * Generic, config driven error page (401, 403, 404, ...).
 */
const ErrorPage = ({
  headerProps,
  footerProps,
  config,
  defaultHeaderMetadata,
}: ErrorPageProps) => {
  const { basePath } = useRouter();

  return (
    <NavPageLayout
      {...{ headerProps, footerProps }}
      headerMetadata={{
        ...defaultHeaderMetadata,
        ...config?.headerMetadata,
      }}
    >
      <div className="w-full max-w-[500px] m-auto text-center">
        {config?.topIcon && (
          <div className="bg-white rounded-lg inline-block p-3">
            <Image
              src={withBasePath(basePath, config.topIcon.src)}
              alt={config.topIcon.alt}
              width={36}
              height={36}
            />
          </div>
        )}
        {config?.content?.map((content, index) => (
          <TextContent key={index} {...content} />
        ))}
        {config?.button && (
          <Button
            component="a"
            variant={config.button.variant}
            href={config.button.href}
            target="_blank"
            className="mt-3"
          >
            {config.button.text}
          </Button>
        )}
      </div>
    </NavPageLayout>
  );
};

export default ErrorPage;
