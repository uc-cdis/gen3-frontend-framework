import React from 'react';
import { FaCircleXmark, FaListUl } from 'react-icons/fa6';

interface NodePopupProps {
  title: string;
  requiredCount: number;
  optionalCount: number;
  /** position of the point the popup hangs from, in px inside its container */
  left: number;
  top: number;
  onOpenProperties: () => void;
  onClose: () => void;
}

const plural = (count: number, word: string) =>
  `${count} ${word} ${count === 1 ? 'property' : 'properties'}`;

/**
 * Small popup under a selected node of the graph: how many properties it has and
 * a button to open them.
 */
const NodePopup = ({
  title,
  requiredCount,
  optionalCount,
  left,
  top,
  onOpenProperties,
  onClose,
}: NodePopupProps) => (
  <div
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
        type="button"
        aria-label="Close popup"
        className="absolute right-1.5 top-1.5 border-0 bg-transparent p-0"
        style={{ color: '#ca4400' }}
        onClick={onClose}
      >
        <FaCircleXmark size={14} aria-hidden="true" />
      </button>
      <ul className="m-0 list-none whitespace-nowrap border-0 border-l border-dotted border-primary p-0 pl-3 text-sm">
        <li className="py-0.5">{plural(requiredCount, 'required')}</li>
        <li className="py-0.5">{plural(optionalCount, 'optional')}</li>
      </ul>
      <button
        type="button"
        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded border-0 bg-primary px-3 py-1.5 text-sm text-primary-contrast"
        onClick={onOpenProperties}
      >
        <FaListUl size={12} aria-hidden="true" />
        Open Properties
      </button>
    </div>
  </div>
);

export default NodePopup;
