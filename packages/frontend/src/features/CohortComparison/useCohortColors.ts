import { useMantineTheme } from '@mantine/core';

/** Colors for the primary (S1) and comparison (S2) cohorts, taken from the theme. */
export const useCohortColors = (): [string, string] => {
  const theme = useMantineTheme();
  return [theme.colors.primary[4], theme.colors.accent[4]];
};
