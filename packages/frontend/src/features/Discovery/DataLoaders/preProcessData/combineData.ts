// Adapted from:

import { union } from 'lodash';
import type { JSONObject } from '@gen3/core';
import type { Tag } from './tags';
import { getFieldTags, getUniqueTags } from './tags';

const STUDY_DATA_FIELD = 'gen3_discovery';
const DEFAULT_VARIABLE_METADATA_FIELD = 'variable_level_metadata';
const DEFAULT_UID_FIELD = '_hdp_uid';

/**
 * Aggregate MDS response: studies grouped by commons name, where each entry
 * has the form { [studyId]: { gen3_discovery, ... } }
 */
export type MDSAggregateResponse = Record<string, JSONObject[]>;

/**
 * MDS metadata response: studies keyed by study id (or a list of studies),
 * where each entry has the form { gen3_discovery, ... }
 */
export type MDSMetadataResponse = Record<string, JSONObject> | JSONObject[];

export interface CombineDataOptions {
  /** names of study fields whose values are added to the study as tags */
  tagCategories?: string[];
  /** name of the field holding variable level metadata (VLMD) */
  variableMetadataField?: string;
}

/**
 * Derives the options for combineData from the discovery index config.
 */
export const getCombineDataOptions = (config?: {
  tags?: { tagCategories?: Array<{ name: string }> };
  variableMetadataFieldName?: string;
}): CombineDataOptions => ({
  tagCategories: config?.tags?.tagCategories?.map((category) => category.name),
  variableMetadataField: config?.variableMetadataFieldName,
});

const processMDSMetadataData = (
  jsonResponse: MDSMetadataResponse,
  variableMetadataField: string,
): JSONObject[] =>
  Object.values(jsonResponse).map((entry) => {
    const study: JSONObject = { ...(entry[STUDY_DATA_FIELD] as JSONObject) };
    // copy VLMD info if exists
    if (entry[variableMetadataField]) {
      study[variableMetadataField] = entry[variableMetadataField];
    }
    return study;
  });

// Processes a single entry of the form { [studyId]: { gen3_discovery, ... } }
// without mutating the input.
const processStudy = (
  entry: JSONObject,
  commonsName: string,
  index: number,
  tagCategories: string[],
  variableMetadataField: string,
): JSONObject | undefined => {
  const studyId = Object.keys(entry)[0];
  const studyEntry = studyId !== undefined ? entry[studyId] : undefined;
  const discoveryData = (studyEntry as JSONObject | undefined)?.[
    STUDY_DATA_FIELD
  ];
  if (studyId === undefined || !discoveryData) {
    console.warn(
      `Skipping study without ${STUDY_DATA_FIELD} data in commons ${commonsName} at index ${index}`,
    );
    return undefined;
  }

  const study: JSONObject = {
    ...(discoveryData as JSONObject),
    study_id: studyId,
    commons: commonsName,
    frontend_uid: `${commonsName}_${index}`,
  };

  const existingTags = Array.isArray(study.tags)
    ? (study.tags as unknown as Tag[])
    : [];
  study.tags = getUniqueTags([
    ...existingTags,
    { category: 'Commons', name: commonsName },
    ...getFieldTags(study, tagCategories),
  ]) as unknown as JSONObject[];

  // copy VLMD info if exists
  const vlmd = (studyEntry as JSONObject)[variableMetadataField];
  if (vlmd) {
    study[variableMetadataField] = vlmd;
  }
  return study;
};

const processMDSAggregateData = (
  metadataResponse: MDSAggregateResponse,
  tagCategories: string[],
  variableMetadataField: string,
): JSONObject[] =>
  Object.entries(metadataResponse).flatMap(([commonsName, studies]) =>
    studies.flatMap((entry, index) => {
      const study = processStudy(
        entry,
        commonsName,
        index,
        tagCategories,
        variableMetadataField,
      );
      return study ? [study] : [];
    }),
  );

// keeps the first study for each uid; studies without a uid are kept as is
const dedupeByUid = (studies: JSONObject[], uidField: string): JSONObject[] => {
  const seenUids = new Set<unknown>();
  return studies.filter((study) => {
    const uid = study[uidField];
    if (uid === undefined || uid === null) return true;
    if (seenUids.has(uid)) return false;
    seenUids.add(uid);
    return true;
  });
};

const combineData = (
  mdsAggregateData: MDSAggregateResponse,
  mdsMetadataData: MDSMetadataResponse,
  uidField: string = DEFAULT_UID_FIELD,
  options: CombineDataOptions = {},
): JSONObject[] => {
  const tagCategories = options.tagCategories ?? [];
  const variableMetadataField =
    options.variableMetadataField ?? DEFAULT_VARIABLE_METADATA_FIELD;
  const processedAggregateData = processMDSAggregateData(
    mdsAggregateData,
    tagCategories,
    variableMetadataField,
  );
  const processedMetadataData = processMDSMetadataData(
    mdsMetadataData,
    variableMetadataField,
  );
  // metadata studies come first, so they win over aggregate entries with the same uid
  return dedupeByUid(
    union(processedMetadataData, processedAggregateData),
    uidField,
  );
};

export default combineData;
