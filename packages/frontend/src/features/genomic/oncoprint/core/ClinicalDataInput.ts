import type { ClinicalDatum } from '../types';
import { keyBy, mapValues, values } from 'lodash';

export const ONCOPRINTER_VAL_NA = 'N/A';
const ATTRIBUTE_REGEX = /^((?:[^()])+)(?:\(([^()]+)\))?$/;
const COUNTS_MAP_ATTRIBUTE_TYPE_REGEX = /^(?:[^/]+\/)+[^/]+$/;

export type OncoprinterOrderedValuesInputLine = {
  sampleId: string;
  orderedValues: string[];
};

export enum ClinicalTrackDataType {
  NUMBER = 'number',
  LOG_NUMBER = 'lognumber',
  STRING = 'string',
  COUNTS = 'counts',
}

type OncoprinterClinicalTrackDatum = Pick<
  ClinicalDatum,
  'uid' | 'na' | 'value' | 'valueCount' | 'field'
> & { sample: string };

const CLINICAL_TRACK_TYPES: { [type in ClinicalTrackDataType]: boolean } = {
  [ClinicalTrackDataType.NUMBER]: true,
  [ClinicalTrackDataType.LOG_NUMBER]: true,
  [ClinicalTrackDataType.STRING]: true,
  [ClinicalTrackDataType.COUNTS]: true,
};

type OncoprinterClinicalTrackSpec = {
  trackName: string;
  datatype: ClinicalTrackDataType;
  countsCategories?: string[];
};

type ParseInputResult<TrackSpecType> =
  | {
      parseSuccess: true;
      result: {
        headers: TrackSpecType[];
        data: OncoprinterOrderedValuesInputLine[];
      };
      error: undefined;
    }
  | { parseSuccess: false; result: undefined; error: string };

export function parseClinicalInput(input: string):
  | {
      parseSuccess: true;
      result: {
        headers: OncoprinterClinicalTrackSpec[];
        data: OncoprinterOrderedValuesInputLine[];
      };
      error: undefined;
    }
  | { parseSuccess: false; result: undefined; error: string } {
  return parseInput(input);
}

function parseInput(
  input: string,
): ParseInputResult<OncoprinterClinicalTrackSpec> {
  const lines = input
    .trim()
    .split('\n')
    .map((line) => line.trim().split(/\s+/));

  if (lines.length === 0) {
    return {
      parseSuccess: true,
      result: { headers: [], data: [] },
      error: undefined,
    };
  }

  try {
    // Get attribute names from first line
    const firstLine = lines.shift()!;
    const attributes = parseClinicalDataHeader(firstLine);
    const result = lines.map((line, lineIndex) => {
      //                                                  add 2 to line index: 1 because we removed header, 1 because changing from 0- to 1-indexing
      const errorPrefix = `data input error on line ${lineIndex + 2}: \n${line.join('\t')}\n\n`;
      if (line.length === attributes.length + 1) {
        const ret: OncoprinterOrderedValuesInputLine = {
          sampleId: line[0],
          orderedValues: line.slice(1),
        };
        return ret;
      } else {
        throw new Error(
          `${errorPrefix}data lines must have ${
            attributes.length + 1
          } columns, the same number as in the header.`,
        );
      }
    });
    return {
      parseSuccess: true,
      result: {
        headers: attributes,
        data: result.filter((x) => !!x) as OncoprinterOrderedValuesInputLine[],
      },
      error: undefined,
    } as ParseInputResult<OncoprinterClinicalTrackSpec>;
  } catch (e: unknown) {
    return {
      parseSuccess: false,
      result: undefined,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

/**
 * Extracts clinical track specifications from a header line.
 * @param headerLine
 */
export function parseClinicalDataHeader(headerLine: string[]) {
  // we dont care about the first column, it's just "sample" or something
  headerLine.shift();

  const errorPrefix = 'Clinical data input error in line 1 (header): ';
  const ret: OncoprinterClinicalTrackSpec[] = [];
  const trackNamesMap: { [usedTrackName: string]: boolean } = {};
  for (const attribute of headerLine) {
    const match = attribute.match(ATTRIBUTE_REGEX);
    if (!match) {
      throw new Error(
        `${errorPrefix}misformatted clinical track name ${attribute}`,
      );
    }
    let datatype = match[2] || ClinicalTrackDataType.STRING;
    let countsCategories: string[] | undefined = undefined;

    // validate and normalize track data type and options
    switch (datatype) {
      case ClinicalTrackDataType.NUMBER:
      case ClinicalTrackDataType.LOG_NUMBER:
      case ClinicalTrackDataType.STRING:
        break;
      default:
        if (COUNTS_MAP_ATTRIBUTE_TYPE_REGEX.test(datatype)) {
          countsCategories = datatype.split('/');
          datatype = ClinicalTrackDataType.COUNTS;
        } else {
          throw new Error(
            `${errorPrefix}invalid clinical track data type ${datatype}`,
          );
        }
        break;
    }
    const trackName = match[1];
    if (trackName in trackNamesMap) {
      throw new Error(
        `${errorPrefix}duplicate clinical track name ${trackName}`,
      );
    }
    ret.push({
      trackName,
      datatype: datatype as ClinicalTrackDataType,
      countsCategories,
    });
    trackNamesMap[trackName] = true;
  }

  return ret;
}

function dedupeTrackDataBySample<
  T extends { sample: string; uid: string; na?: boolean },
>(data: T[]) {
  const deduped: { [sampleId: string]: T } = {};

  for (const datum of data) {
    const existing = deduped[datum.sample];
    if (!existing || (!!existing.na && !datum.na)) {
      deduped[datum.sample] = datum;
    }
  }

  return values(deduped);
}

export function getClinicalOncoprintData(
  attributes: OncoprinterClinicalTrackSpec[],
  parsedLines: OncoprinterOrderedValuesInputLine[],
) {
  const clinicalTracks: {
    [trackName: string]: OncoprinterClinicalTrackDatum[];
  } = mapValues(
    keyBy(attributes, (a) => a.trackName),
    () => [],
  );

  parsedLines.forEach((line, lineIndex) => {
    for (let i = 0; i < attributes.length; i++) {
      const rawValue = line.orderedValues[i];
      clinicalTracks[attributes[i].trackName].push(
        makeClinicalTrackDatum(rawValue, line, attributes[i], lineIndex),
      );
    }
  });
  return mapValues(clinicalTracks, (trackData) =>
    dedupeTrackDataBySample(trackData),
  );
}

function makeClinicalTrackDatum(
  rawValue: string,
  line: OncoprinterOrderedValuesInputLine,
  attribute: OncoprinterClinicalTrackSpec,
  lineIndex: number,
): OncoprinterClinicalTrackDatum {
  // add 2 to line index: 1 because we removed header, 1 because changing from 0- to 1-indexing
  const errorPrefix = `Clinical data input error on line ${
    lineIndex + 2
  }: \n\n`;

  if (rawValue === ONCOPRINTER_VAL_NA) {
    return {
      sample: line.sampleId,
      field: attribute.trackName,
      valueCount: {},
      value: '',
      uid: line.sampleId,
      na: true,
    };
  } else {
    let valueCount, value;
    switch (attribute.datatype as ClinicalTrackDataType) {
      case ClinicalTrackDataType.STRING:
        valueCount = { [rawValue]: 1 };
        value = rawValue;
        break;
      case ClinicalTrackDataType.NUMBER:
      case ClinicalTrackDataType.LOG_NUMBER:
        const parsed = parseFloat(rawValue);
        if (isNaN(parsed)) {
          throw new Error(
            `${errorPrefix} input ${rawValue} is not valid for numerical track ${attribute.trackName}`,
          );
        }
        valueCount = { [parsed]: 1 };
        value = parsed;
        break;
      case ClinicalTrackDataType.COUNTS:
        const parsedCounts = rawValue.split('/').map(parseFloat);
        if (parsedCounts.length !== attribute.countsCategories!.length) {
          throw new Error(
            `${errorPrefix} input ${rawValue} is not valid - must have ${
              attribute.countsCategories!.length
            } values to match with header, but only has ${parsedCounts.length}`,
          );
        }
        valueCount = attribute.countsCategories!.reduce(
          (counts, category, index) => {
            if (counts) counts[category] = parsedCounts[index];
            return counts;
          },
          {} as ClinicalDatum['valueCount'],
        );
        value = valueCount;
        break;
    }
    return {
      sample: line.sampleId,
      field: attribute.trackName,
      valueCount: valueCount,
      value: value,
      uid: line.sampleId,
      na: rawValue === ONCOPRINTER_VAL_NA,
    };
  }
}
