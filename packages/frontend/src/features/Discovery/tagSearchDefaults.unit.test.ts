import {
  getDefaultSelectedTags,
  getDefaultTagPanelOpen,
} from './tagSearchDefaults';

describe('tag search defaults', () => {
  it('selects no tags and keeps the panel closed without configuration', () => {
    expect(getDefaultSelectedTags(undefined)).toEqual({});
    expect(
      getDefaultSelectedTags({ tagSearchDropdown: { enabled: true } }),
    ).toEqual({});
    expect(getDefaultTagPanelOpen(undefined)).toBe(false);
    expect(
      getDefaultTagPanelOpen({ tagSearchDropdown: { enabled: true } }),
    ).toBe(false);
  });

  it('selects the configured tags and opens the panel', () => {
    const search = {
      tagSearchDropdown: {
        enabled: true,
        defaultOpen: true,
        defaultSelectedTags: ['Latest', 'Public'],
      },
    };
    expect(getDefaultSelectedTags(search)).toEqual({
      Latest: true,
      Public: true,
    });
    expect(getDefaultTagPanelOpen(search)).toBe(true);
  });
});
