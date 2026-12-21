import { useMemo } from 'react';
import { Loader, Text } from '@mantine/core';
import { useGetNodeSearchQuery } from '@gen3/core';
import {
  MantineReactTable,
  useMantineReactTable,
} from 'mantine-react-table-open';

interface BrowseNodesTableProps {
  node: string;
  projectId: string;
  submitterId?: string;
}

const BrowseNodesTable = ({
  node,
  projectId,
  submitterId,
}: BrowseNodesTableProps) => {
  const { data, isLoading, isError } = useGetNodeSearchQuery({
    node,
    projectId,
    submitterId,
  });

  const cols = useMemo(() => {
    return [
      {
        field: 'submitter_id',
        accessorKey: 'submitter_id',
        header: 'Submitter ID',
      },
      {
        field: 'actions',
        header: 'Actions',
      },
    ];
  }, []);

  const table = useMantineReactTable({
    columns: cols,
    data: data ?? [],
    enablePagination: false,
    enableSorting: false,
    enableColumnActions: false,
    enableTopToolbar: false,
  });

  if (isLoading) {
    return (
      <div className="flex w-full py-24 relative justify-center">
        <Loader variant="dots" />{' '}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex w-full py-24 h-100 relative justify-center">
        <Text size={'xl'}>Error loading project data</Text>
      </div>
    );
  }

  return (
    <div className="flex w-full bg-base-max pt-4 rounded-lg">
      <div className="grow w-auto inline-block overflow-x-scroll">
        <MantineReactTable table={table} />
      </div>
    </div>
  );
};

export default BrowseNodesTable;
