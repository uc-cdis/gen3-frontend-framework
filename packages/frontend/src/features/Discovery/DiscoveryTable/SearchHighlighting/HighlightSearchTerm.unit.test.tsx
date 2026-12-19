import React from 'react';
import { render } from '@testing-library/react';
import HighlightSearchTerm from './HighlightSearchTerm';

const highlighted = (value: string | string[], searchTerm: string) => {
  const { container } = render(
    <div>{HighlightSearchTerm(value, searchTerm)}</div>,
  );
  return {
    text: container.textContent,
    marks: Array.from(container.querySelectorAll('span')).map(
      (span) => span.textContent,
    ),
  };
};

describe('HighlightSearchTerm', () => {
  it('marks every word of the search input, ignoring case', () => {
    expect(highlighted('ACME Registry 0.2.0', 'acme 0.2')).toEqual({
      text: 'ACME Registry 0.2.0',
      marks: ['ACME', '0.2'],
    });
  });

  it('prefers the longest word where words overlap', () => {
    expect(highlighted('release 0.2.0', '0 0.2.0').marks).toEqual(['0.2.0']);
  });

  it('marks every occurrence and treats regex characters literally', () => {
    expect(highlighted(['a.b', 'axb a.b'], 'a.b').marks).toEqual([
      'a.b',
      'a.b',
    ]);
  });

  it('leaves the value as it is without a match or search input', () => {
    expect(highlighted('ACME Registry', 'xyz')).toEqual({
      text: 'ACME Registry',
      marks: [],
    });
    expect(highlighted('ACME Registry', '').marks).toEqual([]);
  });
});
