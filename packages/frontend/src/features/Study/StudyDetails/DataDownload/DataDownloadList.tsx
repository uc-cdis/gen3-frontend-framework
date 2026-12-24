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

interface DataDownloadListProps {
  readonly data: JSONObject;
  /** Show each file's size (its `file_size`, in bytes); default false. */
  readonly showFileSize?: boolean;
  /** Tighter rows with an icon-only download button; default false. */
  readonly compact?: boolean;
}

type DataDownloadListData = {
  processedDataForDataDownloadList: processedDatumForDataDownloadList[];
  dataForDataDownloadListHasBeenTruncated: boolean;
};

const DataDownloadList = ({
  data,
  showFileSize = false,
  compact = false,
}: DataDownloadListProps) => {
  const { discoveryConfig } = useDiscoveryContext();
  const { dataObjectField } = discoveryConfig.features.exportFromDiscovery
    ?.exportDataFields ?? { dataObjectField: '__manifest' }; //TODO: document this default
  const dataDownloadListData = processData(
    data[dataObjectField] as sourceFieldData,
  );
  const downloadAccess = useStudyDownloadAccess(data);
  return (
    <>
      <DownloadButtonsRow data={data} />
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
            size={showFileSize ? fileInfo.size : undefined}
            compact={compact}
            {...downloadAccess}
          />
        ),
      )}
    </>
  );
};
export default DataDownloadList;
