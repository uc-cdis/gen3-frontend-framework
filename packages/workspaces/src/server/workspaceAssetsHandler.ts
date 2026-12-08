/**
 * Next.js API route handler factory for serving JupyterLite static assets.
 *
 * Usage (consumer's `src/pages/api/workspace-assets/[tier]/[[...path]].ts`):
 *
 *   import { createWorkspaceAssetsHandler } from '@gen3/jupyter-workspaces/server';
 *   export default createWorkspaceAssetsHandler();
 *
 * Or with custom config:
 *
 *   export default createWorkspaceAssetsHandler({
 *     gatewayBaseUrl: '/api/workspace/gateway/',
 *   });
 *
 * `workspaceAssetsApi` (this package's default wiring) builds its options from
 * `<GEN3_FRONTEND_CONFIGURATION_ROOT>/<GEN3_COMMONS_NAME>/workspaceAssets.json`,
 * so per-commons branding and gateway routing need no code changes.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import nodePath from 'path';
import fs from 'fs';
import http from 'http';
import https from 'https';
import { getCookie } from 'cookies-next';
import {
  decodeJwtClaims,
  extractTokenFallback,
  verifyJwtClaims,
} from './utils';

const MAX_FILE_SIZE_BYTES = 67108864; // 64 * 1024 * 1024

// ---------- types ----------

export interface WorkspaceAssetsHandlerOptions {
  /** Gateway base URL injected into remote tier config (default: env JUPYTER_GATEWAY_BASE_URL or '/api/workspace/gateway/') */
  gatewayBaseUrl?: string;
  /**
   * Root directory containing the JupyterLite assets.
   * Default: `<cwd>/node_modules/@gen3/jupyter-workspaces/assets`
   */
  assetRoot?: string;
  /** Additional JupyterLite extensions to disable for the remote tier */
  additionalDisabledExtensions?: string[];
  /** Application name injected into JupyterLite config data and used as <title> override (opt-in branding). */
  appName?: string;
  /** Favicon URL injected into JupyterLite config data (opt-in branding). */
  faviconUrl?: string;
  /**
   * `<title>` override for served JupyterLite HTML. Defaults to `appName` when
   * omitted; set it when the window title should differ from the config-data
   * `appName` JupyterLite reports internally.
   */
  pageTitle?: string;
  /**
   * Token extractor injected by the host application — used to add identity
   * headers (`Authorization`, `REMOTE_USER`, `X-Gen3-User-ID`) when proxying
   * server extension API calls to `serverExtensionProxyPath`.
   *
   * The workspace-proxy checks `X-Gen3-User-ID` / `REMOTE_USER` (injected by
   * nginx in normal traffic) but server-side proxy calls bypass nginx, so these
   * headers must be set explicitly.
   *
   * In gen3-vectis: `(req) => getAccessToken(req.headers['cookie'] ?? '') ?? null`
   * When omitted, `extractTokenFallback` is used (Bearer header → access_token cookie).
   */
  getToken?: (req: NextApiRequest) => string | null;
  /**
   * Origin-relative path used to build the absolute `remoteKernelsBaseUrl`
   * injected into the remote tier (e.g. `/lw-workspace/proxy/jeg-proxy`).
   * The origin is resolved per-request from forwarding headers so JupyterLite
   * does not resolve kernel endpoints relative to the assets route.
   * Omitted → `remoteKernelsBaseUrl` is not injected.
   */
  remoteKernelsPath?: string;
  /** Override for the remote tier's `fullThemesUrl` (default: `/workspace-api/workspace-assets/remote/build/themes`). */
  fullThemesUrl?: string;
  /**
   * Origin-relative path to proxy server extension API calls for the remote tier
   * (e.g. `/lw-workspace/proxy/jeg-proxy`).
   *
   * JupyterLab extensions such as `jupyterlmod` and `jupyter-server-proxy` make REST
   * calls relative to the JupyterLite base URL.  Those requests land on this static-file
   * handler and 404 because no matching file exists.  When this option is set, requests
   * whose first path segment matches a known extension API prefix are proxied to
   * `{origin}{serverExtensionProxyPath}/{rest}` instead.
   *
   * Omitted → extension API calls fall through to the static file handler (404).
   */
  serverExtensionProxyPath?: string;
  /**
   * Full base URL for proxying server extension API calls, overriding the
   * origin resolved from the incoming request.
   *
   * Use this to target an internal Kubernetes service directly and avoid routing
   * through the ingress (which may use a self-signed certificate).
   * Example: `http://workspace-proxy-service.namespace.svc.cluster.local:8000`
   *
   * When set, the proxy target is built as
   * `{serverExtensionProxyBaseUrl}{serverExtensionProxyPath}/{rest}`
   * instead of `{requestOrigin}{serverExtensionProxyPath}/{rest}`.
   *
   * Omitted → origin is resolved from the incoming request headers (default behavior).
   */
  serverExtensionProxyBaseUrl?: string;
  /**
   * Hosts the extension proxy may target when `serverExtensionProxyBaseUrl` is
   * not set and the origin is therefore derived from the request's
   * `Host` / `X-Forwarded-Host` headers. Entries match either the full
   * `host:port` or just the hostname (case-insensitive). Defaults to loopback
   * only; requests resolving to any other host get a 403. Ignored when
   * `serverExtensionProxyBaseUrl` is set.
   */
  allowedHosts?: string[];
  /**
   * JWKS endpoint (e.g. Fence's `/.well-known/jwks`) used to verify the
   * caller's JWT signature before its claims are used for the identity headers
   * (`REMOTE_USER`, `X-Gen3-User-ID`). When set, a token that fails
   * verification gets a 401. When omitted, claims are decoded WITHOUT
   * verification and trust upstream (Ambassador/revproxy) to have verified them
   * — only safe if the proxy is never reached directly.
   */
  jwksUrl?: string;
  /**
   * Extra request headers (lower-case names) forwarded to the extension proxy
   * on top of `DEFAULT_FORWARDED_HEADERS`. All other headers are dropped.
   */
  forwardedHeaders?: string[];
  /**
   * Cookie names forwarded to the extension proxy (default: `_xsrf`). The
   * rest of the `Cookie` header, including `access_token`, is dropped.
   */
  forwardedCookies?: string[];
}

// ---------- constants ----------

const ALLOWED_TIERS = new Set(['free', 'remote']);

const SAFE_SEGMENT_RE = /^@?[A-Za-z0-9._-]+$/;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.ipynb': 'application/json; charset=utf-8',
};

const DEFAULT_FULL_THEMES_URL =
  '/workspace-api/workspace-assets/remote/build/themes';

/**
 * First path segments that identify server extension REST APIs (not static assets).
 * Requests whose first segment matches one of these are proxied to
 * `serverExtensionProxyPath` when that option is configured for the remote tier.
 */
const SERVER_EXTENSION_PREFIXES = new Set(['module', 'server-proxy']);

const REMOTE_DISABLED_EXTENSIONS = [
  '@jupyterlite/services-extension:config-section-manager',
  '@jupyterlite/services-extension:default-drive',
  '@jupyterlite/services-extension:event-manager',
  '@jupyterlite/services-extension:exporters',
  '@jupyterlite/services-extension:kernel-manager',
  '@jupyterlite/services-extension:kernel-client',
  '@jupyterlite/services-extension:kernel-spec-client',
  '@jupyterlite/services-extension:kernel-spec-manager',
  '@jupyterlite/services-extension:kernel-specs',
  '@jupyterlite/services-extension:nbconvert-manager',
  '@jupyterlite/services-extension:session-manager',
  '@jupyterlite/application-extension:service-worker-manager',
  '@jupyterlab/apputils-extension:themes',
  '@jupyterlab/docmanager-extension:download',
  '@jupyterlab/filebrowser-extension:download',
];

// ---------- helpers ----------

const ASSETS_ROOT_PATH =
  process.env.JUPYTER_ASSETS_ROOT_PATH || '/gen3/jupyter-workspaces/assets';

function defaultAssetRoot(): string {
  return ASSETS_ROOT_PATH.startsWith('/')
    ? ASSETS_ROOT_PATH
    : nodePath.join(process.cwd(), ASSETS_ROOT_PATH);
}
interface BrandingConfig {
  appName?: string;
  faviconUrl?: string;
  pageTitle?: string;
}

const DEFAULT_REMOTE_BRANDING: BrandingConfig = {
  appName: 'JupyterLite',
  faviconUrl: '/favicon2.ico',
};

/** Escape characters that are special inside an HTML text node / attribute. */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/**
 * Replace the document title with the configured page title (or app name).
 * Values originate from a server-side config file, but they are escaped so a
 * stray `<` in a commons name cannot break out of the title element.
 */
function replaceTitle(html: string, branding: BrandingConfig): string {
  const title = branding.pageTitle ?? branding.appName;
  if (!title) return html;
  return html.replace(
    /<title>[^<]*<\/title>/,
    `<title>${escapeHtml(title)}</title>`,
  );
}

/** Serialize JSON for embedding in an inline <script>, neutralising `</script>` breakouts. */
function safeScriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const SAFE_HOST_RE =
  /^(?:[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?|\[[0-9A-Fa-f:.]+\])(?::\d{1,5})?$/;
const DEFAULT_HOST = 'localhost:8890';
// Headers the extension proxy forwards upstream. Everything else (notably
// Cookie, Authorization and X-Forwarded-*) is dropped; identity headers are
// injected explicitly from the verified JWT.
const DEFAULT_FORWARDED_HEADERS = new Set([
  'accept',
  'accept-encoding',
  'accept-language',
  'cache-control',
  'content-type',
  'if-modified-since',
  'if-none-match',
  'origin',
  'pragma',
  'referer',
  'user-agent',
  'x-xsrftoken',
]);
const DEFAULT_FORWARDED_COOKIES = ['_xsrf'];
const DEFAULT_ALLOWED_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

function isAllowedHost(host: string, allowedHosts: string[]): boolean {
  const lower = host.toLowerCase();
  const hostname = lower.replace(/:\d+$/, '');
  return allowedHosts.some((entry) => {
    const allowed = entry.trim().toLowerCase();
    return allowed === lower || allowed === hostname;
  });
}

/**
 * Resolve the origin from forwarding headers, with referer fallback.
 * Header values are validated (scheme allowlist, hostname[:port] syntax) so they
 * cannot inject markup or URL components into generated HTML or proxy targets.
 * Handles proxies that drop non-standard ports from the Host header.
 */
function resolveOrigin(req: NextApiRequest): { proto: string; host: string } {
  const forwardedProto =
    (Array.isArray(req.headers['x-forwarded-proto'])
      ? req.headers['x-forwarded-proto'][0]
      : req.headers['x-forwarded-proto']) || 'http';
  const forwardedHost = Array.isArray(req.headers['x-forwarded-host'])
    ? req.headers['x-forwarded-host'][0]
    : req.headers['x-forwarded-host'];
  const hostHeader = Array.isArray(req.headers.host)
    ? req.headers.host[0]
    : req.headers.host;
  const refererHeader = Array.isArray(req.headers.referer)
    ? req.headers.referer[0]
    : req.headers.referer;

  let resolvedHost = (forwardedHost || hostHeader || '').trim();
  let resolvedProto = String(forwardedProto).trim() || 'http';

  if (refererHeader) {
    try {
      const refererUrl = new URL(refererHeader);
      if (!resolvedHost || !resolvedHost.includes(':')) {
        resolvedHost = refererUrl.host;
      }
      if (!resolvedProto) {
        resolvedProto = refererUrl.protocol.replace(':', '');
      }
    } catch {
      // Ignore malformed referer and keep header-derived values.
    }
  }

  if (!resolvedHost) {
    resolvedHost = 'localhost:8890';
  }

  const proto = resolvedProto === 'https' ? 'https' : 'http';
  const host = SAFE_HOST_RE.test(resolvedHost) ? resolvedHost : DEFAULT_HOST;
  return { proto, host };
}

interface RemoteInjectionConfig {
  gatewayBaseUrl: string;
  disabledExtensions: string[];
  fullThemesUrl: string;
  remoteKernelsPath?: string;
  branding?: BrandingConfig;
}

function injectRemoteConfig(
  html: string,
  req: NextApiRequest,
  config: RemoteInjectionConfig,
): string {
  const {
    gatewayBaseUrl,
    disabledExtensions,
    fullThemesUrl,
    remoteKernelsPath,
  } = config;
  const branding = config.branding ?? DEFAULT_REMOTE_BRANDING;

  const { proto, host } = resolveOrigin(req);
  const absoluteGatewayBase = `${proto}://${host}${gatewayBaseUrl}`;

  // Inject server-side JEG token — overrides any client-supplied auth header.
  // This ensures calls from JupyterLite's own serverconnection.js are also authenticated.

  let accessToken = undefined;
  if (process.env.NODE_ENV === 'development') {
    // NOTE: This cookie can only be accessed from the client side
    // in development mode. Otherwise, the cookie is set as httpOnly
    accessToken = getCookie('credentials_token');
  }

  const configData: Record<string, unknown> = {
    remoteBaseUrl: absoluteGatewayBase,
    remoteToken: accessToken,
    disabledExtensions,
    fullThemesUrl,
    // Required so JupyterLab sets window.jupyterapp, which the parent
    // frame uses for polling readiness and attaching remote kernels.
    exposeAppInBrowser: 'true',
  };

  if (remoteKernelsPath) {
    // Absolute so JupyterLite does not resolve kernel ops relative to
    // /workspace-api/workspace-assets/remote/. Routing all kernel traffic
    // through jeg-proxy lets JupyterLite see merged container + JEG kernelspecs.
    configData.remoteKernelsBaseUrl = `${proto}://${host}${remoteKernelsPath}`;
  }

  if (branding?.appName) configData.appName = branding.appName;
  if (branding?.faviconUrl) configData.faviconUrl = branding.faviconUrl;

  const result = html.replace(
    /(<script\s+id="jupyter-config-data"[^>]*>)\s*(\{[^]*?\})\s*(<\/script>)/,
    (_match, openTag: string, existingJson: string, closeTag: string) => {
      let existing: Record<string, unknown> = {};
      try {
        existing = JSON.parse(existingJson);
      } catch {
        // empty or malformed — start fresh
      }
      const merged = { ...existing, ...configData };
      if (Array.isArray(existing.disabledExtensions)) {
        const combined = new Set([
          ...(existing.disabledExtensions as string[]),
          ...disabledExtensions,
        ]);
        merged.disabledExtensions = [...combined];
      }
      return `${openTag}${safeScriptJson(merged)}${closeTag}`;
    },
  );

  return replaceTitle(result, branding);
}

function injectBranding(html: string, branding: BrandingConfig): string {
  const result = html.replace(
    /(<script\s+id="jupyter-config-data"[^>]*>)\s*(\{[^]*?\})\s*(<\/script>)/,
    (_match, openTag: string, existingJson: string, closeTag: string) => {
      let existing: Record<string, unknown> = {};
      try {
        existing = JSON.parse(existingJson);
      } catch (error: unknown) {
        // empty or malformed — start fresh
        if (error instanceof Error) {
          console.warn('Failed to parse existing JSON', error.message);
        } else {
          console.warn('Failed to parse existing JSON', error);
        }
      }
      if (branding.appName) existing.appName = branding.appName;
      if (branding.faviconUrl) existing.faviconUrl = branding.faviconUrl;
      return `${openTag}${safeScriptJson(existing)}${closeTag}`;
    },
  );

  return replaceTitle(result, branding);
}

// ---------- server-extension proxy ----------

function readBody(req: NextApiRequest): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

interface ProxyOptions {
  getToken?: (req: NextApiRequest) => string | null;
  jwksUrl?: string;
  forwardedHeaders: Set<string>;
  forwardedCookies: string[];
}

/** Keep only the named cookies from a Cookie header value. */
function filterCookies(header: string, names: string[]): string {
  return header
    .split(';')
    .map((part) => part.trim())
    .filter((part) => names.includes(part.split('=')[0]))
    .join('; ');
}

async function proxyServerExtension(
  req: NextApiRequest,
  res: NextApiResponse,
  targetUrl: string,
  proxyOptions: ProxyOptions,
): Promise<void> {
  const { getToken, jwksUrl, forwardedHeaders, forwardedCookies } =
    proxyOptions;
  const forwardHeaders: Record<string, string> = {};

  for (const [key, value] of Object.entries(req.headers)) {
    if (!value) continue;
    const lower = key.toLowerCase();
    if (lower === 'cookie') {
      const kept = filterCookies(
        Array.isArray(value) ? value.join('; ') : value,
        forwardedCookies,
      );
      if (kept) forwardHeaders[key] = kept;
      continue;
    }
    if (!forwardedHeaders.has(lower)) continue;
    forwardHeaders[key] = Array.isArray(value) ? value.join(',') : value;
  }

  // Inject identity headers so workspace-proxy auth passes.
  // Direct server-side calls bypass nginx (which normally injects X-Gen3-User-ID /
  // REMOTE_USER from the validated access_token), so we must add them explicitly.
  // SECURITY: unless jwksUrl is configured, decodeJwtClaims below does not verify the JWT signature — it relies on
  // Ambassador/revproxy having already done so before this code path is reached. When
  // serverExtensionProxyBaseUrl (WORKSPACE_PROXY_URL) targets workspace-proxy directly,
  // that verification is skipped entirely, so a caller could supply a correctly-shaped
  // but unsigned/forged JWT to impersonate another user via REMOTE_USER/X-Gen3-User-ID.
  // Only point serverExtensionProxyBaseUrl at a network path a user's own request cannot
  // otherwise forge, or add real signature verification (e.g. against Fence's JWKS)
  // here before trusting these claims.
  // --- auth header injection with diagnostic logging ---
  const tokenSource = getToken ? 'getToken(injected)' : 'extractTokenFallback';
  const jwt = getToken ? getToken(req) : extractTokenFallback(req);

  // Log incoming auth signals so we can diagnose missing REMOTE_USER / 502s.
  const hasBearerHeader =
    typeof req.headers['authorization'] === 'string' &&
    req.headers['authorization'].startsWith('Bearer ');
  const cookieHeader = req.headers['cookie'] ?? '';
  const hasAccessTokenCookie = /(?:^|;\s*)access_token=/.test(cookieHeader);
  const cookieNames = cookieHeader
    .split(';')
    .map((p) => p.trim().split('=')[0])
    .filter(Boolean);

  console.warn(
    `[workspace-assets] proxy auth-diag: tokenSource=${tokenSource} jwtFound=${!!jwt}` +
      ` hasBearerHeader=${hasBearerHeader} hasAccessTokenCookie=${hasAccessTokenCookie}` +
      ` cookieNames=[${cookieNames.join(',')}]`,
  );

  if (jwt) {
    let claims: Record<string, unknown> | null;
    if (jwksUrl) {
      claims = await verifyJwtClaims(jwt, jwksUrl);
      if (!claims) {
        res.status(401).end('Invalid token');
        return;
      }
    } else {
      claims = decodeJwtClaims(jwt);
    }
    // Gen3 nginx extracts the username from context.user.name (not sub, which is
    // a numeric ID). Check context.user.name first so REMOTE_USER matches what
    // workspace-proxy expects for per-user container routing.
    const contextUserName = (
      claims?.context as { user?: { name?: unknown } } | undefined
    )?.user?.name;
    // String username (what Ambassador stores in k8s service names via Hatchery).
    const rawUsername =
      (typeof contextUserName === 'string' ? contextUserName : undefined) ??
      claims?.preferred_username ??
      claims?.username;
    // Numeric sub — used as UID in workspace-proxy's uid:<UID>,<username> format.
    const rawSub = claims?.sub;
    const safeSub =
      typeof rawSub === 'string' ? rawSub.replace(/[\r\n]/g, '') : undefined;

    // workspace-proxy identity.go parses the composite "uid:<UID>,<username>" format:
    //   normalizeUsername → extracts the username part (used for k8s service lookup)
    //   parseUID          → extracts the UID part (used for UID-based fallback lookup)
    // Ambassador normally injects this format; we must replicate it here since we
    // bypass nginx when calling workspace-proxy server-side.
    const safeUsername =
      typeof rawUsername === 'string'
        ? rawUsername.replace(/[\r\n]/g, '')
        : safeSub;

    if (safeUsername !== undefined) {
      const safeJwt = jwt.replace(/[\r\n]/g, '');
      const remoteUserValue =
        safeSub && safeUsername !== safeSub
          ? `uid:${safeSub},${safeUsername}`
          : safeUsername;
      forwardHeaders['Authorization'] = `Bearer ${safeJwt}`;
      forwardHeaders['REMOTE_USER'] = remoteUserValue;
      forwardHeaders['remote_user'] = remoteUserValue;
      forwardHeaders['X-Gen3-User-ID'] = remoteUserValue;
      console.warn(
        `[workspace-assets] proxy auth-diag: injected REMOTE_USER="${remoteUserValue}"` +
          ` (contextUserName=${String(contextUserName)} sub=${String(rawSub)})` +
          ` claimsKeys=[${Object.keys(claims ?? {}).join(',')}]`,
      );
    } else {
      console.warn(
        `[workspace-assets] proxy auth-diag: JWT decoded but no sub/preferred_username/username claim found` +
          ` claimsKeys=[${Object.keys(claims ?? {}).join(',')}]` +
          ` (REMOTE_USER NOT injected — workspace-proxy will likely reject)`,
      );
    }
  }

  const method = (req.method || 'GET').toUpperCase();
  let body: Buffer | undefined;
  if (!['GET', 'HEAD'].includes(method)) {
    try {
      body = await readBody(req);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(
        `[workspace-assets] failed to read request body for ${method} ${targetUrl}: ${message}`,
      );
      res.status(500).end('Failed to read request body');
      return;
    }
    if (body?.length) {
      forwardHeaders['content-length'] = String(body.length);
    }
  }

  const startedAt = Date.now();
  console.warn(
    `[workspace-assets] proxying ${method} ${targetUrl}${body?.length ? ` (body: ${body.length} bytes)` : ''}`,
  );
  await new Promise<void>((resolve) => {
    const parsed = new URL(targetUrl);
    const transport = parsed.protocol === 'https:' ? https : http;
    const reqOptions: https.RequestOptions = {
      method,
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: parsed.pathname + parsed.search,
      headers: forwardHeaders,
      // 30-second socket timeout — without this, a stalled upstream holds the
      // connection open indefinitely and the client sees no response.
      timeout: 30_000,
    };

    const proxyReq = transport.request(reqOptions, (proxyRes) => {
      const statusCode = proxyRes.statusCode ?? 502;
      res.status(statusCode);
      const skip = new Set(['transfer-encoding', 'content-length']);
      for (const [key, value] of Object.entries(proxyRes.headers)) {
        if (!skip.has(key.toLowerCase()) && value !== undefined) {
          res.setHeader(key, value);
        }
      }
      const log = statusCode >= 400 ? console.error : console.warn;
      log(
        `[workspace-assets] ${method} ${targetUrl} -> ${statusCode} (${Date.now() - startedAt}ms)`,
      );
      if (statusCode >= 400) {
        // Log upstream response headers for non-2xx to surface auth/routing rejections.
        const upstreamHeaders = Object.entries(proxyRes.headers)
          .filter(([k]) => !k.toLowerCase().includes('cookie'))
          .map(([k, v]) => `${k}:${Array.isArray(v) ? v.join(',') : v}`)
          .join(' | ');
        console.error(
          `[workspace-assets] upstream response headers: ${upstreamHeaders}`,
        );
      }
      proxyRes.pipe(res, { end: true });
      proxyRes.on('end', resolve);
    });

    proxyReq.on('error', (err: NodeJS.ErrnoException) => {
      console.error(
        `[workspace-assets] extension proxy failed for ${method} ${targetUrl} after ${Date.now() - startedAt}ms: ${err.code ?? 'UNKNOWN'} ${err.message}`,
      );
      if (!res.headersSent) {
        res.status(502).end('Extension proxy unreachable');
      }
      resolve();
    });

    proxyReq.on('timeout', () => {
      console.error(
        `[workspace-assets] extension proxy timed out for ${method} ${targetUrl} after ${Date.now() - startedAt}ms`,
      );
      proxyReq.destroy();
    });

    if (body?.length) {
      proxyReq.write(body);
    }
    proxyReq.end();
  });
}

// ---------- factory ----------

export function createWorkspaceAssetsHandler(
  options?: WorkspaceAssetsHandlerOptions,
) {
  const gatewayBaseUrl =
    options?.gatewayBaseUrl ??
    process.env.JUPYTER_GATEWAY_BASE_URL ??
    '/api/workspace/gateway/';

  const assetRoot = options?.assetRoot ?? defaultAssetRoot();

  // Keep this in for logging purposes
  console.log('jupyterlite assets root:', assetRoot);

  const disabledExtensions = options?.additionalDisabledExtensions
    ? [...REMOTE_DISABLED_EXTENSIONS, ...options.additionalDisabledExtensions]
    : REMOTE_DISABLED_EXTENSIONS;

  console.warn(
    '[workspace-assets] disabled extensions:',
    JSON.stringify(disabledExtensions),
  );

  const branding: BrandingConfig | undefined =
    options?.appName || options?.faviconUrl || options?.pageTitle
      ? {
          appName: options.appName,
          faviconUrl: options.faviconUrl,
          pageTitle: options.pageTitle,
        }
      : undefined;

  const serverExtensionProxyPath = options?.serverExtensionProxyPath;
  const serverExtensionProxyBaseUrl = options?.serverExtensionProxyBaseUrl;
  const allowedHosts = options?.allowedHosts ?? DEFAULT_ALLOWED_HOSTS;
  const proxyOptions: ProxyOptions = {
    getToken: options?.getToken,
    jwksUrl: options?.jwksUrl,
    forwardedHeaders: new Set([
      ...DEFAULT_FORWARDED_HEADERS,
      ...(options?.forwardedHeaders ?? []).map((h) => h.toLowerCase()),
    ]),
    forwardedCookies: options?.forwardedCookies ?? DEFAULT_FORWARDED_COOKIES,
  };
  const getToken = options?.getToken;

  const remoteInjectionConfig: RemoteInjectionConfig = {
    gatewayBaseUrl,
    disabledExtensions,
    fullThemesUrl: options?.fullThemesUrl ?? DEFAULT_FULL_THEMES_URL,
    remoteKernelsPath: options?.remoteKernelsPath,
    branding,
  };

  // Build the allowed-file sets once at factory time (not per-request) to
  // avoid unbounded I/O on every incoming request (CWE-770).
  const walkDir = (dir: string, set: Set<string>): void => {
    try {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = nodePath.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkDir(full, set);
        } else {
          set.add(full);
        }
      }
    } catch {
      // Tier directory doesn't exist yet — set remains empty and handler will 404.
    }
  };

  const allowedFilesByTier: Record<string, Set<string>> = {
    free: new Set<string>(),
    remote: new Set<string>(),
  };
  for (const tier of ALLOWED_TIERS) {
    walkDir(nodePath.resolve(assetRoot, tier), allowedFilesByTier[tier]);
  }

  return function handler(
    req: NextApiRequest,
    res: NextApiResponse,
  ): Promise<void> | void {
    const { tier, path: pathSegments } = req.query;

    if (typeof tier !== 'string' || !ALLOWED_TIERS.has(tier)) {
      res.status(404).end('Not found');
      return;
    }

    const segments: string[] = Array.isArray(pathSegments)
      ? pathSegments
      : pathSegments
        ? [pathSegments]
        : [];

    let tierRoot: string;
    if (tier === 'free') {
      tierRoot = nodePath.resolve(assetRoot, 'free');
    } else if (tier === 'remote') {
      tierRoot = nodePath.resolve(assetRoot, 'remote');
    } else {
      res.status(404).end('Not found');
      return;
    }

    const safeSegments: string[] = [];
    for (const seg of segments) {
      if (
        typeof seg !== 'string' ||
        !SAFE_SEGMENT_RE.test(seg) ||
        seg === '.' ||
        seg === '..'
      ) {
        res.status(403).end('Forbidden');
        return;
      }
      safeSegments.push(nodePath.basename(seg));
    }

    // Proxy server extension API calls (e.g. jupyterlmod /module/*, jupyter-server-proxy
    // /server-proxy/*) to the configured upstream rather than attempting a static file
    // lookup, which would always 404.
    if (
      tier === 'remote' &&
      serverExtensionProxyPath &&
      safeSegments.length > 0 &&
      SERVER_EXTENSION_PREFIXES.has(safeSegments[0])
    ) {
      const extensionPath = safeSegments.join('/');
      const rawQuery = req.url?.split('?')[1];
      const qs = rawQuery ? `?${rawQuery}` : '';
      let proxyBase = serverExtensionProxyBaseUrl;
      if (!proxyBase) {
        const { proto, host } = resolveOrigin(req);
        if (!isAllowedHost(host, allowedHosts)) {
          console.warn(
            `[workspace-assets] refusing to proxy to non-allowlisted host "${host}"; set serverExtensionProxyBaseUrl or allowedHosts.`,
          );
          res.status(403).end('Forbidden');
          return;
        }
        proxyBase = `${proto}://${host}`;
      }
      const targetUrl = `${proxyBase}${serverExtensionProxyPath}/${extensionPath}${qs}`;
      return proxyServerExtension(req, res, targetUrl, proxyOptions);
    }

    const allowedFiles = allowedFilesByTier[tier];

    const candidatePath = nodePath.resolve(tierRoot, ...safeSegments);
    const candidateIndex = nodePath.join(candidatePath, 'index.html');

    console.log('serving jupyterlite asset from', candidatePath);

    let filePath: string;
    if (allowedFiles.has(candidatePath)) {
      filePath = candidatePath;
    } else if (allowedFiles.has(candidateIndex)) {
      filePath = candidateIndex;
    } else {
      res.status(404).end('Not found');
      return;
    }

    // Defense in depth: the allowlist above already restricts filePath to files
    // enumerated under the tier root, but assert containment explicitly.
    filePath = nodePath.resolve(filePath);
    if (!filePath.startsWith(tierRoot + nodePath.sep)) {
      res.status(403).end('Forbidden');
      return;
    }

    const ext = nodePath.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    const isBuildAsset =
      filePath.includes(nodePath.join(tier, 'build')) ||
      filePath.includes(nodePath.join(tier, 'extensions'));

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    if (process.env.NODE_ENV === 'development') {
      // In dev there is no fence service to plant the access_token cookie, so
      // we derive it from credentials_token (which is NOT httpOnly in dev) and
      // set it here. The browser will then send it automatically with every
      // subsequent request to the same origin — including JupyterLite's direct
      // calls to /lw-workspace/proxy/jeg-proxy/api/kernelspecs (which bypass
      // the Next.js proxy and therefore need the cookie on the wire).
      const accessToken = req.cookies?.['credentials_token'];
      if (accessToken) {
        res.setHeader(
          'Set-Cookie',
          `access_token=${encodeURIComponent(accessToken)}; Path=/; SameSite=Lax`,
        );
      }
    }

    if (nodePath.basename(filePath) === 'service-worker.js') {
      res.setHeader('Service-Worker-Allowed', '/');
    }

    const isRemoteLabHtml =
      tier === 'remote' &&
      ext === '.html' &&
      filePath.includes(nodePath.join('lab', 'index.html'));

    if (isRemoteLabHtml) {
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      try {
        const html = fs.readFileSync(filePath, 'utf-8');
        console.warn(
          '[workspace-assets] injecting disabledExtensions into',
          filePath,
        );
        const injected = injectRemoteConfig(html, req, remoteInjectionConfig);
        res.status(200).send(injected);
      } catch {
        res.status(500).end('Internal server error');
      }
      return;
    }

    // Non-remote HTML (e.g. free-tier lab) — apply branding if configured
    const isHtmlResponse = ext === '.html';
    if (isHtmlResponse && branding) {
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      try {
        const html = fs.readFileSync(filePath, 'utf-8');
        res.status(200).send(injectBranding(html, branding));
      } catch {
        res.status(500).end('Internal server error');
      }
      return;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Cache-Control',
      isBuildAsset
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600, must-revalidate',
    );

    const stat = fs.statSync(filePath);
    if (stat.size > MAX_FILE_SIZE_BYTES) {
      res.status(413).end('File too large');
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      res.status(500).end('Internal server error');
    });
    stream.pipe(res);
  };
}

/**
 * Default handler — for one-liner re-exports.
 *
 * Built lazily on the first request: `createWorkspaceAssetsHandler` walks both tier
 * asset trees at factory time, and this module is imported transitively by
 * `next.config.js` (via `@gen3/workspaces/server`), where that I/O is wasted.
 */
let lazyDefaultHandler:
  ReturnType<typeof createWorkspaceAssetsHandler> | undefined;

const defaultHandler = (
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<void> | void => {
  if (!lazyDefaultHandler) {
    lazyDefaultHandler = createWorkspaceAssetsHandler();
  }
  return lazyDefaultHandler(req, res);
};

export default defaultHandler;
