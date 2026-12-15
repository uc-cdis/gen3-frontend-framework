/**
 * A full page navigation to another origin, e.g. an identity provider's logout
 * endpoint. In its own module so tests can replace it (jsdom's location can't
 * be spied on).
 *
 * The URL comes from a server response, so it is parsed and only an absolute
 * http(s) URL is followed; anything else (`javascript:`, `data:`, a relative
 * or malformed string) is refused. The parsed, normalised href is what gets
 * assigned, not the raw input.
 */
export const leaveApp = (url: string): void => {
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    console.warn('Refusing to navigate to an invalid URL');
    return;
  }
  if (target.protocol !== 'https:' && target.protocol !== 'http:') {
    console.warn(`Refusing to navigate to a ${target.protocol} URL`);
    return;
  }
  window.location.assign(target.href);
};
