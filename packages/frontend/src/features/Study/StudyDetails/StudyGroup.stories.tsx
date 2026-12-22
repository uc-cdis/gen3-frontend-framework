import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import type { JSONObject } from '@gen3/core';
import StudyGroup from './StudyGroup';
import type { StudyDetailsField } from '../types';

const data: JSONObject = {
  project_number: '1U18EB029257-01',
  project_title: 'Data Commons Framework Services',
  funding_agency: 'NIH',
};

const fields: StudyDetailsField[] = [
  {
    name: 'Project Number',
    field: 'project_number',
    label: 'Project Number',
    contentType: 'string',
  },
  {
    name: 'Project Title',
    field: 'project_title',
    label: 'Project Title',
    contentType: 'string',
  },
  {
    name: 'Funding Agency',
    field: 'funding_agency',
    label: 'Funding Agency',
    contentType: 'string',
  },
];

const meta = {
  component: StudyGroup,
  args: {
    data,
    header: 'Award',
    fields,
  },
} satisfies Meta<typeof StudyGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Award')).toBeVisible();
    await expect(canvas.getByText('1U18EB029257-01')).toBeVisible();
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};

export const Collapsible: Story = {
  args: { collapsible: true },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: /Award/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText('1U18EB029257-01')).toBeVisible();

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.getByText('1U18EB029257-01')).not.toBeVisible();
  },
};

export const CollapsedByDefault: Story = {
  args: { collapsible: true, defaultCollapsed: true },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: /Award/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.getByText('1U18EB029257-01')).not.toBeVisible();

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText('1U18EB029257-01')).toBeVisible();
  },
};

export const DefaultCollapsedIgnoredWithoutCollapsible: Story = {
  name: 'defaultCollapsed ignored unless collapsible',
  args: { defaultCollapsed: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1U18EB029257-01')).toBeVisible();
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};

export const NoContent: Story = {
  args: { data: {}, collapsible: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Award')).not.toBeInTheDocument();
  },
};
