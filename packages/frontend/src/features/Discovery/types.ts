import type {
  DataLibraryStoreMode,
  JSONObject,
  MetadataFailure,
} from '@gen3/core';
import {
  type AggregationsData,
  type ExportDatasetFields,
  type MetadataPaginationParams,
} from '@gen3/core';

import type {
  SummaryStatistics,
  SummaryStatisticsConfig,
} from './Statistics/types';
import type { AdvancedSearchTerms, SearchCombination } from './Search/types';
import type { CollapsableChartsPanelConfiguration } from '../../components/charts/types';
import type {
  StudyColumn,
  StudyDetailsField,
  StudyDetailView,
  StudyPageConfig,
  TagsConfig,
} from '../Study/types';
import type { DataAuthorization } from '../../utils';
import type { Gen3AppConfigData } from '../../lib/content/types';
import type { SearchMode } from './constants';
import type { ActionButtonConfig } from '../../components/Buttons/types';
import type { AuthzEntry } from '../../lib/authz/type';

interface KeywordSearch {
  keywords?: string[];
  operator: SearchCombination;
}

export interface SearchTerms {
  keyword: KeywordSearch;
  advancedSearchTerms: AdvancedSearchTerms;
  selectedTags?: SelectedTags;
}

export interface SelectedTags {
  [key: string]: boolean;
}

export interface CategoryObject {
  categoryDisplayName: string;
  category: string;
  tags: string[];
  color: string;
}

export interface DiscoveryDataLoaderProps extends Record<string, unknown> {
  pagination: MetadataPaginationParams;
  searchTerms: SearchTerms;
  discoveryConfig: DiscoveryIndexConfig;
  selectedFieldsForSearchIndexing?: string[];
  searchMode?: SearchMode;
  guidType?: string;
  maxStudies?: number;
  studyField?: string;
  selectedAccessLevels?: number[];
}

export interface DataRequestStatus {
  isFetching: boolean;
  isLoading: boolean;
  isUninitialized: boolean;
  isSuccess: boolean;
  isError: boolean;
}

export interface DiscoverDataHookResponse {
  data: Array<JSONObject>;
  hits: number;
  /** number of studies dropped because they have no uid field */
  missingIdCount?: number;
  advancedSearchFilterValues: ReadonlyArray<KeyValueSearchFilter>;
  dataRequestStatus: DataRequestStatus;
  summaryStatistics: SummaryStatistics; // counts and sums
  charts: AggregationsData; // bucket counts for charts
  suggestions: Array<string>;
  clearSearch?: () => void;
  tagCategoryData?: CategoryObject[] | undefined;
}

export interface DiscoveryItemDataHookResponse {
  data?: JSONObject; // undefined until loaded
  isFetching: boolean;
  isLoading: boolean;
  isUninitialized: boolean;
  isSuccess: boolean;
  isError: boolean;
  error?: unknown; // RTK Query error shapes are not Error instances
}

export interface DiscoveryItemDataLoaderProps {
  guid?: string; // undefined => the query is skipped
  discoveryConfig?: DiscoveryIndexConfig;
}

export type DiscoveryItemDataHook = (
  props: DiscoveryItemDataLoaderProps,
) => DiscoveryItemDataHookResponse;

export interface DiscoveryItemRecord {
  id: string;
  data: JSONObject;
}

export interface DiscoveryItemsDataHookResponse {
  /** the loaded items with their ids; ids that failed to load are not included */
  data: DiscoveryItemRecord[];
  /** ids that could not be loaded, with the reason each one failed */
  failures: MetadataFailure[];
  isFetching: boolean;
  isLoading: boolean;
  isUninitialized: boolean;
  isSuccess: boolean;
  isError: boolean;
  error?: unknown;
}

export interface DiscoveryItemsDataLoaderProps {
  guids: string[]; // empty => the query is skipped
  discoveryConfig?: DiscoveryIndexConfig;
}

/** Loads a set of items in one go; the plural version of DiscoveryItemDataHook */
export type DiscoveryItemsDataHook = (
  props: DiscoveryItemsDataLoaderProps,
) => DiscoveryItemsDataHookResponse;

export type DiscoveryTableDataHook = (
  dataHookArgs: DiscoveryDataLoaderProps,
  ...args: unknown[]
) => DiscoverDataHookResponse;

export interface KeyValueSearchFilter {
  key: string;
  keyDisplayName?: string;
  valueDisplayNames?: Record<string, string>;
}

export interface AdvancedSearchFilters {
  enabled: boolean;
  field: string;
  displayName: string;
  filters: ReadonlyArray<KeyValueSearchFilter>;
}

export interface SearchKV {
  key: string;
  value: string;
}

export const isSearchKV = (obj: unknown): obj is SearchKV => {
  if (typeof obj !== 'object' || obj === null) return false;
  const { key, value } = obj as Partial<SearchKV>;
  return Boolean(key && value);
};

export const isSearchKVArray = (obj: unknown): obj is SearchKV[] => {
  return Boolean(obj && Array.isArray(obj) && obj.every(isSearchKV));
};

export type DiscoveryContentTypes =
  | 'string'
  | 'number'
  | 'date'
  | 'array'
  | 'link'
  | 'boolean'
  | 'paragraphs'
  | (string & Record<never, never>);

export interface MinimalFieldMapping {
  authzField: string;
  tagsListField: string;
  dataAvailabilityField?: string;
  uid: string;
}

export type RowSelectCompareFunctions =
  'arrayNotEmpty' | 'alwaysTrue' | 'valueGreaterThanZero';

export interface SelectableRowConfiguration {
  field: string;
  compareFunction: RowSelectCompareFunctions;
  value?: string | number;
}

interface DiscoveryTableConfig {
  selectableRows?: boolean; // set to true to enable all selectable rows
  selectableRowConfiguration?: SelectableRowConfiguration; // set to a specific condition to enable specific rows
  expandableRows?: boolean;
  expandingRowRenderFunction?: string;
  size?: string;
}

export interface DiscoveryPageTitle {
  enabled?: boolean;
  text?: string;
}

export type ActionButtonType =
  | 'manifest'
  | 'zip'
  | 'download'
  | 'link'
  | 'externalLink'
  | 'exportToWorkspace'
  | 'addToDataLibrary';

interface OutputActionParams {
  output?: Record<string, unknown>; // parameters for the output action
}

/**
 * Type of buttons for Discovery Export.
 * Will use Sower where applicable.
 */
export type ExportSelectionActionButton = ActionButtonConfig &
  (
    | { type: 'zip'; params?: OutputActionParams }
    | { type: 'manifest'; params?: OutputActionParams }
    | { type: 'download'; params?: { filename?: string } }
    | { type: 'link' | 'externalLink'; params: { url: string } }
    | { type: 'exportToWorkspace' | 'addToDataLibrary'; params?: undefined }
  );

export type ZipExportActionButton = Extract<
  ExportSelectionActionButton,
  { type: 'zip' }
>;

export interface SearchBar {
  enabled: boolean;
  inputSubtitle: string;
  placeholder?: string;
  searchableTextFields: Array<string>;
  searchableAndSelectableTextFields: { [key: string]: string };
}

interface TagSearchDropdown {
  enabled?: boolean;
  collapsibleButtonText?: string;
  categoryTypes?: string[];
  defaultOpen?: boolean; // tag panel open when the page opens
  defaultSelectedTags?: string[]; // tag names selected when the page opens
}

export interface SearchConfig {
  searchBar?: SearchBar;
  tagSearchDropdown?: TagSearchDropdown;
}

export interface ExportFromDiscoveryActions {
  buttons: ExportSelectionActionButton[];
  enabled?: boolean;
  verifyExternalLogins?: boolean;
  dataLibraryStoreMode?: DataLibraryStoreMode;
  exportDataFields: ExportDatasetFields;
}

export interface AccessFilters {
  [accessLevel: number]: boolean;
}

interface DataLoader {
  dataFetchFunction?: string;
  dataFetchArgs?: JSONObject;
  sortingAndPagination?: 'client' | 'server';
}

export interface ExportToWorkspaceConfig {
  enabled?: boolean;
  enableDownloadVariableMetadata?: boolean;
  enableDownloadStudyMetadata?: boolean;
  studyMetadataFieldName?: string;
  manifestFieldName?: string;
  enableDownloadManifest: boolean;
  downloadManifestButtonText?: string;
  [key: string]: unknown;
}

// TODO: Type the rest of the config
export interface DiscoveryIndexConfig {
  authz: AuthzEntry[]; // list of authz resources for the Discovery page [] is default
  guidType?: string;
  studyField?: string;
  maxStudies?: number;
  label?: string;
  features: {
    advSearchFilters?: AdvancedSearchFilters;
    aiSearch?: boolean;
    pageTitle: DiscoveryPageTitle;
    exportFromDiscovery?: ExportFromDiscoveryActions;
    search?: SearchConfig;
    authorization: DataAuthorization;
    dataLoader?: DataLoader; // which metadata loader to use
    itemLoader?: string; // name of registered item loader if needed, if not defined it assumes all study data is loaded with the dataloader
    chartsSection?: CollapsableChartsPanelConfiguration;
  };
  aggregations: SummaryStatisticsConfig[];
  tags: TagsConfig;
  tableConfig: DiscoveryTableConfig;
  studyColumns: StudyColumn[];
  studyPreviewField?: StudyDetailsField;
  simpleDetailsView?: StudyPageConfig;
  detailView?: StudyDetailView;
  minimalFieldMapping: MinimalFieldMapping;
  variableMetadataFieldName?: string;
  exportToWorkspace?: ExportToWorkspaceConfig;
}

export interface DiscoveryConfig extends Gen3AppConfigData {
  tabType?: 'pills' | 'outline';
  classNames?: Record<string, string>; // top level tab type for multi index configurations
  metadataConfig: Array<DiscoveryIndexConfig>;
}
