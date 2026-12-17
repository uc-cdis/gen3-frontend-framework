import { createErrorPageGetServerSideProps } from '../ErrorPage/data';

export const Custom403PageGetServerSideProps =
  createErrorPageGetServerSideProps(
    '403',
    'config403',
    '# 403: Not Authorized \n You are not authorized to access this page. If you believe this is an error, contact your administrator or support.',
  );
