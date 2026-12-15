import React from 'react';
import { getIcon } from '@iconify-icon/react';
import type { IconType } from 'react-icons';

const CATEGORY_COLOR_MAP: Record<string, string> = {
  administrative: '#8c38e0',
  biospecimen: '#27AE60',
  clinical: '#FF7F15',
  data_file: '#437400',
  index_file: '#26D9B1',
  notation: '#d12c1a',
  annotation: '#d12c1a',
  data_observations: '#26D9B1',
  medical_history: '#037496',
  case: '#8c38e0',
  experiment: '#FF7F15',
  analysis: '#26D9B1',
  internal: '#555555',
  clinical_assessment: '#3283C8',
  metadata_file: '#F4B940',
  experimental_methods: '#E74C3C',
  imaging: '#7EC500',
  study_administration: '#733EA3',
  subject_characteristics: '#05B8EE',
};
const DEFAULT_NODE_COLOR = '#9b9b9b';

export const getCategoryColor = (category?: string): string =>
  CATEGORY_COLOR_MAP[category ?? ''] ?? DEFAULT_NODE_COLOR;

// Icons of the commons' own icon set (config/icons/dataDictionary), registered
// at startup under the prefix below, named after the category with dashes
const CONFIGURED_ICON_PREFIX = 'dataDictionary';
const configuredIcons = new Map<string, IconType>();

/** The icon of the commons' icon set with this name, if it has one */
const getConfiguredIcon = (name: string): IconType | undefined => {
  const cached = configuredIcons.get(name);
  if (cached) return cached;
  // the icon set draws in the current colour on a transparent background
  const data = getIcon(`${CONFIGURED_ICON_PREFIX}:${name}`);
  if (!data) return undefined;
  const { body, left = 0, top = 0, width = 20, height = 20 } = data;
  const ConfiguredIcon: IconType = ({
    size = 10,
    color = 'currentColor',
    ...props
  }) => (
    <svg
      viewBox={`${left} ${top} ${width} ${height}`}
      width={size}
      height={size}
      color={color}
      {...(props as React.SVGProps<SVGSVGElement>)}
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
  configuredIcons.set(name, ConfiguredIcon);
  return ConfiguredIcon;
};

/** Draws nothing, for a commons whose icon set has no default icon */
const NoIcon: IconType = () => null;

/**
 * The icon of a category from the commons' icon set, or the set's default icon
 * if it has none for the category.
 */
export const getCategoryIcon = (category?: string): IconType =>
  getConfiguredIcon((category ?? '').replace(/_/g, '-')) ??
  getConfiguredIcon('default') ??
  NoIcon;

interface CategoryBadgeProps {
  category?: string;
  /** diameter in px */
  size?: number;
}

/** A round badge with the category's color and icon, for use outside the svg */
export const CategoryBadge = ({ category, size = 20 }: CategoryBadgeProps) => {
  const Icon = getCategoryIcon(category);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: getCategoryColor(category),
      }}
    >
      <Icon
        size={size / 2}
        color="#ffffff"
        aria-hidden="true"
      />
    </span>
  );
};
