import React, { useEffect, useMemo, useState } from 'react';
import { Loader } from "@mantine/core";
import { useGetDictionaryQuery } from '@gen3/core';
import {
  MantineReactTable,
  useMantineReactTable,
} from 'mantine-react-table-open';
import DictionaryPanel from './DictionaryPanel/DictionaryPanel';
import { DictionaryConfig } from '../Dictionary';
import type { DataDictionary } from "../Dictionary/types"
import { removeUnusedFieldsFromDictionaryObject } from '../Dictionary/utils';
import SectionCollapse from './SectionCollapse';
import BrowseNodes from './BrowseNodes';
import { parseTSVFile, ROW_LIMIT } from './utils';
import DictionaryProvider from '../Dictionary/DictionaryProvider';
import MessagePanel from '../../components/MessagePanel';


const AddDataToProject = ({ config }: { config?: DictionaryConfig }) => {
  const [file, setFile] = useState<File | undefined>(undefined);
  const [uploadedData, setUploadedData] = useState<
    { headers: string[]; rows: Record<string, string>[] } | undefined
  >(undefined);
  const [parseError, setParseError] = useState<boolean>(false);
  const [showBrowseNodes, setShowBrowseNodes] = useState(false);

  useEffect(() => {
    const parseFile = async () => {
      if (file) {
        try {
          const parsedData = await parseTSVFile(file);
          setUploadedData(parsedData);
          setParseError(false);
        } catch {
          setUploadedData(undefined);
          setParseError(true);
        }
      } else {
        setUploadedData(undefined);
      }
    };

    void parseFile();
  }, [file]);

  const columns = useMemo(
    () => [
      { accessorKey: 'status', header: 'Status' },
      ...(uploadedData?.headers || []).map((header) => ({
        accessorKey: header,
        header,
      })),
    ],
    [uploadedData],
  );

  const data = useMemo(
    () => uploadedData?.rows.map((row) => ({ status: '--', ...row })) || [],
    [uploadedData],
  );

  const table = useMantineReactTable({
    columns,
    data,
    enablePagination: true,
    enableTopToolbar: false,
  });

  const { data: dictionaryData, isLoading, isSuccess } = useGetDictionaryQuery();
  const [dictionary, setDictionary] = useState<DataDictionary>({});

  useEffect(() => {
    if (isSuccess) {
      const dictionary = removeUnusedFieldsFromDictionaryObject(dictionaryData);
      setDictionary(dictionary);
    }
  }, [data, isSuccess]);

  if (isLoading) {
    return <Loader />;
  }

  return config ? (
    <DictionaryProvider dictionary={dictionary} config={config}>
      {showBrowseNodes ? (
        <BrowseNodes dictionary={dictionary} />
      ) : (
        <div className="w-full flex">
          <div className="bg-white w-1/3">
            <DictionaryPanel
              dictionary={dictionary}
              file={file}
              setFile={setFile}
              uploadedDataLength={(uploadedData?.rows || []).length}
              parseError={parseError}
            />
          </div>
          <div className="w-2/3 p-4">
            {data.length > 0 && data.length <= ROW_LIMIT && file ? (
              <SectionCollapse text={file?.name}>
                <MantineReactTable table={table} />
              </SectionCollapse>
            ) : null}
            <div className="p-2">
              <button onClick={() => setShowBrowseNodes(true)}>
                {'Browse Nodes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DictionaryProvider>
  ) : (
    <MessagePanel message="Dictionary config is not defined. Page disabled" />
  );
};

export default AddDataToProject;
