import fs from 'fs';
import path from 'path';
import nextEnv from '@next/env';
import { parseArgs } from 'node:util';

const { loadEnvConfig } = nextEnv;

// Load .env files before reading process.env.*
const dev = process.env.NODE_ENV !== 'production';
loadEnvConfig(process.cwd(), dev);

const GEN3_COMMONS_NAME = process.env.NEXT_PUBLIC_GEN3_COMMONS_NAME || 'gen3';
const LOGIN_ROUTE = '/Login';
// Paths the match-all proxy must not intercept: Next internals, static assets and the
// backend services that the dev server proxies to the commons via rewrites (see
// next.config.js). Redirecting those to /Login would break API calls such as /_status.
const BACKEND_PROXY_PATHS = [
  '_status',
  'user',
  'guppy',
  'job',
  'mds',
  'ai-search',
  'authz',
  'lw-workspace',
  'wts',
  'library',
  'manifests',
  'dashboard',
  'requestor',
  'index',
  'workspace-api',
  'frontend-api',
];
const MATCH_ALL_EXCLUSIONS = [
  '_next/static',
  '_next/image',
  '_next/data',
  'api',
  '401',
  '403',
  '404',
  'no-workspace-access',
  'favicon.ico',
  '.*\\.ico$',
  '.*\\.png$',
  '.*\\.jpg$',
  '.*\\.svg$',
  '.*\\.json$',
  ...BACKEND_PROXY_PATHS.map((p) => `${p}(?:/|$)`),
];

const PAGE_EXT_RE = /\.(tsx|ts|jsx|js)$/;

const DEFAULT_EXCLUDED_ROUTES = [
  '/403',
  '/404',
  '/*',
  '/api',
  '/no-workspace-access',
];

function toPosixPath(p: string): string {
  return p.split(path.sep).join('/');
}

interface Options {
  pagesDir?: string;
  excludeRoutes?: string[];
  outputFile?: string;
  forceMatchAll?: boolean;
}

function loadAuthConfig() {
  const authConfigFile = path.join(
    process.cwd(),
    `config/${GEN3_COMMONS_NAME}`,
    'authz.json',
  );

  console.log(`Looking for authz config at ${authConfigFile}`);
  if (fs.existsSync(authConfigFile)) {
    console.log(`Loading authz config from ${authConfigFile}`);
    return JSON.parse(fs.readFileSync(authConfigFile).toString('utf8'));
  }

  console.log(`No authz config found. `);
  throw new Error('No authz config found.');
}

function normalizeRoute(route: string) {
  let r = route.startsWith('/') ? route : `/${route}`;
  r = r.replace(/\/{2,}/g, '/');
  if (r.length > 1) r = r.replace(/\/$/, '');
  return r;
}

// ✅ Convert Next.js pages-style dynamic segments to proxy matcher syntax
function routeToMiddlewareMatcher(route: string) {
  // route examples:
  // "/Explorer/[configId]"  -> "/Explorer/:configId"
  // "/notebook/[...notebook]" -> "/notebook/:notebook*"
  // "/foo/[[...slug]]" -> "/foo/:slug*"
  return route
    .replace(/\[\[\.\.\.(\w+)\]\]/g, ':$1*') // optional catch-all
    .replace(/\[\.\.\.(\w+)\]/g, ':$1*') // catch-all
    .replace(/\[(\w+)\]/g, ':$1'); // single segment
}

function filePathToRoute(relativeFilePosix: string): string | null {
  if (!PAGE_EXT_RE.test(relativeFilePosix)) return null;
  if (relativeFilePosix === 'api' || relativeFilePosix.startsWith('api/'))
    return null;

  const baseName = path.posix.basename(relativeFilePosix);
  if (baseName.startsWith('_')) return null;

  let noExt = relativeFilePosix.replace(PAGE_EXT_RE, '');
  noExt = noExt.replace(/\/index$/i, '');
  if (noExt === 'index') noExt = '';
  return normalizeRoute(noExt);
}

function scanPagesRoutes(pagesDirAbs: string, pagesRootAbs: string) {
  const routes: string[] = [];
  if (!fs.existsSync(pagesDirAbs)) return routes;

  const entries = fs.readdirSync(pagesDirAbs, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(pagesDirAbs, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === '.next') continue;
      routes.push(...scanPagesRoutes(fullPath, pagesRootAbs));
      continue;
    }

    if (!entry.isFile()) continue;

    const relFromPages = path.relative(pagesRootAbs, fullPath);
    const relPosix = toPosixPath(relFromPages);
    const route = filePathToRoute(relPosix);
    if (route) routes.push(route);
  }
  return routes;
}

function getPagesRoutes(opts: Options = {}) {
  const pagesDir = path.resolve(opts.pagesDir || './src/pages');
  const excluded = new Set(
    (opts.excludeRoutes || DEFAULT_EXCLUDED_ROUTES).map(normalizeRoute),
  );

  const routes = scanPagesRoutes(pagesDir, pagesDir)
    .map(normalizeRoute)
    .filter((r) => {
      if (excluded.has(r)) return false;
      if (r === '/') return false;
      return true;
    });

  return Array.from(new Set(routes)).sort((a, b) => a.localeCompare(b));
}

function getMatcherFromAuthConfig(authConfig: Record<string, any>) {
  const paths = Object.keys(authConfig?.routes ?? {});
  const normalizedRoutes = paths.map((p) => normalizeRoute(p));
  const excluded = new Set(DEFAULT_EXCLUDED_ROUTES.map(normalizeRoute));
  return normalizedRoutes.filter((r) => !excluded.has(r)).map(withSubpaths);
}

// authz route rules also protect sub-paths (/Workspace covers /Workspace/abc),
// so the proxy matcher must run on them too. `/:authzRest*` matches zero or
// more segments, so it also matches the route itself.
function withSubpaths(route: string) {
  if (route === '/' || route.endsWith(')') || route.endsWith('*')) return route;
  if (/\[\.\.\.\w+\]\]?$/.test(route)) return route; // catch-all already covers sub-paths
  return `${route}/:authzRest*`;
}

// ✅ Generates the actual Next proxy entry file with literal matcher
function writeGeneratedMiddlewareEntryTs(
  matcher: string[],
  opts: Options = {},
) {
  const outputFile = path.resolve(opts.outputFile || './src/proxy.ts');

  const body =
    `// @generated by tools/scanSitePaths.ts\n` +
    `// Do not edit manually. Edit src/proxy-impl.ts instead.\n` +
    `export { proxy } from './proxy-impl';\n\n` +
    `export const config = {\n` +
    `  matcher: ${JSON.stringify(matcher, null, 2)},\n` +
    `};\n`;

  console.log(`Writing generated proxy entry to ${outputFile}`);
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, body);
}

/**
 * Configures and generates proxy route matchers based on authentication and routing requirements.
 *
 * The function determines the set of proxy routes based on the authentication configuration and
 * whether all pages require login. It generates appropriate route matchers for proxy processing
 * and writes the resulting matchers to a TypeScript file for use in the application.
 *
 * @param {boolean} [useScanAllPaths=false] - A flag to determine whether to include all application routes
 *                                            in the proxy path matcher. If true, all application routes
 *                                            are scanned and included; otherwise, specific routes from the
 *                                            authentication configuration are considered.
 * @param forceMatchAll - set to true to force all routes to be matched by the proxy.
 */
const createMiddlewareRoutes = (
  useScanAllPaths: boolean = false,
  forceMatchAll = false,
) => {
  const authConfig = loadAuthConfig();
  const allPagesRequireLogin = authConfig?.routes?.['*']?.loginRequired;

  let routes;
  if (allPagesRequireLogin || forceMatchAll) {
    console.log(
      'All pages require login. Adding all routes to proxy path matcher.',
    );
    routes = useScanAllPaths ? getPagesRoutes() : []; // setting to [] will cause the matcher to be set below
  } else {
    console.log(
      'Some pages require login. Adding authz routes to proxy  path matcher.',
    );
    routes = getMatcherFromAuthConfig(authConfig);
  }

  // ✅ Convert to valid proxy matcher patterns
  let matcher = (routes || []).map(routeToMiddlewareMatcher);

  if (matcher.length === 0) {
    matcher = [`/((?!${MATCH_ALL_EXCLUSIONS.join('|')}).*)`];
  }

  // The proxy redirects logged in users away from the Login page, so it must see /Login
  matcher.push(LOGIN_ROUTE);

  console.log(`proxy matcher entries:\n${matcher.join('\n')}`);
  writeGeneratedMiddlewareEntryTs(matcher);
};

function main() {
  try {
    const {
      values: { scanAllPages, forceMatchAll },
    } = parseArgs({
      options: {
        scanAllPages: {
          type: 'boolean',
          default: false,
        },
        forceMatchAll: {
          type: 'boolean',
          default: false,
        },
      },
    });

    createMiddlewareRoutes(scanAllPages, forceMatchAll);
  } catch (e: unknown) {
    if (e instanceof Error) {
      if (e.name === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') {
        console.error(`Error: ${e.message}`);
        // Optionally print usage or help here
      } else if (e.name === 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE') {
        console.error(`Error: Missing value for option.`);
      } else {
        console.error('An unexpected error occurred:', e.message);
      }
    } else console.error('An unknown error occurred');
    process.exit(1);
  }
}

main();
