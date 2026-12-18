import type { HeaderMetadata } from '../Navigation/types';

export interface DictionaryConfig extends Record<
  string,
  string | number | boolean | undefined | HeaderMetadata
> {
  showGraph: boolean;
  showDownloads: boolean;
  historyStorageId?: string;
  maxHistoryItems?: number;
  version?: string;
  description?: string;
  headerMetadata?: HeaderMetadata;
}

export interface DDLink {
  backref: string;
  label: string;
  multiplicity: string;
  name: string;
  required: boolean;
  target_type: string;
}

export interface DDLinkWithSubgroup {
  exclusive: boolean;
  required: boolean;
  subgroup: Array<DDLink | DDLinkWithSubgroup>;
}

/** Part of a property's JSON schema */
interface SchemaFragment {
  type?: string | string[];
  description?: string;
  term?: {
    description?: string;
  };
  items?: SchemaFragment;
  properties?: Record<string, SchemaFragment | undefined>;
  [key: string]: unknown;
}

interface AnyOf {
  additionalProperties?: boolean;
  minItems?: number;
  maxItems?: number;
  items?: SchemaFragment;
  properties?: Record<string, SchemaFragment | undefined>;
  type: string;
}

export interface DictionaryProperty {
  description?: string;
  type?: string | string[];
  oneOf?: SchemaFragment[];
  anyOf?: AnyOf[];
  allOf?: Record<string, string | string[]>[];
  enum?: string[];
  term?: {
    description?: string;
  };
}

export interface DictionaryEntry {
  $schema?: string;
  additionalProperties?: boolean;
  category?: string;
  description?: string;
  id: string;
  links?: DDLink[] | DDLinkWithSubgroup[];
  namespace?: string;
  nodeTerms?: unknown;
  program?: string;
  project?: string;
  properties?: Record<string, DictionaryProperty>;
  required?: string[];
  submittable?: boolean;
  systemProperties?: string[];
  title?: string;
  type?: string;
  uniqueKeys?: Array<string[]>;
  validators?: unknown;
}

export type DataDictionary = Record<string, DictionaryEntry>;

export interface DictionaryNode extends Record<string, unknown> {
  id: string;
  category: string;
}

export interface DictionaryCategory<T> {
  [key: string]: T;
}

export type ViewType = 'table' | 'graph';

export interface DictionaryProps {
  config: DictionaryConfig;
}

export interface DictionarySearchDocument {
  id: string;
  description: string;
  property: string;
  type: string | string[];
  category: string;
  rootCategory: string;
}

export interface MatchingSearchResult {
  node: string;
  category: string;
  property: string;
}
