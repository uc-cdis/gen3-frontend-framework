import DOMPurify from 'isomorphic-dompurify';

/**
 * A page defined entirely in configuration (<commons>/staticPages.json).
 * Exactly one of `html` or `htmlFile` must be provided.
 */
export interface StaticPageConfig {
  /** URL path the page is served at, e.g. "/DataConnections" */
  path: string;
  /** Page title (browser tab / header metadata) */
  title: string;
  /** Meta description, defaults to the title */
  description?: string;
  /** Inline HTML */
  html?: string;
  /** HTML file path relative to the commons config directory, e.g. "staticPages/data.html" */
  htmlFile?: string;
  /** Extra class names for the content wrapper */
  className?: string;
}

export interface StaticPagesConfig {
  pages: StaticPageConfig[];
}

/** Strips query/hash and trailing slash (except root), collapses repeated slashes. Case is preserved. */
export const normalizeStaticPath = (path: string): string => {
  const noQuery = path.split(/[?#]/)[0];
  const collapsed = noQuery.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : collapsed;
};

/** Validate at load so a malformed staticPages.json fails loudly. */
export const parseStaticPagesConfig = (raw: unknown): StaticPagesConfig => {
  const fail = (msg: string): never => {
    throw new Error(`Invalid staticPages.json: ${msg}`);
  };
  if (typeof raw !== 'object' || raw === null || !('pages' in raw))
    return fail('missing "pages"');
  const pages = (raw as { pages: unknown }).pages;
  if (!Array.isArray(pages)) return fail('"pages" must be an array');

  const seen = new Set<string>();
  pages.forEach((p, i) => {
    const where = `pages[${i}]`;
    if (typeof p !== 'object' || p === null) fail(`${where} must be an object`);
    const { path, title, html, htmlFile } = p as Record<string, unknown>;
    if (typeof path !== 'string' || !path.startsWith('/') || path === '/')
      fail(`${where}.path must be a string starting with "/" (not "/")`);
    if (typeof title !== 'string' || !title)
      fail(`${where}.title must be a non-empty string`);
    if ((html === undefined) === (htmlFile === undefined))
      fail(`${where} must have exactly one of "html" or "htmlFile"`);
    if (html !== undefined && typeof html !== 'string')
      fail(`${where}.html must be a string`);
    if (htmlFile !== undefined) {
      if (typeof htmlFile !== 'string' || !htmlFile)
        fail(`${where}.htmlFile must be a non-empty string`);
      if (!(htmlFile as string).toLowerCase().endsWith('.html'))
        fail(`${where}.htmlFile must end with ".html"`);
      if (
        (htmlFile as string).split(/[\\/]/).includes('..') ||
        (htmlFile as string).startsWith('/')
      )
        fail(`${where}.htmlFile must be a relative path without ".."`);
    }
    const key = normalizeStaticPath(path as string);
    if (seen.has(key)) fail(`duplicate path "${key}"`);
    seen.add(key);
  });
  return raw as StaticPagesConfig;
};

export const findStaticPage = (
  config: StaticPagesConfig,
  pathname: string,
): StaticPageConfig | undefined => {
  const target = normalizeStaticPath(pathname);
  return config.pages.find((p) => normalizeStaticPath(p.path) === target);
};

/**
 * Sanitize config-supplied HTML. Scripts, event handlers and iframes are removed;
 * <style> blocks are kept (FORCE_BODY stops DOMPurify dropping a leading one) so a page
 * can define its own classes. Style rules apply for as long as the page is shown, so
 * scope selectors under `.gen3-static-page`; the content is still trusted to be written by
 * whoever can change the config, this is defence in depth.
 */
export const sanitizeStaticHtml = (html: string): string =>
  DOMPurify.sanitize(html, {
    FORCE_BODY: true,
    FORBID_TAGS: ['form', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['srcdoc'],
  });
