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
  name: string;
  target_type: string;
}

interface DDLinkWithSubgroup {
  subgroup: Array<DDLink | DDLinkWithSubgroup>;
}

export const isLinkWithSubgroup = (link : unknown) : link is DDLinkWithSubgroup => {
  return (link as DDLinkWithSubgroup)?.subgroup !== undefined;
}

export interface DictionaryEntry {
  category?: string;
  id: string;
  links?: DDLink[] | DDLinkWithSubgroup[];
}

export type DataDictionary = Record<string, DictionaryEntry>;
