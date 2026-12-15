import React from 'react';
import { snakeCaseToLabel } from './utils';
import { Avatar } from '@mantine/core';
import { getCategoryIcon } from './categoryStyle';

interface CategoryHeaderProps {
  category: string;
}
const CategoryHeader = ({ category }: CategoryHeaderProps) => {
  const Icon = getCategoryIcon(category);
  return (
    <h3
      className="flex text-secondary-contrast font-bold font-size-md bg-secondary mb-0 justify-between h-16 uppercase"
      id={category}
    >
      <span className="flex items-center ml-4">
        <Avatar
          variant="light"
          size="md"
          color="accent.4"
          radius="xl"
          style={{ '--avatar-bg': 'var(--mantine-color-accent-0' }}
        >
          <Icon
            size={28}
            className="text-primary-contrast.4"
            aria-hidden="true"
          />
        </Avatar>
        <span className="ml-4">{snakeCaseToLabel(category)}</span>
      </span>
    </h3>
  );
};

CategoryHeader.displayName = 'CategoryHeader';

export default CategoryHeader;
