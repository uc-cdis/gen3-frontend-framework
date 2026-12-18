import React, { useState, useRef } from 'react';
import { Loader, Switch } from '@mantine/core';
import { DataDictionary } from '../../Dictionary';
import SubmissionForm from './SubmissionForm';
import UploadFileResult from './UploadFileResult';

interface DictionaryPanelProps {
  readonly dictionary: DataDictionary;
  readonly file: File | undefined;
  readonly setFile: (file: File | undefined) => void;
  readonly uploadedDataLength: number;
  readonly parseError: boolean;
}

const DictionaryPanel = ({
  dictionary,
  file,
  setFile,
  uploadedDataLength,
  parseError,
}: DictionaryPanelProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showFormSubmission, setShowFormSubmission] = useState(false);

  const toggleFormSubmission = () => setShowFormSubmission(!showFormSubmission);

  const handleFileChange = async () => {
    if (fileInputRef?.current?.files?.length === 1) {
      const file = fileInputRef?.current?.files[0];
      setFile(file);
    }
  };

  const clearFile = () => {
    setFile(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 w-full h-screen">
      <button
        className="border-1 border-solid rounded-md border-primary text-primary p-2"
        onClick={() => fileInputRef?.current?.click()}
      >
        {'Upload Structured TSV File'}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileChange}
        accept=".tsv"
      />
      {file === undefined ? null : (
        <UploadFileResult
          file={file}
          clearFile={clearFile}
          parseError={parseError}
          uploadedDataLength={uploadedDataLength}
        />
      )}
      <Switch
        color="secondary"
        label="Use Form Submission"
        checked={showFormSubmission}
        onChange={toggleFormSubmission}
      />
      <hr className="mt-2" />
      {showFormSubmission ? <SubmissionForm dictionary={dictionary} /> : null}
    </div>
  );
};

export default DictionaryPanel;
