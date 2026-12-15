import type { MutableRefObject } from 'react';
import React, { useCallback, useMemo, useState } from 'react';
import type { MatchingSearchResult, ViewType } from './types';
import { getPropertyCount, SearchPathToPropertyIdString } from './utils';
import ViewSelector from './ViewSelector';
import TableSearch from './TableSearch';
import { useDictionaryContext } from './DictionaryProvider';
import CategoryPanel from './CategoryPanel';
import GraphView from './GraphView';
import { useScrollIntoView } from '@mantine/hooks';
import { Tabs } from '@mantine/core';
import { showNotification } from '@mantine/notifications';
import DataModelStructure from './DataModelStructure';
import { formatDataForGraph } from './graphViewDataUtils';
import {
  getAllRoutes,
  getDataModelStructure,
  getRelatedNodeIds,
} from './graphStructure';
import { downloadTemplates, getTemplateNodeIds } from './templates';
import type { TemplateFormat } from './templates';

const Dictionary = () => {
  const [selectedId, setSelectedId] = useState('');
  const [view, setView] = useState<ViewType>('table');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  // the property picked in the search results, shown in the node's properties
  const [selectedProperty, setSelectedProperty] = useState('');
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
  const graph = useMemo(() => formatDataForGraph(dictionary), [dictionary]);
  const graphEdges = graph.rawEdges;
  const structure = useMemo(
    () =>
      selectedNodeId ? getDataModelStructure(selectedNodeId, graphEdges) : [],
    [selectedNodeId, graphEdges],
  );
  // the nodes on the way to the root; the routes themselves are only needed
  // for the download, so they are worked out there
  const templateNodeIds = useMemo(
    () =>
      selectedNodeId
        ? getTemplateNodeIds([...getRelatedNodeIds(selectedNodeId, graphEdges)])
        : [],
    [selectedNodeId, graphEdges],
  );

  const handleDownloadTemplates = useCallback(
    async (format: TemplateFormat) => {
      if (!selectedNodeId) return;
      setDownloading(true);
      try {
        await downloadTemplates({
          format,
          nodeIds: templateNodeIds,
          routes: getAllRoutes(selectedNodeId, graphEdges),
          nodeName: selectedNodeId,
          dictionaryVersion,
        });
      } catch (error) {
        // announced to assistive technology by the notification
        showNotification({
          title: 'Template download failed',
          message: error instanceof Error ? error.message : 'Please try again.',
          color: 'red',
        });
      } finally {
        setDownloading(false);
      }
    },
    [selectedNodeId, templateNodeIds, graphEdges, dictionaryVersion],
  );

  // A search result scrolls the table to the property. In the graph it selects
  // the result's node; its properties open on that property when asked for.
  const selectResult = useCallback(
    (item: MatchingSearchResult) => {
      setSelectedId(() => SearchPathToPropertyIdString(item));
      if (view !== 'graph') return;
      setSelectedNodeId(item.category);
      setSelectedProperty(item.property);
      setPropertiesOpen(false);
    },
    [view],
  );

  // clicking in the graph picks a node, not a property
  const selectNode = useCallback((id: string | null) => {
    setSelectedNodeId(id);
    setSelectedProperty('');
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
      <aside
        aria-label="Dictionary search and structure"
        className="w-1/4 overflow-auto p-4"
      >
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
          <TableSearch selectItem={selectResult} />
          {view === 'graph' && selectedNodeId ? (
            <DataModelStructure
              structure={structure}
              categoryOf={(id) => dictionary[id]?.category}
              propertiesOpen={propertiesOpen}
              onToggleProperties={() => setPropertiesOpen((open) => !open)}
              onDownloadTemplates={
                config?.showDownloads && templateNodeIds.length > 0
                  ? handleDownloadTemplates
                  : undefined
              }
              downloading={downloading}
            />
          ) : null}
        </div>
      </aside>
      <section
        aria-label="Data dictionary"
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
                  dictionary={dictionary}
                  graph={graph}
                  selectedNodeId={selectedNodeId}
                  selectedProperty={selectedProperty}
                  onSelectNode={selectNode}
                  propertiesOpen={propertiesOpen}
                  onPropertiesOpenChange={setPropertiesOpen}
                />
              </Tabs.Panel>
            </Tabs>
          ) : (
            categoryPanelTable
          )}
        </div>
      </section>
    </>
  );
};

export default React.memo(Dictionary);
