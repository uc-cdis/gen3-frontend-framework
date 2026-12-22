import React, { useState, useEffect } from 'react';
import { isEmpty } from 'lodash';
import { Table, Title } from '@mantine/core';
import { useGetNodesCountQuery, useGetDictionaryQuery } from '@gen3/core';
import { DataDictionary } from '../Dictionary';
import { removeUnusedFieldsFromDictionaryObject } from '../Dictionary/utils';

const Project = ({ projectId }: { projectId?: string }) => {
  const { data, isSuccess } = useGetDictionaryQuery();
  const [dictionary, setDictionary] = useState<DataDictionary>({});

  useEffect(() => {
    if (isSuccess) {
      const dictionary = removeUnusedFieldsFromDictionaryObject(data);
      setDictionary(dictionary);
    }
  }, [data, isSuccess]);

  const { data: nodeCounts } = useGetNodesCountQuery(
    { projectId: projectId as string, dictionary },
    { skip: projectId === undefined || isEmpty(dictionary) },
  );

  return (
    <div className="px-4 pb-2">
      <Title order={3} size={14} className="uppercase pt-8 pb-2">
        {projectId}
      </Title>
      <Table variant="vertical">
        {Object.entries(nodeCounts || {}).map(([node, count]) => (
          <Table.Tr key={node}>
            <Table.Th>{node}</Table.Th>
            <Table.Td>{count}</Table.Td>
          </Table.Tr>
        ))}
      </Table>
    </div>
  );
};

export default Project;
