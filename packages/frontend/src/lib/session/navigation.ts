/**
 * A full page navigation to another origin, e.g. an identity provider's logout
 * endpoint. In its own module so tests can replace it (jsdom's location can't
 * be spied on).
 */
export const leaveApp = (url: string): void => {
  window.location.assign(url);
};
