import React from 'react';
import type { JSONObject } from '@gen3/core';
import DownloadButtonsRow from './DownloadButtonsRow/DownloadButtonsRow';
import StandaloneDataDownloadButton from './StandaloneDataDownloadButton';
import type { processedDatumForDataDownloadList } from './Utils/ProcessData';
import {
  MAX_NUMBER_OF_ITEMS_IN_LIST,
  processData,
  type sourceFieldData,
} from './Utils/ProcessData';
import { useStudyDownloadAccess } from './Utils/useStudyDownloadAccess';
import { Alert } from '@mantine/core';
import { useDiscoveryContext } from '../../../Discovery/DiscoveryProvider';
import { toString } from 'lodash';
import { JSONPath } from 'jsonpath-plus';

interface DataDownloadListProps {
  readonly data: JSONObject;
  /**
   * JSONPath of the field holding the files; defaults to
   * features.exportFromDiscovery.exportDataFields.dataObjectField (or `__manifest`).
   */
  readonly dataObjectField?: string;
  /** Show the Download All Files button above the list; default true. */
  readonly enableDownloadAllFiles?: boolean;
}

type DataDownloadListData = {
  processedDataForDataDownloadList: processedDatumForDataDownloadList[];
  dataForDataDownloadListHasBeenTruncated: boolean;
};

const DataDownloadList = ({
  data,
  dataObjectField,
  enableDownloadAllFiles,
}: DataDownloadListProps) => {
  const { discoveryConfig } = useDiscoveryContext();
  const { dataObjectField: defaultDataObjectField } = discoveryConfig.features
    .exportFromDiscovery?.exportDataFields ?? { dataObjectField: '__manifest' }; //TODO: document this default
  const [files] = JSONPath({
    json: data,
    path: dataObjectField || defaultDataObjectField,
  });
  const dataDownloadListData = processData(files as sourceFieldData);
  const downloadAccess = useStudyDownloadAccess(data);
  return (
    <>
      <DownloadButtonsRow
        data={data}
        dataObjectField={dataObjectField}
        enableDownloadAllFiles={enableDownloadAllFiles}
      />
      {dataDownloadListData.dataForDataDownloadListHasBeenTruncated && (
        <Alert
          className="mt-4 mb-4"
          title={`More than ${MAX_NUMBER_OF_ITEMS_IN_LIST} files found. Visit repository to view all files.`}
        />
      )}
      {dataDownloadListData.processedDataForDataDownloadList.map(
        (fileInfo, i: number) => (
          <StandaloneDataDownloadButton
            key={`${fileInfo.guid}_${i}`}
            guid={toString(fileInfo.guid)}
            title={toString(fileInfo.title)}
            {...downloadAccess}
          />
        ),
      )}
    </>
  );
};
export default DataDownloadList;
