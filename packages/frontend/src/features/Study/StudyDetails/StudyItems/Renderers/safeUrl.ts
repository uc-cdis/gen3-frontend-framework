const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Returns the trimmed URL if its scheme is http, https or mailto, else undefined.
 * Scheme-less values (relative paths such as "/discovery/x") are also allowed.
 *
 * @param value - URL string from a metadata record
 */
export const toSafeUrl = (value: string): string | undefined => {
  const trimmed = value.trim();
  try {
    // the base lets relative URLs parse; they take the base's http: scheme
    const { protocol } = new URL(trimmed, 'http://localhost');
    return ALLOWED_PROTOCOLS.has(protocol) ? trimmed : undefined;
  } catch {
    return undefined;
  }
};
