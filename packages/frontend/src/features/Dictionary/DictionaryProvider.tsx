import type { ReactNode } from 'react';
import React, { createContext, useMemo, useState } from 'react';
import type {
  DictionaryProps,
  DictionarySearchDocument,
  DataDictionary} from './types';
import {
  DictionaryEntry
} from './types';
import type { JSONObject } from '@gen3/core';
import {
  categoryFilter,
  categoryReduce,
  getDictionaryWithExcludeSystemProperties,
} from './utils';
import { KEY_FOR_SEARCH_HISTORY, MAX_SEARCH_HISTORY } from './constants';

interface DictionaryProviderValue extends DictionaryProps {
  setPropertyDetails: React.Dispatch<React.SetStateAction<JSONObject>>;
  propertyDetails: JSONObject;
  categories: any;
  documents: Array<DictionarySearchDocument>;
  visibleCategories: string[];
  dictionary: DataDictionary;
  dictionaryVersion?: string;
}

const DictionaryContext = createContext<DictionaryProviderValue>({
  config: {
    showGraph: false,
    showDownloads: false,
    historyStorageId: KEY_FOR_SEARCH_HISTORY,
    maxHistoryItems: MAX_SEARCH_HISTORY,
  },
  dictionary: {},
  setPropertyDetails: () => null,
  propertyDetails: {} as JSONObject,
  categories: [],
  documents: [],
  visibleCategories: [],
});

const useDictionaryContext = () => {
  const context = React.useContext(DictionaryContext);
  if (context === undefined) {
    throw Error(
      'Discovery must be used  must be used inside of a DiscoveryContext',
    );
  }
  return context;
};

interface DictionaryProviderProps extends DictionaryProps {
  children: ReactNode;
  dictionary: DataDictionary;
  dictionaryVersion?: string;
}

const DictionaryProvider = ({
  children,
  config,
  dictionary,
  dictionaryVersion,
}: DictionaryProviderProps) => {
  const [propertyDetails, setPropertyDetails] = useState<JSONObject>({});

  const processedDictionary = useMemo(
    () => getDictionaryWithExcludeSystemProperties(dictionary),
    [dictionary],
  );

  const categories = useMemo(() => {
    const filtered = Object.keys(processedDictionary);
    const displayedCategories = categoryReduce(filtered, processedDictionary);
    return displayedCategories;
  }, [processedDictionary]);

  const visibleCategories = useMemo(
    () =>
      Object.keys(processedDictionary).filter((id) =>
        categoryFilter(id, processedDictionary),
      ),
    [processedDictionary],
  );

  const documents = useMemo<Array<DictionarySearchDocument>>(
    () =>
      Object.values(categories).flatMap((nodes: any) =>
        nodes.flatMap((d: any) =>
          Object.keys(d?.properties ?? {}).map((key) => {
            const { description, type, term, anyOf } = d.properties[key];
            return {
              rootCategory: d.category,
              category: d.id,
              id: `${d.category}-${d.id}-${key}`,
              property: key,
              description:
                description ??
                term?.description ??
                anyOf?.[1]?.properties?.id?.term?.description ??
                '',
              type: type ?? anyOf?.[0]?.type ?? '', // TODO add additional types
            };
          }),
        ),
      ) as Array<DictionarySearchDocument>,
    [categories],
  );

  const value = useMemo(
    () => ({
      dictionary: processedDictionary,
      config,
      dictionaryVersion: dictionaryVersion ?? config?.version,
      setPropertyDetails,
      propertyDetails,
      categories,
      documents,
      visibleCategories,
    }),
    [
      processedDictionary,
      config,
      dictionaryVersion,
      propertyDetails,
      categories,
      documents,
      visibleCategories,
    ],
  );

  return (
    <DictionaryContext.Provider value={value}>
      {children}
    </DictionaryContext.Provider>
  );
};
export { useDictionaryContext, DictionaryProvider as default };
