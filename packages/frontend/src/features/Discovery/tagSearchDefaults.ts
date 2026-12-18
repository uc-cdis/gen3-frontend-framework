import type { SearchConfig } from './types';

/**
 * The tags selected when the page opens: tagSearchDropdown.defaultSelectedTags, as the
 * { [tag]: true } map that the tag filter uses.
 */
export const getDefaultSelectedTags = (
  search?: SearchConfig,
): { [key: string]: boolean } =>
  Object.fromEntries(
    (search?.tagSearchDropdown?.defaultSelectedTags ?? []).map((tag) => [
      tag,
      true,
    ]),
  );

/** Whether the tag panel is open when the page opens (tagSearchDropdown.defaultOpen). */
export const getDefaultTagPanelOpen = (search?: SearchConfig): boolean =>
  search?.tagSearchDropdown?.defaultOpen ?? false;
