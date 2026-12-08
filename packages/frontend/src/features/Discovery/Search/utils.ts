import type { SearchTerms } from '../types';

//  function to check if search terms are empty
export const hasSearchTerms = (searchTerms: SearchTerms): boolean => {
  return (
    (searchTerms &&
      searchTerms.keyword.keywords &&
      searchTerms.keyword.keywords.length > 0 &&
      searchTerms.keyword.keywords[0] != '') ||
    (searchTerms.advancedSearchTerms?.filters &&
      Object.values(searchTerms.advancedSearchTerms.filters).some(
        (selectedValues) => {
          return (
            selectedValues &&
            Object.values(selectedValues).some((selected) => selected)
          );
        },
      ))
  );
};
