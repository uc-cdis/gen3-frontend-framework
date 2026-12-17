// @ts-check

'use strict';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const dns = require('dns');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { withJupyterWorkspaces } = require('@gen3/workspaces/server');

const basePath = process.env.BASE_PATH || '';

dns.setDefaultResultOrder('ipv4first');

const isDev = process.env.NODE_ENV === 'development';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const withMDX = require('@next/mdx')({
  extension: /\.(md|mdx)$/,
  options: {
    remarkPlugins: [],
    rehypePlugins: [],
  },
});

const packageJson = require(
  path.resolve(
    __dirname,
    '..',
    '..',
    'node_modules',
    '@gen3',
    'frontend',
    'package.json',
  ),
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    version: process.env.npm_package_version,
    NEXT_PUBLIC_GEN3_VERSION: packageJson.version,
  },
  /* -- uncomment for logging in production
  compiler: {
    removeConsole: false,
  },
  --- */
  reactStrictMode: true,
  output: 'standalone',
  allowedDevOrigins: ['local.io', '*.local.io'],
  // Off by default (source maps are ~70MB); set GEN3_SOURCE_MAPS=1 to enable.
  productionBrowserSourceMaps: process.env.GEN3_SOURCE_MAPS === '1',
  pageExtensions: ['mdx', 'md', 'jsx', 'js', 'tsx', 'ts'],
  basePath: basePath,
  logging: {
    fetches: {
      fullUrl: true,
    },
    /* -- uncomment for more logging
    browserToTerminal: true,
    serverFunctions: true,
    incomingRequests: true,
    --- */
  },
  webpack: (config) => {
    config.infrastructureLogging = {
      level: 'error',
    };

    config.resolve = config.resolve || {};

    config.resolve.alias = {
      ...config.resolve.alias,
      '@gen3/core$': path.resolve(__dirname, '../core/src/index.ts'),
      // Specific sub-path aliases (these bypass barrel files)
      '@gen3/frontend/app': path.resolve(
        __dirname,
        '../frontend/src/exports/app.ts',
      ),
      '@gen3/frontend/explorerRenderers': path.resolve(
        __dirname,
        '../frontend/src/exports/explorerRenderers.ts',
      ),
      '@gen3/frontend/content': path.resolve(
        __dirname,
        '../frontend/src/exports/content.ts',
      ),
      '@gen3/workspaces': path.resolve(__dirname, '../workspaces/src/index.ts'),
      '@gen3/workspaces/server': path.resolve(
        __dirname,
        '../workspaces/src/server.ts',
      ),
    };

    if (isDev) {
      // Follow symlinks so webpack sees the real paths for local @gen3
      // packages, keeping them outside the node_modules snapshot scope.
      config.resolve.symlinks = true;

      config.watchOptions = {
        ...config.watchOptions,
        // Exclude non-@gen3 node_modules so file-level changes trigger HMR
        ignored: /node_modules[/\\](?!@gen3[/\\])/,
      };

      // Merge with existing snapshot config instead of replacing it.
      // Exclude local @gen3 packages from managed-path snapshotting so webpack
      // watches individual file changes instead of package.json version bumps.
      config.snapshot = {
        ...config.snapshot,
        managedPaths: [/^(.+?[\\/]node_modules[\\/])(?!@gen3[\\/])/],
        immutablePaths: [],
      };
    } else {
      // In production builds, disable symlinks for faster resolution
      config.resolve.symlinks = false;
    }
    return config;
  },
  async rewrites() {
    // Gen3's revproxy sends /api/ to sheepdog on deployed servers, so these
    // public prefixes map onto the Next.js handlers in pages/api.
    const publicApiRewrites = [
      {
        source: '/workspace-api/:path*',
        destination: '/api/:path*',
      },
      {
        source: '/frontend-api/:path*',
        destination: '/api/:path*',
      },
    ];
    if (isDev) {
      const GEN3_TARGET =
        process.env.NEXT_PUBLIC_GEN3_API_TARGET || 'https://localhost';

      return [
        ...publicApiRewrites,
        { source: '/_status', destination: `${GEN3_TARGET}/_status` },
        { source: '/user/:path*', destination: `${GEN3_TARGET}/user/:path*` },
        {
          source: '/guppy/:path*',
          destination: `${GEN3_TARGET}/guppy/:path*`,
        },
        { source: '/job/:path*', destination: `${GEN3_TARGET}/job/:path*` },
        { source: '/mds/:path*', destination: `${GEN3_TARGET}/mds/:path*` },
        {
          source: '/ai-search/:path*',
          destination: `${GEN3_TARGET}/ai-search/:path*`,
        },
        {
          source: '/authz/:path*',
          destination: `${GEN3_TARGET}/authz/:path*`,
        },
        {
          source: '/lw-workspace/proxy/',
          destination: `${GEN3_TARGET}/lw-workspace/proxy/`,
        },
        {
          source: '/lw-workspace/:path*',
          destination: `${GEN3_TARGET}/lw-workspace/:path*`,
        },
        {
          source: '/api/v0/submission/:path*',
          destination: `${GEN3_TARGET}/api/v0/submission/:path*`,
        },
        { source: '/wts/:path*', destination: `${GEN3_TARGET}/wts/:path*` },
        {
          source: '/library/lists/:path*',
          destination: `${GEN3_TARGET}/library/lists/:path*`,
        },
        // The manifest service redirects `/manifests` to `/manifests/` using
        // its own absolute host, which the browser then blocks with CORS.
        // Send the trailing slash upstream so the redirect never happens.
        {
          source: '/manifests',
          destination: `${GEN3_TARGET}/manifests/`,
        },
        {
          source: '/manifests/:path*',
          destination: `${GEN3_TARGET}/manifests/:path*`,
        },
        {
          source: '/dashboard/:path*',
          destination: `${GEN3_TARGET}/dashboard/:path*`,
        },
        {
          source: '/requestor/:path*',
          destination: `${GEN3_TARGET}/requestor/:path*`,
        },
        {
          source: '/index/:path*',
          destination: `${GEN3_TARGET}/index/:path*`,
        },
        { source: '/fhir/:path*', destination: `${GEN3_TARGET}/fhir/:path*` },
        {
          source: '/login',
          destination: `${GEN3_TARGET}/login`,
        },
        {
          source: '/api/search/:path*',
          destination: `${GEN3_TARGET}/api/search/:path*`,
        },
      ];
    } else {
      return publicApiRewrites;
    }
  },
  async headers() {
    return [
      {
        source: '/(.*)?', // Matches all pages
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
        ],
      },
      {
        source: '/Workspaces/(.*)?',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Cross-Origin-Embedder-Policy',
            // 'credentialless' is less strict than 'require-corp' — allows
            // cross-origin iframes without CORP headers, needed in dev when
            // the remote Jupyter server doesn't send COEP headers.
            value: isDev ? 'credentialless' : 'require-corp',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
        ],
      },
    ];
  },
  transpilePackages: ['@gen3/core', '@gen3/frontend', '@gen3/workspaces'],
};

// IMPORTANT: actually export your config (wrapped by plugins)
module.exports = withMDX(withJupyterWorkspaces(nextConfig));
