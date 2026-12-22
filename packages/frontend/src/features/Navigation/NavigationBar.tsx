import type { ReactElement } from 'react';
import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { NavigationButtonProps, NavigationProps } from './types';
import { LinkAuthStatus } from './types';
import NavigationLogo from './NavigationLogo';
import NavigationBarButton from './NavigationBarButton';
import { checkRouteAccess, extractClassName } from './utils';
import { mergeDefaultTailwindClassnames } from '../../utils/mergeDefaultTailwindClassnames';
import { useNavigationAuthState } from './hooks';
import MobileNavMenu from './MobileNavMenu';

interface NavigationBarItemProps {
  item: NavigationButtonProps;
  current: string;
  mergedClassnames: Record<string, string>;
  index: number;
  authStatus: LinkAuthStatus;
}

const NavigationBarItem = ({
  item,
  current,
  mergedClassnames,
  authStatus,
}: NavigationBarItemProps) => {
  const selectedStyle =
    current === item.href ? 'border-accent border-b-4 border-b-accent' : '';

  return (
    <div
      data-current={current === item.href ? true : undefined}
      className={`first:border-l-1 border-r-1 flex-1 border-base-dark ${selectedStyle} ${extractClassName(
        'buttons',
        mergedClassnames,
      )}`}
    >
      <NavigationBarButton
        tooltip={item.tooltip}
        icon={item.icon}
        href={item.href}
        name={item.name}
        classNames={item.classNames}
        noBasePath={item?.noBasePath}
        authStatus={authStatus}
        enabledWithNoAccess={item?.enabledWithNoAccess}
      />
    </div>
  );
};

/**
 * NavigationBar component
 * @param logo - The logo object
 * @param {Array} items - The array of navigation items
 * @param {Object} classNames - The custom class names for different elements of the NavigationBar
 * @param {boolean} hideUnauthorizedLinks - Hist navigation items that the user is not authorized to access. Defaults to false.
 * @returns {ReactElement} The rendered NavigationBar component
 */
const DEFAULT_CLASSNAMES = {
  root: 'flex bg-base-max border-b-1 border-base-dark',
  navigationPanel: 'font-heading',
  logoAndTitlePanel: 'flex justify-center items-center align-middle min-w-24',
  buttons: '',
  login:
    'pl-1 mr-6 bg-base-max text-base-contrast opacity-80 hover:opacity-100',
};

const NavigationBar = ({
  logo = undefined,
  items = [],
  classNames = {},
  hideUnauthorizedLinks = false,
}: NavigationProps): ReactElement => {
  const mergedClassnames = mergeDefaultTailwindClassnames(
    DEFAULT_CLASSNAMES,
    classNames,
  );

  const { loggedIn, pending, mapping, routesConfig } = useNavigationAuthState();

  const pathname = usePathname();
  const [current, setCurrent] = useState(pathname);

  useEffect(() => {
    setCurrent(pathname);
  }, [pathname]);

  const navigationItems = items.map((item, index) => {
    const linkAuthStatus = checkRouteAccess(
      item.href,
      mapping,
      routesConfig,
      loggedIn,
      pending,
    );

    if (hideUnauthorizedLinks && linkAuthStatus !== LinkAuthStatus.Authorized) {
      return null;
    }

    return (
      <NavigationBarItem
        key={`${item.name}-${index}`}
        item={item}
        index={index}
        current={current}
        mergedClassnames={mergedClassnames}
        authStatus={linkAuthStatus}
      />
    );
  });

  return (
    <div
      role="navigation"
      aria-label="main site navigation"
      className={extractClassName('root', mergedClassnames)}
    >
      <div className={extractClassName('logoAndTitlePanel', mergedClassnames)}>
        {logo && <NavigationLogo {...{ ...logo }} />}
      </div>
      <div className="hidden md:flex flex-grow">
        {/* middle section of header */}
      </div>
      <div
        className={`hidden md:flex flex-grow nowrap ${extractClassName(
          'navigationPanel',
          mergedClassnames,
        )}`}
      >
        {navigationItems}
      </div>
      <MobileNavMenu>{navigationItems}</MobileNavMenu>
    </div>
  );
};

export default NavigationBar;
