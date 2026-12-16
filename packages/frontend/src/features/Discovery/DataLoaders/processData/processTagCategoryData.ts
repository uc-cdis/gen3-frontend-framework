import type { JSONObject } from '@gen3/core/server';
import type { DiscoveryIndexConfig } from '../../types';

interface Category {
  name: string;
  displayName?: string;
  display?: boolean; // shown unless explicitly false
  color?: string;
}
interface CategoryData {
  categoryDisplayName: string;
  category: string;
  color: string;
  tags: string[];
}
interface tag {
  category: string;
  name: string;
}

const processTagCategoryData = (
  data: Array<JSONObject>,
  discoveryConfig: DiscoveryIndexConfig,
) => {
  const allCategoryData: CategoryData[] = [];
  const getTagsInCategory = (category: Category) => {
    if (!data?.length) {
      return [];
    }
    const tagMap: { [key: string]: number } = {};
    const tagField = discoveryConfig.minimalFieldMapping.tagsListField;
    data.forEach((study) => {
      if (Array.isArray(study[tagField])) {
        (study[tagField] as unknown as tag[]).forEach(
          (tag: tag | null | undefined) => {
            if (tag && tag.category === category.name) {
              tagMap[tag.name] = 1;
            }
          },
        );
      }
    });
    const tagArray = Object.keys(tagMap).sort((a, b) => a.localeCompare(b));
    return tagArray;
  };

  (discoveryConfig.tags?.tagCategories ?? []).map((category: Category) => {
    let categoryDisplayName = category.displayName;
    if (!categoryDisplayName) {
      // Capitalize category name
      const categoryWords = category.name
        .split('_')
        .map((x) => x.toLowerCase());
      categoryWords[0] =
        categoryWords[0].charAt(0).toUpperCase() + categoryWords[0].slice(1);
      categoryDisplayName = categoryWords.join(' ');
    }
    const tagsInCategory = getTagsInCategory(category);
    const categoryData = {
      categoryDisplayName: categoryDisplayName,
      category: category.name,
      color: category.color ?? 'gray',
      tags: tagsInCategory,
    };
    if (category.display ?? true) {
      allCategoryData.push(categoryData);
    }
  });
  return allCategoryData;
};

export default processTagCategoryData;
