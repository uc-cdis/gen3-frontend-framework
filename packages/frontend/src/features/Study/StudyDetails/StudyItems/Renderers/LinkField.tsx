import type { ReactElement } from 'react';
import React from 'react';
import Link from 'next/link';
import { Text } from '@mantine/core';
import { toSafeUrl } from './safeUrl';

/**
 * Renders a single formatted link
 *
 * @param {string} linkValue - A string of a URL
 * @returns {ReactElement} Returns a formatted link
 */
const LinkField = (linkValue: string): ReactElement => {
  const href = toSafeUrl(linkValue);
  // unsupported schemes (e.g. javascript:) are shown as plain text, not a link
  if (!href) return <Text size="sm">{linkValue}</Text>;
  return (
    <Link href={href} className="text-right" target="_blank" rel="noreferrer">
      <Text c="utility.0" className="underline" size="sm">
        {linkValue}
      </Text>
    </Link>
  );
};

export default LinkField;
