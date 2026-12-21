import React, { ReactElement } from 'react';

import { LinkAuthStatus, NavigationProps } from '../types';
import NavigationBarButton from '../NavigationBarButton';
import NavigationLogo from '../NavigationLogo';
import LoginButton from '../../../components/Login/LoginButton';
import { AiOutlineLogin as LoginIcon } from 'react-icons/ai';
import { checkRouteAccess, extractClassName } from '../utils';
import ActionMenu from '../ActionMenu';
import { mergeDefaultTailwindClassnames } from '../../../utils/mergeDefaultTailwindClassnames';
import { LoginButtonVisibility } from '../../../components/Login/types';
import { TopBarProps } from '../TopBar/types';
import { useNavigationAuthState } from '../hooks';
import MobileNavMenu from '../MobileNavMenu';

export interface HorizontalNavigationBarProps extends NavigationProps {
  readonly actions: TopBarProps;
  loginIcon?: ReactElement | string;
}

const HorizontalNavigationBar = ({
  actions,
  items,
  logo = undefined,
  loginIcon = <LoginIcon size={'3.15rem'} />,
  classNames = {},
  hideUnauthorizedLinks = false,
}: HorizontalNavigationBarProps) => {
  const classNamesDefaults = {
    root: 'py-3 border-b-1 border-base-light shadow-sm',
    navigationPanel: 'font-heading font-bold tracking-wide text-xl space-x-4',
    login:
      'pl-1 mr-6 bg-base-max text-base-contrast opacity-80 hover:opacity-100',
  };

  const mergedClassnames = mergeDefaultTailwindClassnames(
    classNamesDefaults,
    classNames,
  );

  const { loggedIn, pending, mapping, routesConfig } = useNavigationAuthState();

  const navigationItems = (
    <>
      {items?.map((x, index) => {
        const linkAuthStatus = checkRouteAccess(
          x.href,
          mapping,
          routesConfig,
          loggedIn,
          pending,
        );
        if (
          hideUnauthorizedLinks &&
          linkAuthStatus !== LinkAuthStatus.Authorized
        ) {
          return null;
        }

        return (
          <div key={`${x.name}-${index}`}>
            <NavigationBarButton
              tooltip={x.tooltip}
              icon={x.icon}
              href={x.href}
              name={x.name}
              classNames={x.classNames}
              noBasePath={x?.noBasePath}
              authStatus={LinkAuthStatus.Authorized}
              enabledWithNoAccess={x?.enabledWithNoAccess}
            />
          </div>
        );
      })}
    </>
  );

  return (
    <div
      className={`flex justify-between ${extractClassName(
        'root',
        mergedClassnames,
      )}`}
    >
      <div
        className={`flex justify-center items-center align-middle ${extractClassName(
          'logo',
          mergedClassnames,
        )}`}
      >
        {logo && <NavigationLogo {...{ ...logo }} />}
      </div>
      <div
        className={`hidden md:flex justify-center items-center align-middle ${extractClassName(
          'navigationPanel',
          mergedClassnames,
        )}`}
      >
        {navigationItems}
      </div>
      <div />
      {items?.length ? <MobileNavMenu>{navigationItems}</MobileNavMenu> : null}
      <div className="flex items-center align-middle mr-3">
        {actions.loginButtonVisibility === LoginButtonVisibility.Visible ? (
          <LoginButton
            icon={loginIcon}
            hideText
            className={`${extractClassName('login', mergedClassnames)}`}
            tooltip={'Login to the commons'}
            visibility={actions?.loginButtonVisibility}
          />
        ) : null}
        <ActionMenu items={actions.items} />
      </div>
    </div>
  );
};

export default HorizontalNavigationBar;
