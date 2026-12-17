export type DatasetResponse = Record<string, { [param: string]: number }>

export interface ProjectsResponse {
  projects: Array<Projects>
}

interface Projects {
  code: string;
  dbgap_accession_number: string;
  name: string;
}
