import React, { useState } from 'react';
import { Checkbox, Radio, SimpleGrid } from '@mantine/core';
import { SearchMode } from '../constants';

interface SearchInputSelectableFieldsProps {
  searchMode: SearchMode;
  setSearchMode: React.Dispatch<React.SetStateAction<SearchMode>>;
  searchableTextFields: string[] | undefined;
  searchableAndSelectableTextFields:
    | {
        [key: string]: string;
      }
    | undefined;
  setSelectedFieldsForSearchIndexing: React.Dispatch<
    React.SetStateAction<string[]>
  >;
}

const SearchInputSelectableFields = ({
  searchMode,
  setSearchMode,
  searchableTextFields,
  searchableAndSelectableTextFields,
  setSelectedFieldsForSearchIndexing,
}: SearchInputSelectableFieldsProps) => {
  const [checkboxGroupValues, setCheckboxGroupValues] = useState(
    [] as string[],
  );
  if (!searchableAndSelectableTextFields || !searchableTextFields) return;
  const onRadioChange = (value: string) => {
    setSearchMode(value as SearchMode);
    if (value === SearchMode.FULL_TEXT) {
      setSelectedFieldsForSearchIndexing([
        ...searchableTextFields,
        ...Object.values(searchableAndSelectableTextFields),
      ]);
    } else {
      setCheckboxGroupValues(checkboxGroupValues);
      setSelectedFieldsForSearchIndexing(checkboxGroupValues);
    }
  };

  const onCheckboxGroupChange = (currentCheckedValues: string[]) => {
    setCheckboxGroupValues(currentCheckedValues);
    setSelectedFieldsForSearchIndexing(currentCheckedValues);
  };

  const checkboxGroupOptions = Object.entries(
    searchableAndSelectableTextFields,
  ).map(([key, value]) => ({ label: key, value }));

  return (
    <>
      <Radio.Group onChange={onRadioChange} value={searchMode}>
        <div className="flex space-x-4 pt-4 mb-1">
          <Radio value={SearchMode.FULL_TEXT} label="Full Text Search" />
          <Radio
            value={SearchMode.RESTRICTED}
            label="Restrict Search to Selected Fields"
          />
        </div>
      </Radio.Group>
      <Checkbox.Group
        value={checkboxGroupValues}
        onChange={onCheckboxGroupChange}
      >
        <div className="flex flex-wrap">
          <SimpleGrid
            cols={{ base: 1, sm: 2, lg: 3, xl: 4 }}
            spacing={{ base: 10, sm: 'sm' }}
            verticalSpacing="xs"
            autoFlow="auto-fit"
          >
            {checkboxGroupOptions.map((checkbox, index) => (
              <Checkbox
                key={index}
                label={checkbox.label}
                value={checkbox.value as string}
                disabled={searchMode === SearchMode.FULL_TEXT}
              />
            ))}
          </SimpleGrid>
        </div>
      </Checkbox.Group>
    </>
  );
};

export default SearchInputSelectableFields;
