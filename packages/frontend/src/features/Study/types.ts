import type { JSONObject, JSONValue } from '@gen3/core';
import type { accessibleFieldName, AccessLevel } from '../../utils';

export interface StudyDetailsField {
  name: string;
  field: string;
  label?: string; // Optional label for the field
  contentType?: string;
  includeLabel?: boolean;
  includeIfNotAvailable?: boolean;
  valueIfNotAvailable?: string | number;
  renderer?: string;
  params?: Record<string, unknown>;
  classNames?: Record<string, string>;
}

export interface StudyPageGroup {
  groupName?: string;
  groupWidth?: 'half' | 'full';
  fields: StudyDetailsField[];
}

export interface StudyPageConfig {
  showAllAvailableFields?: boolean;
  header?: {
    field: string;
    className?: string;
  };
  showSubmitButton?: boolean;
  downloadLinks?: DataDownloadLinks;
  downloadLinkFields?: DownloadLinkFields;
  classNames?: Record<string, string>;
  fieldsToShow: Array<StudyPageGroup>; // render multiple groups of fields
  routeToStudyURL?: boolean;
}

export interface StudyColumn {
  name: string;
  field: string;
  contentType?: StudyColumnContentTypes;
  cellRenderFunction?: string;
  params?: JSONObject;
  errorIfNotAvailable?: boolean;
  valueIfNotAvailable?: string | number;
  sortable?: boolean; // default is true if not set
}

// the literals are autocomplete hints; any other string is also accepted
export type StudyColumnContentTypes =
  | 'string'
  | 'number'
  | 'date'
  | 'array'
  | 'link'
  | 'boolean'
  | 'paragraphs'
  | (string & Record<never, never>);

export interface DataDownloadLinks {
  field: string;
  name?: string;
  className?: Record<string, string>;
}

export interface DownloadLinkFields {
  idField: string;
  titleField: string;
  descriptionField: string;
}

export interface StudyTableColumn {
  field: string;
  label?: string; // header; defaults to the field name as a label
  type?: 'string' | 'number' | 'link';
}

export interface StudyTabTagField extends StudyDetailsField {
  categories?: string[];
}

export interface StudyTabGroup {
  header: string;
  fields: Array<StudyDetailsField | StudyTabTagField>;
  collapsible?: boolean; // the header folds and unfolds the fields
  defaultCollapsed?: boolean; // a collapsible group starts folded
}

export interface StudyDetailTab {
  tabName: string;
  groups: StudyTabGroup[];
}

export interface StudyDetailView {
  showSubmitButton?: boolean;
  headerField?: string;
  subHeaderField?: string;
  tabs: StudyDetailTab[];
  routeToStudyURL?: boolean;
}

export interface TagData {
  name: string;
  category: string;
}

export interface TagInfo {
  name: string;
  category: string;
}

export const isTagInfo = (obj: unknown): obj is TagInfo => {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'name' in obj &&
    'category' in obj &&
    Boolean(obj.name) &&
    Boolean(obj.category)
  );
};

export const isTagInfoArray = (obj: unknown): obj is TagInfo[] => {
  return Array.isArray(obj) && obj.every(isTagInfo);
};

export interface TagCategory extends TagInfo {
  displayName?: string;
  color?: string;
  display?: boolean; // shown unless explicitly false
}

export interface TagsConfig {
  tagCategories: TagCategory[];
  showUnknownTags?: boolean;
}

export interface StudyResource extends Record<
  string,
  JSONValue | AccessLevel | TagInfo[] | undefined
> {
  [accessibleFieldName]?: AccessLevel;
  tags?: Array<TagInfo>;
}
