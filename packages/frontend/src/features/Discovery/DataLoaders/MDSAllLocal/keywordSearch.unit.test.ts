import MiniSearch from 'minisearch';
import {
  buildKeywordQuery,
  keywordSearchOptions,
  processTerm,
  tokenizeForIndex,
  tokenizeForSearch,
} from './keywordSearch';
import { SearchCombination } from '../../Search/types';
import type { SearchTerms } from '../../types';

const description = (release: string) =>
  'The ACME Registry is a multi-institutional registry of clinical and ' +
  `genomic data. This page describes release ${release}.`;

const record = (guid: string, fullName: string, release: string) => ({
  guid,
  full_name: fullName,
  study_description: description(release),
});

// release records of a registry, and one other study
const records = [
  record('ACME_0_1_0', 'ACME Registry 0.1.0', '0.1.0'),
  record('ACME_0_2_0', 'ACME Registry 0.2.0', '0.2.0'),
  record('ACME_1_2_0', 'ACME Registry 1.2.0', '1.2.0'),
  record('ACME_2_0_0', 'ACME Registry 2.0.0', '2.0.0'),
  record('ACME_2_2_0', 'ACME Registry 2.2.0', '2.2.0'),
  record('ACME_10_2', 'ACME Registry 10.2', '10.2'),
  record('ACME_20_2', 'ACME Registry 20.2', '20.2'),
  record('ACME_PUBLIC_2', 'ACME Registry Public 2.0.1', '2.0.1'),
  record('ACME_PUBLIC_17', 'ACME Registry Public 17.0', '17.0'),
  {
    guid: 'XYZ_CRC_1_1',
    full_name: 'ACME-XYZ CRC 1.1',
    study_description: 'A colorectal cancer cohort.',
  },
];

const search = (
  query: string,
  operator: SearchCombination = SearchCombination.and,
): string[] => {
  const miniSearch = new MiniSearch({
    fields: ['study_description', 'full_name'],
    storeFields: ['guid'],
    idField: 'guid',
    tokenize: tokenizeForIndex,
    processTerm,
    searchOptions: keywordSearchOptions(operator),
  });
  miniSearch.addAll(records);
  return miniSearch
    .search(query)
    .map((result) => result.id as string)
    .sort();
};

const searchTerms = (keywords: string[]): SearchTerms => ({
  keyword: { keywords, operator: SearchCombination.and },
  advancedSearchTerms: { operation: SearchCombination.and, filters: {} },
});

describe('tokenizeForIndex', () => {
  it('keeps versions and hyphenated words whole and adds their parts', () => {
    expect(
      tokenizeForIndex('ACME-XYZ release 0.2.0, multi-institutional.'),
    ).toEqual([
      'ACME-XYZ',
      'ACME',
      'XYZ',
      'release',
      '0.2.0',
      '0',
      '2',
      '0',
      'multi-institutional',
      'multi',
      'institutional',
    ]);
  });

  it('splits on underscores and other punctuation', () => {
    expect(tokenizeForIndex('ACME_PUBLIC_2 (data: yes)')).toEqual([
      'ACME',
      'PUBLIC',
      '2',
      'data',
      'yes',
    ]);
  });
});

describe('tokenizeForSearch', () => {
  it('does not split a version into its numbers', () => {
    expect(tokenizeForSearch(' ACME  0.2.0 ')).toEqual(['ACME', '0.2.0']);
  });

  it('drops dots and hyphens at the edges of a word', () => {
    expect(tokenizeForSearch('0.2. -xyz')).toEqual(['0.2', 'xyz']);
  });
});

describe('keyword search over Discovery records', () => {
  it('finds only the release with that version', () => {
    expect(search('0.2.0')).toEqual(['ACME_0_2_0']);
  });

  it('matches the last word as a prefix while typing', () => {
    expect(search('0.2')).toEqual(['ACME_0_2_0']);
    expect(search('2.0')).toEqual(['ACME_2_0_0', 'ACME_PUBLIC_2']);
  });

  it('requires every word to match', () => {
    expect(search('public 2.0')).toEqual(['ACME_PUBLIC_2']);
    expect(search('ACME 0.2')).toEqual(['ACME_0_2_0']);
    expect(search('registry xyz')).toEqual([]);
  });

  it('matches any word with operator OR', () => {
    expect(search('0.1.0 0.2.0', SearchCombination.or)).toEqual([
      'ACME_0_1_0',
      'ACME_0_2_0',
    ]);
  });

  it('ignores case and finds parts of hyphenated words', () => {
    expect(search('xyz')).toEqual(['XYZ_CRC_1_1']);
    expect(search('Institutional')).toHaveLength(records.length - 1);
  });

  it('finds every record with a common word', () => {
    expect(search('registry')).toHaveLength(records.length - 1);
  });
});

describe('buildKeywordQuery', () => {
  it('joins all words of the search input', () => {
    expect(buildKeywordQuery(searchTerms(['ACME', '', '0.2.0']))).toBe(
      'ACME 0.2.0',
    );
  });

  it('returns undefined without words', () => {
    expect(buildKeywordQuery(searchTerms(['', '']))).toBeUndefined();
    expect(buildKeywordQuery(searchTerms([]))).toBeUndefined();
  });
});
