import React, { MutableRefObject, useCallback, useMemo, useState } from 'react';
import { MatchingSearchResult, ViewType } from './types';
import { getPropertyCount, SearchPathToPropertyIdString } from './utils';
import ViewSelector from './ViewSelector';
import TableSearch from './TableSearch';
import { useDictionaryContext } from './DictionaryProvider';
import CategoryPanel from './CategoryPanel';
import GraphView from './GraphView';
import { useScrollIntoView } from '@mantine/hooks';
import { Tabs } from '@mantine/core';
import DataModelStructure from './DataModelStructure';
import { getGraphEdges } from './graphViewDataUtils';
import { getAllRoutes, getDataModelStructure } from './graphStructure';
import { downloadTemplates, getTemplateNodeIds } from './templates';
import type { TemplateFormat } from './templates';

const Dictionary = () => {
  const [selectedId, setSelectedId] = useState('');
  const [view, setView] = useState<ViewType>('table');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const {
    dictionary,
    categories,
    visibleCategories,
    config,
    dictionaryVersion,
  } = useDictionaryContext();

  const { scrollIntoView, targetRef, scrollableRef } = useScrollIntoView<
    HTMLSpanElement,
    HTMLDivElement
  >({
    offset: 60,
  });

  // the node selected in the graph: its place in the data model and the templates
  const graphEdges = useMemo(() => getGraphEdges(dictionary), [dictionary]);
  const structure = useMemo(
    () =>
      selectedNodeId ? getDataModelStructure(selectedNodeId, graphEdges) : [],
    [selectedNodeId, graphEdges],
  );
  const routes = useMemo(
    () => (selectedNodeId ? getAllRoutes(selectedNodeId, graphEdges) : []),
    [selectedNodeId, graphEdges],
  );
  const templateNodeIds = useMemo(
    () => getTemplateNodeIds([...new Set(routes.flat())]),
    [routes],
  );

  const handleDownloadTemplates = useCallback(
    async (format: TemplateFormat) => {
      if (!selectedNodeId) return;
      setDownloading(true);
      try {
        await downloadTemplates({
          format,
          nodeIds: templateNodeIds,
          routes,
          nodeName: selectedNodeId,
          dictionaryVersion: dictionaryVersion ?? config?.version,
        });
      } finally {
        setDownloading(false);
      }
    },
    [
      selectedNodeId,
      templateNodeIds,
      routes,
      dictionaryVersion,
      config?.version,
    ],
  );

  const scrollTo = useCallback((item: MatchingSearchResult) => {
    setSelectedId(() => SearchPathToPropertyIdString(item));
  }, []);

  const scrollToSelection = useCallback(
    (itemRef: HTMLSpanElement) => {
      // @ts-expect-error need to refactor this
      (targetRef.current as MutableRefObject<HTMLDivElement>) = itemRef;
      scrollIntoView();
    },
    [scrollIntoView, targetRef],
  );
  const categoryPanelTable =
    Object.keys(categories).length &&
    Object.keys(categories).map((category) => (
      <CategoryPanel
        key={category}
        category={category}
        selectedId={selectedId}
        scrollToSelection={scrollToSelection}
      />
    ));

  return (
    <>
      <div className="w-1/4 overflow-auto p-4">
        <div className="h-full">
          {config?.showGraph ? (
            <ViewSelector view={view} setView={setView} />
          ) : null}
          <span>
            The current commons dictionary has{' '}
            <span className="font-bold">{visibleCategories.length}</span> nodes
            and{' '}
            <span className="font-bold">
              {getPropertyCount(visibleCategories, dictionary)}
            </span>{' '}
            properties
          </span>
          <TableSearch selectItem={scrollTo} />
          {view === 'graph' && selectedNodeId ? (
            <DataModelStructure
              structure={structure}
              categoryOf={(id) => dictionary[id]?.category}
              propertiesOpen={propertiesOpen}
              onToggleProperties={() => setPropertiesOpen((open) => !open)}
              onDownloadTemplates={
                templateNodeIds.length > 0 ? handleDownloadTemplates : undefined
              }
              downloading={downloading}
            />
          ) : null}
        </div>
      </div>
      <div
        className="w-3/4 overflow-auto bg-base-lighter"
        ref={scrollableRef as React.Ref<HTMLDivElement>}
      >
        <div className="h-full">
          {config?.showGraph ? (
            <Tabs value={view} keepMounted={false} className="h-full">
              <Tabs.Panel value="table" className="p-4">
                {categoryPanelTable}
              </Tabs.Panel>
              <Tabs.Panel value="graph" className="h-full">
                <GraphView
                  categories={categories}
                  dictionary={dictionary}
                  selectedId={selectedId}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={setSelectedNodeId}
                  propertiesOpen={propertiesOpen}
                  onPropertiesOpenChange={setPropertiesOpen}
                />
              </Tabs.Panel>
            </Tabs>
          ) : (
            categoryPanelTable
          )}
        </div>
      </div>
    </>
  );
};

export default React.memo(Dictionary);
