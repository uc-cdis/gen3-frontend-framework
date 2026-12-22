import React from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { JSONValue } from '@gen3/core';
import TableField from './TableField';

const meta = {
  component: TableField as any,
  decorators: [
    (Story) => (
      <div className="bg-base-lighter p-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    deepControls: { enabled: true },
  },
  argTypes: {
    value: { control: 'object' },
    labelText: { control: 'text' },
    params: { control: 'object' },
  },
} satisfies Meta<typeof TableField>;

export default meta;

type Story = StoryObj<typeof meta>;

type Args = {
  value: JSONValue;
  labelText?: string;
  params?: Record<string, any>;
};

const render = (args: Args) =>
  TableField(args.value, args.labelText, args.params);

const sites: JSONValue = [
  {
    site: 'Northfield Example Hospital',
    investigator: 'Alex Sample',
    patients: 12345,
    url: 'https://example.org/neh',
  },
  {
    site: 'Southbank Test Clinic',
    investigator: 'Jamie Placeholder',
    patients: 678,
    url: 'https://example.org/stc',
  },
];

export const ArrayWithColumns: Story = {
  render,
  args: {
    value: sites,
    labelText: 'Participating sites',
    params: {
      columns: [
        { field: 'site', label: 'Site' },
        { field: 'investigator', label: 'Investigator' },
        { field: 'patients', label: 'Patients', type: 'number' },
        { field: 'url', label: 'Website', type: 'link' },
      ],
    },
  } as unknown as never,
};

export const ArrayWithoutColumns: Story = {
  render,
  args: {
    value: sites,
    labelText: 'Participating sites',
  } as unknown as never,
};

export const ObjectAsKeyValue: Story = {
  render,
  args: {
    value: { enrolled: 1200, completed: 950, withdrawn: 40 },
    labelText: 'Enrollment',
    params: { keyLabel: 'Status', valueLabel: 'Participants' },
  } as unknown as never,
};

export const UnsafeLinkShownAsText: Story = {
  render,
  args: {
    value: [
      { name: 'Safe', url: 'https://example.org' },
      { name: 'Unsafe', url: 'javascript:alert(1)' },
    ],
    labelText: 'Links',
    params: {
      columns: [
        { field: 'name', label: 'Name' },
        { field: 'url', label: 'Website', type: 'link' },
      ],
    },
  } as unknown as never,
};

export const NoLabel: Story = {
  render,
  args: { value: sites } as unknown as never,
};

export const EmptyArray: Story = {
  render,
  args: { value: [], labelText: 'Participating sites' } as unknown as never,
};

export const UnsupportedValue: Story = {
  render,
  args: {
    value: 'not a table',
    labelText: 'Participating sites',
  } as unknown as never,
};
