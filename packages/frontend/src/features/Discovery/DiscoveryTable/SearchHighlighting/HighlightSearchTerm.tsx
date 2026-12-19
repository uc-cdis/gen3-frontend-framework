import React from 'react';
import { tokenizeForSearch } from '../../DataLoaders/MDSAllLocal/keywordSearch';

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Underlines each word of the search input wherever it occurs in the value,
 * ignoring case: "ACME 0.2" marks "ACME" and "0.2" in "ACME Registry 0.2.0".
 */
const HighlightSearchTerm = (
  value: string | string[] | undefined,
  searchTerm: string,
) => {
  if (!value) return;
  if (Array.isArray(value)) {
    value = value.join(', ').replace(/  +/g, ' ');
  }
  if (typeof value !== 'string') return <>{value}</>;

  const terms = tokenizeForSearch(searchTerm ?? '')
    // longest first, so "0.2.0" wins over "0" in the alternation
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (terms.length === 0) return <>{value}</>;

  // the capturing group keeps the matches in split()'s output, at odd indexes
  const pieces = value.split(new RegExp(`(${terms.join('|')})`, 'gi'));
  if (pieces.length === 1) return <>{value}</>;

  return (
    <>
      {pieces.map((piece, index) =>
        index % 2 === 1 ? (
          <span key={index} className="font-bold underline">
            {piece}
          </span>
        ) : (
          piece
        ),
      )}
    </>
  );
};

export default HighlightSearchTerm;
