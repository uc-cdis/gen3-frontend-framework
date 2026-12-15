/* eslint-disable jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */
import React from 'react';
import { FaXmark } from 'react-icons/fa6';
import PropertiesTable from './PropertiesTable';
import type { DictionaryEntry } from './types';

const noop = () => undefined;

interface NodePropertiesPanelProps {
  title: string;
  nodeId: string;
  node?: Pick<DictionaryEntry, 'properties' | 'required'>;
  category?: string;
  closeRef: React.Ref<HTMLButtonElement>;
  onClose: () => void;
}

/** The properties of the selected node, over the right side of the graph. */
const NodePropertiesPanel = ({
  title,
  nodeId,
  node,
  category,
  closeRef,
  onClose,
}: NodePropertiesPanelProps) => (
  <section
    aria-label={`${title} properties`}
    className="absolute bottom-4 right-4 top-4 z-30 flex w-2/3 max-w-4xl flex-col overflow-hidden rounded border border-solid border-base-light bg-base-max shadow-lg"
    style={{ cursor: 'default' }}
    // the graph pans and deselects on mouse events, the panel must not
    onMouseDown={(e) => e.stopPropagation()}
    onClick={(e) => e.stopPropagation()}
    onWheel={(e) => e.stopPropagation()}
  >
    <header className="flex items-center justify-between border-0 border-b border-solid border-base-light px-4 py-2">
      <h3 className="m-0 text-lg">{title}</h3>
      <button
        type="button"
        ref={closeRef}
        aria-label="Close properties"
        className="cursor-pointer border-0 bg-transparent p-1"
        onClick={onClose}
      >
        <FaXmark aria-hidden="true" />
      </button>
    </header>
    <div className="overflow-auto p-4">
      <PropertiesTable
        properties={node?.properties ?? {}}
        required={node?.required}
        category={category ?? ''}
        subCategory={nodeId}
        selectedProperty=""
        appendRef={noop}
      />
    </div>
  </section>
);

export default NodePropertiesPanel;
