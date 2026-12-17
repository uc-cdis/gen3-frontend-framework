import { JSONObject, JSONValue } from '../../types';

export interface Project {
  availability_type: string;
  code: string;
  project_id: string;
}

export interface SubmissionGraphqlParams {
  query: string;
  variables: Record<string, JSONValue>;
  mapping?: {
    [key: string]: string;
  };
}

export interface SubmissionGraphqlResponse {
  data: JSONObject;
}

export interface ProjectDetailsParams {
  ids: Array<string>;
}

export interface ProjectDetailsResponse {
  data: JSONObject[];
}

export interface ProjectsListRequestParams {
  size: number;
  offset: number;
  projectQuery: JSONObject;
  projectDetailsQuery: JSONObject;
  mapping?: {
    [key: string]: string;
  };
}

export interface ProjectResponse {
  projects: Array<Project>;
}

export interface SubmissionDocument {
  doc_size: number;
  doc?: string;
  id: string;
}

export interface SubmissionInfo {
  id: string;
  submitter: string;
  project_id: string;
  created_datetime: string;
  documents: Array<SubmissionDocument>;
  state: string;
}

export interface NodeCountsResponse {
  [node: string]: number;
}

export interface DDLink {
  backref: string;
  label: string;
  multiplicity: string;
  name: string;
  required: boolean;
  target_type: string;
}

interface DDLinkWithSubgroup {
  exclusive: boolean;
  required: boolean;
  subgroup: Array<DDLink | DDLinkWithSubgroup>;
}

export const isLinkWithSubgroup = (link : unknown) : link is DDLinkWithSubgroup => {
  return (link as DDLinkWithSubgroup)?.subgroup !== undefined;
}

interface AnyOf {
  additionalProperties?: boolean;
  minItems?: number;
  maxItems?: number;
  items?: Record<string, any>;
  properties?: Record<string, any>;
  type: string;
}

interface DictionaryProperty {
  description?: string;
  type?: string | string[];
  oneOf?: Record<string, any>[];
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
  nodeTerms?: null | any;
  program?: string;
  project?: string;
  properties: Record<string, DictionaryProperty>;
  required?: string[];
  submittable?: boolean;
  systemProperties?: string[];
  title?: string;
  type?: string;
  uniqueKeys?: Array<string[]>;
  validators?: null | any;
}

export type DataDictionary = Record<string, DictionaryEntry>;
