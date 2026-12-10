import type { GetServerSideProps, GetServerSidePropsContext } from 'next';
import { GEN3_COMMONS_NAME } from '@gen3/core';
import ContentSource from '../../lib/content';
import { getNavPageLayoutPropsFromConfig } from '../../lib/common/staticProps';
import {
  parseAuthzConfig,
  resolveRoute,
  type RouteAccess,
} from '../../lib/authz/routeAuthz';
import type { RouteRule } from '../../lib/authz/type';
import {
  findStaticPage,
  normalizeStaticPath,
  parseStaticPagesConfig,
  sanitizeStaticHtml,
} from '../../lib/staticPages/staticPages';
import type { StaticConfigPageProps } from './types';

/**
 * Decides whether the current request may see a page, given its authz.json rule.
 * Supplied by the app because it owns session/JWT verification and Arborist access
 * (see the app's proxy). Same semantics as the proxy: 'allowed' | 'loginRequired' | 'forbidden'.
 */
export type StaticPageAccessChecker = (
  rule: RouteRule,
  context: GetServerSidePropsContext,
) => Promise<RouteAccess>;

export interface StaticConfigPageOptions {
  /**
   * Required for gated pages. If a page's authz.json rule needs login or authz and no
   * checker is supplied, the page is not served (fails closed).
   */
  checkAccess?: StaticPageAccessChecker;
}

const needsAccessCheck = (rule: RouteRule | undefined): rule is RouteRule =>
  !!rule && ((rule.loginRequired ?? true) || (rule.authz?.length ?? 0) > 0);

/**
 * getServerSideProps for the config-driven static page. Meant to be used from an
 * app catch-all route (pages/[...staticPage].tsx). Unknown paths 404.
 */
export const StaticConfigPageGetServerSideProps =
  (
    options: StaticConfigPageOptions = {},
  ): GetServerSideProps<StaticConfigPageProps> =>
  async (context) => {
    const db = ContentSource.getContentDatabase();
    // resolvedUrl excludes basePath and includes the query string
    const pathname = normalizeStaticPath(context.resolvedUrl);

    let page;
    try {
      const configPath = `${GEN3_COMMONS_NAME}/staticPages.json`;
      if (!(await db.exists(configPath))) return { notFound: true };
      const pagesConfig = parseStaticPagesConfig(await db.get(configPath));
      page = findStaticPage(pagesConfig, pathname);
    } catch (err) {
      console.error(err);
      return { notFound: true };
    }
    if (!page) return { notFound: true };

    // Gating uses the same rules as authz.json
    let rule: RouteRule | undefined;
    try {
      const authz = parseAuthzConfig(
        await db.get(`${GEN3_COMMONS_NAME}/authz.json`),
      );
      rule = resolveRoute(authz.routes, pathname);
    } catch (err) {
      // cannot determine the rules: do not serve
      console.error(`staticPages: cannot load authz.json for ${pathname}`, err);
      return { notFound: true };
    }

    if (needsAccessCheck(rule)) {
      if (!options.checkAccess) {
        console.error(
          `staticPages: ${pathname} requires access control but no checkAccess was provided`,
        );
        return { notFound: true };
      }
      const access = await options.checkAccess(rule, context);
      if (access === 'loginRequired') {
        return {
          redirect: {
            destination: `/Login?referer=${encodeURIComponent(pathname)}`,
            permanent: false,
          },
        };
      }
      if (access === 'forbidden') {
        return {
          redirect: {
            destination: rule.redirect403 ?? '/403',
            permanent: false,
          },
        };
      }
    }

    let rawHtml: string;
    try {
      rawHtml =
        page.html ??
        (
          await db.get<{ html: string }>(
            `${GEN3_COMMONS_NAME}/${page.htmlFile}`,
          )
        ).html;
    } catch (err) {
      console.error(`staticPages: cannot load content for ${pathname}`, err);
      return { notFound: true };
    }

    return {
      props: {
        ...(await getNavPageLayoutPropsFromConfig()),
        title: page.title,
        ...(page.description ? { description: page.description } : {}),
        html: sanitizeStaticHtml(rawHtml),
        ...(page.className ? { className: page.className } : {}),
      },
    };
  };
