/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events */
import React, { useEffect, useRef } from 'react';
import { FaCircleXmark, FaListUl } from 'react-icons/fa6';
import pluralize from '@theothergothamdev/pluralize-ts';
import { getNodePropertyCounts } from './utils';
import type { DictionaryEntry } from './types';

interface NodePopupProps {
  title: string;
  /** the node whose properties are counted */
  node?: Pick<DictionaryEntry, 'properties' | 'required'>;
  /** position of the point the popup hangs from, in px inside its container */
  left: number;
  top: number;
  /** move the keyboard focus into the popup when it opens */
  focusOnOpen?: boolean;
  /** the node's properties are shown, so the button closes them */
  propertiesOpen?: boolean;
  onToggleProperties: () => void;
  onClose: () => void;
}

const propertyCount = (count: number, kind: string) =>
  `${count} ${kind} ${pluralize('property', count)}`;

/**
 * Small popup under a selected node of the graph: how many properties it has and
 * a button to open them.
 */
const NodePopup = ({
  title,
  node,
  focusOnOpen = false,
  left,
  top,
  propertiesOpen = false,
  onToggleProperties,
  onClose,
}: NodePopupProps) => {
  const { required, optional } = getNodePropertyCounts(node);
  const openRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusOnOpen) openRef.current?.focus();
  }, [focusOnOpen]);
  return (
    <div
      // a non-modal popup: the native dialog element positions itself
      // eslint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="dialog"
      aria-label={`${title} properties summary`}
      className="absolute z-20 -translate-x-1/2"
      style={{ left, top }}
      // the graph pans and deselects on mouse events, the popup must not
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <span className="absolute left-1/2 top-0 -ml-2 -mt-1.5 h-3 w-3 rotate-45 border-l border-t border-base-light bg-base-max" />
      <div className="relative mt-1 rounded-md border border-base-light bg-base-max p-3 pr-8 shadow-lg">
        <button
          aria-label={`Close ${title} summary`}
          className="absolute right-1.5 top-1.5 border-0 bg-transparent p-0"
          style={{ color: '#ca4400' }}
          onClick={onClose}
        >
          <FaCircleXmark size={14} aria-hidden="true" />
        </button>
        <ul className="m-0 list-none whitespace-nowrap border-0 border-l border-dotted border-primary p-0 pl-3 text-sm">
          <li className="py-0.5">{propertyCount(required, 'required')}</li>
          <li className="py-0.5">{propertyCount(optional, 'optional')}</li>
        </ul>
        <button
          ref={openRef}
          className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded border-0 bg-primary px-3 py-1.5 text-sm text-primary-contrast"
          aria-expanded={propertiesOpen}
          onClick={onToggleProperties}
        >
          <FaListUl size={12} aria-hidden="true" />
          {propertiesOpen ? 'Close Properties' : 'Open Properties'}
        </button>
      </div>
    </div>
  );
};

export default NodePopup;
