import { useState } from 'react';
import { useRouter } from 'next/router';
import { Select, TextInput } from '@mantine/core';
import { isString } from 'lodash';
import type { DataDictionary } from '../Dictionary';
import BrowseNodesTable from './Tables/BrowseNodesTable';
import BackLink from './BackLink';

const BrowseNodes = ({ dictionary }: { dictionary: DataDictionary }) => {
  const router = useRouter();
  const projectId = isString(router.query.projectId)
    ? router.query.projectId
    : undefined;
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [inputSubmitterId, setInputSubmitterId] = useState<string | undefined>(
    undefined,
  );
  const [submitterId, setSubmitterId] = useState<string | undefined>(undefined);

  return (
    <div className="w-full flex">
      <div className="bg-white w-1/3">
        <div className="flex flex-col gap-4 p-4 w-full h-screen">
          <Select
            label="Select Node"
            data={Object.keys(dictionary)}
            value={selectedNode}
            onChange={(val) => setSelectedNode(val)}
          />
          <TextInput
            label="submitter_id"
            value={inputSubmitterId}
            onChange={(event) => setInputSubmitterId(event.currentTarget.value)}
          />
          <button
            className="border-1 border-solid rounded-md border-primary text-primary p-2"
            onClick={() => setSubmitterId(inputSubmitterId)}
          >
            {'Search'}
          </button>
        </div>
      </div>
      <div className="w-full">
        <div className="p-4 w-full border-b-1">
          <BackLink currentPage="Browse Nodes" />
          {projectId && selectedNode ? (
            <BrowseNodesTable
              node={selectedNode}
              projectId={projectId}
              submitterId={submitterId}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default BrowseNodes;
