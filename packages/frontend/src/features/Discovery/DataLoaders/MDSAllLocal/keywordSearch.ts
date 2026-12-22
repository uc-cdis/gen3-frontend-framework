import type { SearchOptions } from 'minisearch';
import type { SearchTerms } from '../../types';
import { SearchCombination } from '../../Search/types';

// A word is a run of letters, digits, dots and hyphens: "0.2.0", "10.1" and
// "ACME-XYZ" stay whole. Everything else (spaces, underscores, commas, ...)
// separates words.
const WORD_SEPARATOR = /[^\p{L}\p{N}.-]+/u;
const WORD_PART_SEPARATOR = /[.-]+/;
const EDGE_DOTS_AND_HYPHENS = /^[.-]+|[.-]+$/g;

const words = (text: string): string[] =>
  text
    .split(WORD_SEPARATOR)
    .map((word) => word.replace(EDGE_DOTS_AND_HYPHENS, ''))
    .filter((word) => word.length > 0);

/**
 * Splits indexed text into words, and also indexes the parts of a word with
 * dots or hyphens: "multi-institutional" is found by "institutional", and
 * "0.2.0" by "0.2.0" as well as by "2".
 */
export const tokenizeForIndex = (text: string): string[] =>
  words(text).flatMap((word) => {
    const parts = word.split(WORD_PART_SEPARATOR).filter((p) => p.length > 0);
    return parts.length > 1 ? [word, ...parts] : [word];
  });

/**
 * Splits the search input into whole words only, so "0.2.0" searches for that
 * version and not for any record that contains a 0 or a 2.
 */
export const tokenizeForSearch = (text: string): string[] => words(text);

export const processTerm = (term: string): string | null => {
  const lowered = term.toLowerCase();
  return lowered.length > 0 ? lowered : null;
};

/**
 * Every word must match (or, with operator OR, any word). The last word
 * matches as a prefix, so results narrow while the user types ("0.2" finds
 * "0.2.0"). No fuzzy matching: on version numbers it only adds noise.
 */
export const keywordSearchOptions = (
  operator: SearchCombination = SearchCombination.and,
): SearchOptions => ({
  tokenize: tokenizeForSearch,
  processTerm,
  combineWith: operator === SearchCombination.or ? 'OR' : 'AND',
  prefix: (_term, index, terms) => index === terms.length - 1,
  fuzzy: false,
});

/** The whole search input as one query string, or undefined when empty. */
export const buildKeywordQuery = (terms: SearchTerms): string | undefined => {
  const query = (terms.keyword.keywords ?? [])
    .filter((x) => x.length > 0)
    .join(' ')
    .trim();
  return query.length > 0 ? query : undefined;
};
