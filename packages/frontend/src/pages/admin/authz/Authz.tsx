import React from 'react';
import type { NavPageLayoutProps } from '../../../features/Navigation';
import { NavPageLayout } from '../../../features/Navigation';
import { type Authz, Gen3Authz } from '../../../features/Authz';

interface Props extends NavPageLayoutProps {
  authz: Authz;
}

const AuthzPage = ({ headerProps, footerProps, authz }: Props) => {
  return (
    <NavPageLayout
      {...{ headerProps, footerProps }}
      headerProps={headerProps}
      headerMetadata={{
        title: 'Gen3 Authz Editor Page',
        content: 'Authz Editor page',
        key: 'gen3-authz-editor-page',
      }}
    >
      <Gen3Authz authz={authz} />
    </NavPageLayout>
  );
};

export default AuthzPage;
