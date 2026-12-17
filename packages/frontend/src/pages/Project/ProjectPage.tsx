import { useRouter } from 'next/router';
import { isString } from 'lodash';
import { Project } from '../../features/Project';
import { NavPageLayout, NavPageLayoutProps } from '../../features/Navigation';

const ProjectPage = ({
  headerProps,
  footerProps,
  headerMetadata,
}: NavPageLayoutProps) => {
  const router = useRouter();
  const projectId = isString(router.query.projectId)
    ? router.query.projectId
    : undefined;

  return (
    <NavPageLayout
      {...{ headerProps, footerProps }}
      headerMetadata={{
        title: 'Gen3 Profile Page',
        content: 'Profile page',
        key: 'gen3-profile-page',
        ...(headerMetadata ? headerMetadata : {}),
      }}
    >
      <Project projectId={projectId} />
    </NavPageLayout>
  );
};

export default ProjectPage;
