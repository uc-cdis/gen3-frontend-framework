import type { JSONObject } from '@gen3/core';
import type { TagData, TagsConfig } from './types';

// function given a Object and key as input will check if the key is present in the object
// if present return the value of the key else return undefined
export const getStringValueFromJSONObject = (
  objectData?: JSONObject,
  key?: string,
): string | undefined => {
  return key && objectData ? (objectData[key] as string) : undefined;
};

export interface TagDisplayInfo {
  color: string;
  display: boolean;
  label: string;
}

const DEFAULT_COLOR = 'gray';

export const getTagInfo = (
  tagData: TagData,
  tagsConfig?: TagsConfig,
): TagDisplayInfo => {
  const categoryConfig = tagsConfig?.tagCategories.find(
    (category) => category.name === tagData.category,
  );

  // category missing or not configured: an unknown tag
  if (!categoryConfig) {
    return {
      color: tagData.category === undefined ? 'darkgray' : DEFAULT_COLOR,
      display: tagsConfig?.showUnknownTags ?? false,
      label: tagData.name,
    };
  }

  // configured category: shown unless the config explicitly hides it
  return {
    color: categoryConfig.color || DEFAULT_COLOR,
    display: categoryConfig.display ?? true,
    label: categoryConfig.displayName || tagData.name,
  };
};
