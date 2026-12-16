import { createErrorPageGetServerSideProps } from '../ErrorPage/data';

export const Custom404PageGetServerSideProps =
  createErrorPageGetServerSideProps(
    '404',
    'config404',
    "# 404: Page Not Found \n Sorry, we couldn't find the page you were looking for.",
  );
