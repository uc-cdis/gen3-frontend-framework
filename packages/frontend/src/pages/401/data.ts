import { createErrorPageGetServerSideProps } from '../ErrorPage/data';

export const Custom401PageGetServerSideProps =
  createErrorPageGetServerSideProps(
    '401',
    'config401',
    '# 401: Unauthorized \n User is known but not authorized/activated in the system',
  );
