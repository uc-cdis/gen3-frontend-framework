import { getTagInfo } from './utils';
import type { TagData, TagsConfig } from './types';

const config: TagsConfig = {
  showUnknownTags: false,
  tagCategories: [
    {
      name: 'Program',
      category: 'Program',
      displayName: 'Research Program',
      color: 'blue',
      display: true,
    },
    { name: 'Hidden', category: 'Hidden', color: 'red', display: false },
    { name: 'Bare', category: 'Bare' },
    { name: 'Blank', category: 'Blank', displayName: '', color: '' },
  ],
};

// category is typed as required but absent in real data
const noCategory = { name: 'orphan' } as unknown as TagData;

describe('getTagInfo', () => {
  test('tag with no category is unknown and uses darkgray', () => {
    expect(getTagInfo(noCategory, config)).toEqual({
      color: 'darkgray',
      display: false,
      label: 'orphan',
    });
  });

  test('tag whose category is not configured is unknown and uses gray', () => {
    expect(getTagInfo({ name: 'x', category: 'Nope' }, config)).toEqual({
      color: 'gray',
      display: false,
      label: 'x',
    });
  });

  test('unknown tags are shown when showUnknownTags is true', () => {
    const shown = { ...config, showUnknownTags: true };
    expect(getTagInfo(noCategory, shown).display).toBe(true);
    expect(getTagInfo({ name: 'x', category: 'Nope' }, shown).display).toBe(
      true,
    );
  });

  test('works without any tags config', () => {
    expect(getTagInfo({ name: 'x', category: 'Nope' })).toEqual({
      color: 'gray',
      display: false,
      label: 'x',
    });
  });

  test('configured category uses its color, display and displayName', () => {
    expect(getTagInfo({ name: 'HEAL', category: 'Program' }, config)).toEqual({
      color: 'blue',
      display: true,
      label: 'Research Program',
    });
  });

  test('configured category with display false is hidden', () => {
    expect(getTagInfo({ name: 'h', category: 'Hidden' }, config)).toEqual({
      color: 'red',
      display: false,
      label: 'h',
    });
  });

  test('display defaults to true when the config omits it', () => {
    expect(getTagInfo({ name: 'b', category: 'Bare' }, config)).toEqual({
      color: 'gray',
      display: true,
      label: 'b',
    });
  });

  test('empty displayName and color fall back to the tag name and gray', () => {
    expect(getTagInfo({ name: 'n', category: 'Blank' }, config)).toEqual({
      color: 'gray',
      display: true,
      label: 'n',
    });
  });
});
