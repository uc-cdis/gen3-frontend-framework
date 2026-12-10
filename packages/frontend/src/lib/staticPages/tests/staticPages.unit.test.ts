import {
  findStaticPage,
  normalizeStaticPath,
  parseStaticPagesConfig,
  sanitizeStaticHtml,
} from '../staticPages';

// isomorphic-dompurify pulls in jsdom (needs TextEncoder, absent in the jest jsdom
// environment); in jsdom, plain dompurify is equivalent.
jest.mock('isomorphic-dompurify', () => ({
  __esModule: true,
  default: jest.requireActual('dompurify'),
}));

describe('normalizeStaticPath', () => {
  it.each([
    ['/a', '/a'],
    ['/a/', '/a'],
    ['/a?x=1', '/a'],
    ['/a#top', '/a'],
    ['//a//b/', '/a/b'],
    ['/', '/'],
  ])('%s -> %s', (input, expected) => {
    expect(normalizeStaticPath(input)).toBe(expected);
  });
});

describe('parseStaticPagesConfig', () => {
  const ok = { pages: [{ path: '/x', title: 'X', html: '<p>hi</p>' }] };

  it('accepts a valid config', () => {
    expect(parseStaticPagesConfig(ok)).toEqual(ok);
  });

  it.each([
    [null, 'missing "pages"'],
    [{ pages: {} }, 'must be an array'],
    [{ pages: [{ path: 'x', title: 'X', html: '' }] }, 'start'],
    [{ pages: [{ path: '/', title: 'X', html: '' }] }, 'start'],
    [{ pages: [{ path: '/x', html: '' }] }, 'title'],
    [{ pages: [{ path: '/x', title: 'X' }] }, 'exactly one'],
    [
      { pages: [{ path: '/x', title: 'X', html: '', htmlFile: 'a.html' }] },
      'exactly one',
    ],
    [{ pages: [{ path: '/x', title: 'X', htmlFile: 'a.json' }] }, '.html'],
    [
      { pages: [{ path: '/x', title: 'X', htmlFile: '../secret.html' }] },
      '".."',
    ],
    [
      { pages: [{ path: '/x', title: 'X', htmlFile: '/etc/passwd.html' }] },
      'relative',
    ],
    [
      {
        pages: [
          { path: '/x', title: 'A', html: '' },
          { path: '/x/', title: 'B', html: '' },
        ],
      },
      'duplicate',
    ],
  ])('rejects %j', (raw, message) => {
    expect(() => parseStaticPagesConfig(raw)).toThrow(message);
  });
});

describe('findStaticPage', () => {
  const config = parseStaticPagesConfig({
    pages: [{ path: '/Data', title: 'D', html: '' }],
  });
  it('matches ignoring trailing slash and query', () => {
    expect(findStaticPage(config, '/Data/')?.title).toBe('D');
    expect(findStaticPage(config, '/Data?x=1')?.title).toBe('D');
  });
  it('is case sensitive and exact', () => {
    expect(findStaticPage(config, '/data')).toBeUndefined();
    expect(findStaticPage(config, '/Data/sub')).toBeUndefined();
  });
});

describe('sanitizeStaticHtml', () => {
  it('removes scripts, handlers and iframes', () => {
    const out = sanitizeStaticHtml(
      '<p onclick="x()">a</p><script>alert(1)</script><iframe src="//e"></iframe>',
    );
    expect(out).toBe('<p>a</p>');
  });
  it('keeps a leading style block', () => {
    const html =
      '<style>.gen3-static-page .c{color:red}</style><p class="c">a</p>';
    expect(sanitizeStaticHtml(html)).toBe(html);
  });
  it('keeps tables, details and classes', () => {
    const html =
      '<table class="t"><tbody><tr><td>1</td></tr></tbody></table><details><summary>s</summary>b</details>';
    expect(sanitizeStaticHtml(html)).toBe(html);
  });
  it('strips javascript: urls', () => {
    expect(sanitizeStaticHtml('<a href="javascript:alert(1)">x</a>')).toBe(
      '<a>x</a>',
    );
  });
});
