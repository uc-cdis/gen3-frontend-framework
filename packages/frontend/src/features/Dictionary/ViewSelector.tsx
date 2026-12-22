import React from 'react';
import type { ViewType } from './types';

const SelectedStyle = (selected: boolean): string => {
  return `${
    selected
      ? 'bg-primary text-primary-contrast'
      : 'bg-base-max text-base-contrast-max'
  } text-md py-2 px-10 first:rounded-tl-md first:rounded-bl-md last:rounded-tr-md last:rounded-br-md border-2 border-primary`;
};

interface ViewSelectorProps {
  view: ViewType;
  setView: (_: ViewType) => void;
}
const ViewSelector = ({ view, setView }: ViewSelectorProps) => {
  return (
    <fieldset className="m-0 flex min-w-0 justify-center border-0 border-b-2 border-base-light px-0 py-10">
      <legend className="sr-only">Dictionary view</legend>
      <button
        aria-pressed={view === 'table'}
        className={SelectedStyle(view === 'table')}
        onClick={() => setView('table')}
      >
        Table View
      </button>
      <button
        aria-pressed={view === 'graph'}
        className={SelectedStyle(view === 'graph')}
        onClick={() => setView('graph')}
      >
        Graph View
      </button>
    </fieldset>
  );
};

export default ViewSelector;
