import React from 'react';
import { Button, Menu } from '@mantine/core';
import { FaDownload, FaListUl } from 'react-icons/fa6';
import { CategoryBadge } from './categoryStyle';
import type { DataModelStructureEntry } from './graphStructure';
import type { TemplateFormat } from './templates';

interface DataModelStructureProps {
  structure: DataModelStructureEntry[];
  /** category of every node, for its icon */
  categoryOf: (nodeId: string) => string | undefined;
  propertiesOpen: boolean;
  onToggleProperties: () => void;
  /** undefined when the selection has no templates to download */
  onDownloadTemplates?: (format: TemplateFormat) => void;
  downloading?: boolean;
}

const summary = (entry: DataModelStructureEntry) => {
  const nodes = entry.nodesBefore.length;
  const links = entry.linksBefore.length;
  return `${nodes} ${nodes === 1 ? 'node' : 'nodes'} with ${links} ${
    links === 1 ? 'link' : 'links'
  }`;
};

/**
 * The path from the root to the selected node: the nodes every route passes
 * through and, between them, how many other nodes and links there are.
 */
const DataModelStructure = ({
  structure,
  categoryOf,
  propertiesOpen,
  onToggleProperties,
  onDownloadTemplates,
  downloading = false,
}: DataModelStructureProps) => {
  if (structure.length === 0) return null;
  return (
    <section
      aria-label="Data model structure"
      className="mt-4 rounded border border-solid border-base-light bg-base-max"
    >
      <h3 className="m-0 border-0 border-b border-solid border-base-light bg-base-lightest px-3 py-2 text-base text-primary">
        Data Model Structure
      </h3>
      <div className="p-3">
        <ol className="relative m-0 list-none p-0">
          {/* the dotted line joining the icons */}
          <span
            aria-hidden="true"
            className="absolute bottom-3 left-2.5 top-3 border-0 border-l border-dotted border-primary"
          />
          {structure.map((entry) => (
            <li key={entry.nodeId} className="relative">
              {entry.nodesBefore.length > 0 ? (
                <div className="py-2 pl-8 text-sm">{summary(entry)}</div>
              ) : null}
              <div className="relative flex items-center gap-3 py-1">
                <span className="relative bg-base-max">
                  <CategoryBadge category={categoryOf(entry.nodeId)} />
                </span>
                <span>{entry.nodeId}</span>
              </div>
            </li>
          ))}
        </ol>
        <Button
          fullWidth
          mt="md"
          leftSection={<FaListUl size={14} aria-hidden="true" />}
          aria-expanded={propertiesOpen}
          onClick={onToggleProperties}
        >
          {propertiesOpen ? 'Close Properties' : 'Open Properties'}
        </Button>
        {onDownloadTemplates ? (
          <Menu position="bottom" withinPortal>
            <Menu.Target>
              <Button
                fullWidth
                mt="sm"
                loading={downloading}
                leftSection={<FaDownload size={14} aria-hidden="true" />}
              >
                Download Templates
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item onClick={() => onDownloadTemplates('tsv')}>
                TSV
              </Menu.Item>
              <Menu.Item onClick={() => onDownloadTemplates('json')}>
                JSON
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        ) : null}
      </div>
    </section>
  );
};

export default DataModelStructure;
