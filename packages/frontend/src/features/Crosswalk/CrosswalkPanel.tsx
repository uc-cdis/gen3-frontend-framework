import React, { useEffect, useState } from 'react';
import { Button, Group, Stack, Textarea, Tooltip } from '@mantine/core';
import { useClipboard } from '@mantine/hooks';
import { CrosswalkInfo, useLazyGetCrosswalkDataQuery } from '@gen3/core';
import { type CrosswalkConfig, CrosswalkMapping } from './types';
import CrosswalkTable from './CrosswalkTable';

const MIN_ROWS = 22;

/**
 *
 */
const buildCSVData = (
  data: Array<CrosswalkInfo>,
  mapping: CrosswalkMapping,
  includeSourceId?: boolean,
) => {
  const results = [
    // add the header
    includeSourceId
      ? `${mapping.source.label},${mapping.external
          .map((x) => x.label)
          .join(',')}`
      : mapping.external.map((x) => x.label).join(','),
    // add data
    ...data.map((x) => {
      const rest = mapping.external.map((columnDef) => x.to[columnDef.id]);
      return includeSourceId ? `${x.from},${rest.join(',')}` : rest.join(',');
    }),
  ].join('\n');
  return results;
};

const downloadData = (data: string) => {
  const csvData = encodeURI(`data:text/csv;charset=utf-8,${data}`);
  const link = document.createElement('a');
  link.href = csvData;
  link.download = 'crosswalk_data.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const CrosswalkPanel = ({
  mapping,
  showSubmittedIdInTable,
  idEntryPlaceholderText,
}: CrosswalkConfig) => {
  const [query, setQuery] = useState<string>('');
  const [sourceIds, setSourceIds] = useState<string>('');
  const clipboard = useClipboard({ timeout: 500 });

  const [tableMessage, setTableMessage] = useState<string>('');

  const [getMapping, { data, isFetching, isError, isSuccess }] =
    useLazyGetCrosswalkDataQuery();

  const clear = () => {
    setSourceIds('');
    setQuery('');
    void getMapping({
      ids: [],
      toPaths: mapping.external.map((x) => ({
        id: x.id,
        dataPath: x.dataPath,
      })),
    });
  };

  useEffect(() => {
    if (query.length == 0) {
      setTableMessage('No crosswalk ids submitted');
      return;
    }
    if (isError) {
      setTableMessage('Error returned from crosswalk service');
    }

    if (isSuccess && data && data.length == 0) {
      setTableMessage('No results found');
    }
  }, [query, isError, isSuccess, data?.length]);

  const onSubmit = () => {
    void getMapping({
      ids: sourceIds.split(/,|\r?\n|\r|\n/g),
      toPaths: mapping.external.map((x) => ({
        id: x.id,
        dataPath: x.dataPath,
      })),
    });
    setQuery(sourceIds);
  };

  const updateIdQuery = (values: string) => {
    setSourceIds(values);
  };

  return (
    <div className="flex flex-col md:flex-row w-full items-stretch justify-start bg-base-lightest">
      <Stack
        align="stretch"
        justify="flex-start"
        className="p-2 w-full md:w-1/4 md:h-full"
      >
        <Group wrap="nowrap">
          <Tooltip label="Submit IDs to crosswalk service">
            <Button
              size="md"
              color="secondary.4"
              disabled={sourceIds.length == 0}
              onClick={() => onSubmit()}
            >
              Submit
            </Button>
          </Tooltip>
          <Tooltip label="Clear all Ids">
            <Button
              size="md"
              color="secondary.4"
              disabled={sourceIds.length == 0}
              onClick={() => clear()}
            >
              Clear
            </Button>
          </Tooltip>
        </Group>
        <Textarea
          placeholder={idEntryPlaceholderText}
          radius="md"
          size="md"
          required
          value={sourceIds}
          minRows={MIN_ROWS}
          onChange={(event) => updateIdQuery(event.currentTarget.value)}
          classNames={{
            root: 'h-full',
            wrapper: 'h-full',
          }}
          styles={{
            input: { height: '100%' },
          }}
        />
      </Stack>
      <Stack
        align="stretch"
        justify="flex-start"
        className="w-full p-2 border-0"
      >
        <Group justify="flex-end">
          <Tooltip label="Copy mapping to clipboard">
            <Button
              variant="outline"
              size="md"
              color={clipboard.copied ? 'accent.4' : 'accentWarm.4'}
              onClick={() => {
                if (data)
                  clipboard.copy(
                    buildCSVData(data, mapping, showSubmittedIdInTable),
                  );
              }}
              disabled={!data || data.length == 0}
            >
              Copy
            </Button>
          </Tooltip>
          <Tooltip label="Download mapping">
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                if (data)
                  downloadData(
                    buildCSVData(data, mapping, showSubmittedIdInTable),
                  );
              }}
              disabled={!data || data.length == 0}
            >
              Download
            </Button>
          </Tooltip>
        </Group>
        <CrosswalkTable
          mapping={mapping}
          data={data ?? []}
          isFetching={isFetching}
          isSuccess={isSuccess}
          isError={isError}
          tableMessage={tableMessage}
          showSubmittedIdInTable={showSubmittedIdInTable ?? false}
        />
      </Stack>
    </div>
  );
};

export default CrosswalkPanel;
