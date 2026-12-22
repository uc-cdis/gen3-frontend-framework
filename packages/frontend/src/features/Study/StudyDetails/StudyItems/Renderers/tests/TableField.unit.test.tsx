import { render, within } from '../../../../../../utils/testing';
import type { JSONObject, JSONValue } from '@gen3/core';
import TableField from '../TableField';
import { createFieldRendererElement } from '../../StudyItems';
import { toSafeUrl } from '../safeUrl';

// the download list (and the session code it imports) is not used here
jest.mock('../DataDownloadListField', () => ({
  __esModule: true,
  default: () => null,
}));

const sites: JSONValue = [
  {
    site: 'Northfield Example Hospital',
    abbreviation: 'NEH',
    patients: 12345,
    url: 'https://example.org/neh',
    investigators: ['Alex Sample'],
  },
  {
    site: 'Southbank Test Clinic',
    abbreviation: 'STC',
    patients: 678,
    investigators: ['Jamie Placeholder', 'Robin Mock'],
  },
];

const tableText = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.querySelectorAll('th, td')).map((c) => c.textContent),
  );

describe('TableField', () => {
  it('an array of objects with columns: one row per object, in column order', () => {
    const { container, getByRole } = render(
      TableField(sites, 'Participating sites', {
        columns: [
          { field: 'abbreviation', label: 'Abbr.' },
          { field: 'site', label: 'Site' },
          { field: 'patients', label: 'Patients', type: 'number' },
          { field: 'investigators', label: 'Investigators' },
          { field: 'url', label: 'Website', type: 'link' },
        ],
      }),
    );
    expect(tableText(container)).toEqual([
      ['Abbr.', 'Site', 'Patients', 'Investigators', 'Website'],
      [
        'NEH',
        'Northfield Example Hospital',
        (12345).toLocaleString(),
        'Alex Sample',
        'https://example.org/neh',
      ],
      [
        'STC',
        'Southbank Test Clinic',
        (678).toLocaleString(),
        'Jamie Placeholder, Robin Mock',
        '',
      ],
    ]);
    expect(
      getByRole('link', { name: 'https://example.org/neh' }),
    ).toHaveAttribute('href', 'https://example.org/neh');
    expect(container).toHaveTextContent('Participating sites');
  });

  it('a nested column field is a JSONPath in the row', () => {
    const { container } = render(
      TableField([{ site: { name: 'NEH' } }], undefined, {
        columns: [{ field: 'site.name', label: 'Site' }],
      }),
    );
    expect(tableText(container)).toEqual([['Site'], ['NEH']]);
  });

  it('an array without columns: the keys of the first row', () => {
    const { container } = render(
      TableField([{ site: 'Southbank Test Clinic', abbreviation: 'STC' }]),
    );
    const [header, row] = tableText(container);
    expect(header).toHaveLength(2);
    expect(row).toEqual(['Southbank Test Clinic', 'STC']);
  });

  it('an object: one key/value row per entry', () => {
    const { container } = render(
      TableField({ NEH: 'Alex Sample', STC: 'Jamie Placeholder' }, undefined, {
        keyLabel: 'Site',
        valueLabel: 'Investigator',
      }),
    );
    expect(tableText(container)).toEqual([
      ['Site', 'Investigator'],
      ['NEH', 'Alex Sample'],
      ['STC', 'Jamie Placeholder'],
    ]);
  });

  it.each([[[]], [{}], ['text'], [null], [[1, 2]]])(
    'renders nothing for %p',
    (value: unknown) => {
      const { container } = render(TableField(value as JSONValue));
      expect(container.querySelector('table')).toBeNull();
    },
  );

  it('is the renderer of contentType table', () => {
    const resource: JSONObject = { participating_sites: sites };
    const { getByRole } = render(
      <>
        {createFieldRendererElement(
          {
            name: 'Participating sites',
            field: 'participating_sites',
            contentType: 'table',
            includeLabel: false,
          },
          resource,
        )}
      </>,
    );
    const table = getByRole('table');
    expect(
      within(table).getByText('Southbank Test Clinic'),
    ).toBeInTheDocument();
  });
  it.each([
    ['https://example.org/a', true],
    ['http://example.org', true],
    ['mailto:a@example.org', true],
    ['/relative/path', true],
    ['javascript:alert(1)', false],
    [' JaVa\tScript:alert(1)', false],
    ['data:text/html,<script>', false],
  ])('toSafeUrl(%s) allowed=%s', (input, ok) => {
    expect(toSafeUrl(input) !== undefined).toBe(ok);
  });
});
