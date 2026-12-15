import React from 'react';
import type { IconType } from 'react-icons';
import {
  FaBookOpen,
  FaChartSimple,
  FaCommentDots,
  FaFile,
  FaFlask,
  FaImage,
  FaLaptop,
  FaPlus,
  FaTableList,
  FaUser,
  FaWrench,
} from 'react-icons/fa6';
import { LuClipboardPen } from 'react-icons/lu';
import { DefaultIcon, IndexFileIcon, NotationIcon } from './CategoryIcons';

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
// Glyph drawn in the node circle, by category
const CATEGORY_ICON_MAP: Record<string, IconType> = {
  administrative: FaBookOpen,
  case: FaBookOpen,
  study_administration: FaCommentDots,
  analysis: FaChartSimple,
  biospecimen: FaFlask,
  clinical: FaPlus,
  medical_history: FaPlus,
  clinical_assessment: LuClipboardPen,
  data_file: FaFile,
  internal: FaFile,
  data_observations: FaLaptop,
  experimental_methods: FaWrench,
  imaging: FaImage,
  index_file: IndexFileIcon,
  metadata_file: FaTableList,
  notation: NotationIcon,
  annotation: NotationIcon,
  subject_characteristics: FaUser,
};
const DEFAULT_NODE_COLOR = '#9b9b9b';

export const getCategoryColor = (category?: string): string =>
  CATEGORY_COLOR_MAP[category ?? ''] ?? DEFAULT_NODE_COLOR;

export const getCategoryIcon = (category?: string): IconType =>
  CATEGORY_ICON_MAP[category ?? ''] ?? DefaultIcon;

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
