import type { NextApiRequest, NextApiResponse } from 'next';

import { GEN3_FENCE_API, GEN3_FENCE_SERVICE } from '@gen3/core/server';
import { serialize } from 'cookie';

/**
 * The page Fence should send the browser to after logout, from the request body.
 * Only a same-site path is accepted (Fence resolves it against its ROOT_URL), so
 * this route can't be used as an open redirect.
 */
const postLogoutPath = (body: unknown): string | undefined => {
  const next =
    body && typeof body === 'object'
      ? (body as Record<string, unknown>).next
      : undefined;
  if (typeof next !== 'string') return undefined;
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\'))
    return undefined;
  return next;
};

const originOf = (url: string): string | undefined => {
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
};

export default async function (req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const FENCE_API =
    process.env.NODE_ENV === 'development'
      ? GEN3_FENCE_API
      : GEN3_FENCE_SERVICE;

  const next = postLogoutPath(req.body);
  // Where Fence redirects after logout: to the IdP's logout endpoint when the
  // IdP of the session has one (e.g. a `logout_url` for an OIDC IdP), otherwise
  // to `next`. The browser has to follow it to end the IdP session too.
  let redirect: string | undefined;

  try {
    const fenceCookies = [
      req.cookies.fence && `fence=${encodeURIComponent(req.cookies.fence)}`,
      req.cookies.access_token &&
        `access_token=${encodeURIComponent(req.cookies.access_token)}`,
    ].filter((cookie): cookie is string => Boolean(cookie));

    const logoutUrl = next
      ? `${FENCE_API}/logout?${new URLSearchParams({ next }).toString()}`
      : `${FENCE_API}/logout`;
    const fenceResponse = await fetch(logoutUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'text/html',
        ...(fenceCookies.length > 0 ? { Cookie: fenceCookies.join('; ') } : {}),
      },
      redirect: 'manual',
    });

    // Treat 2xx and 302 as non-errors: the redirect is followed by the browser
    if (!fenceResponse.ok && fenceResponse.status !== 302) {
      console.warn(`Fence logout failed (${fenceResponse.status})`);
    }
    const location =
      fenceResponse.status === 302
        ? fenceResponse.headers?.get('location')
        : null;
    // Fence also answers with a redirect to `next` itself, resolved against its
    // own root URL. That is not an IdP logout, so a Location on Fence's own
    // origin is left for the client to handle. Fence's origin is GEN3_FENCE_API;
    // in development GEN3_FENCE_API is localhost (the Next.js rewrites proxy it),
    // so the remote commons they proxy to, NEXT_PUBLIC_GEN3_API_TARGET, counts
    // as well. (FENCE_API itself may be the internal service URL, which Fence
    // never redirects to.)
    const fenceOrigins = [originOf(GEN3_FENCE_API)];
    if (process.env.NODE_ENV === 'development') {
      fenceOrigins.push(
        originOf(process.env.NEXT_PUBLIC_GEN3_API_TARGET ?? ''),
      );
    }
    const locationOrigin = location ? originOf(location) : undefined;
    if (
      location &&
      /^https?:\/\//i.test(location) &&
      !(locationOrigin && fenceOrigins.includes(locationOrigin))
    ) {
      redirect = location;
    }
  } catch (error: unknown) {
    // GEN3_FENCE_SERVICE is an internal, cluster-only URL. Some deployments
    // (e.g. local dev, or a frontend that isn't network-adjacent to Fence)
    // cannot reach it at all — that must not block logout, since the part
    // that matters to this app is clearing its own cookies below.
    console.warn('Unable to reach Fence to complete logout', error);
  }

  // Clear local authentication regardless of whether Fence could be reached.
  // This is what actually logs the user out of this app; telling Fence is
  // best-effort on top of it.
  res.setHeader('Set-Cookie', [
    serialize('fence', '', {
      sameSite: 'lax',
      httpOnly: true,
      secure: true,
      path: '/',
      expires: new Date(0),
    }),
    serialize('access_token', '', {
      sameSite: 'lax',
      httpOnly: true,
      secure: true,
      path: '/',
      expires: new Date(0),
    }),
    // delete the credentials_token cookie for credentials login
    serialize('credentials_token', '', {
      sameSite: 'lax',
      httpOnly: process.env.NODE_ENV === 'production',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      expires: new Date(0),
    }),
  ]);

  res
    .status(200)
    .json(redirect ? { success: 'success', redirect } : { success: 'success' });
}
