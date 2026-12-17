import { GEN3_SEARCH_API } from "../../constants";
import { gen3Api } from "../gen3";
import type { DatasetResponse, ProjectsResponse } from "./types";

const searchApi = gen3Api.injectEndpoints({
  endpoints: (builder) => ({
    getDataset: builder.query<DatasetResponse, Record<string, string>>({
      query: (params) => ({
        url: `${GEN3_SEARCH_API}/datasets?${new URLSearchParams(params)}`
      })
    }),
    getDatasetProjects: builder.query<ProjectsResponse, void>({
      query: () => ({
        url: `${GEN3_SEARCH_API}/datasets/projects`
      })
    })
  })
})

export const { useGetDatasetQuery, useGetDatasetProjectsQuery } = searchApi;
