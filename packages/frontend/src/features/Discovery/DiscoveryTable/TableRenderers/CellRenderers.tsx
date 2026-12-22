import { isArray, toString } from 'lodash';
import type { CSSProperties } from 'react';
import React from 'react';
import { Badge, Text } from '@mantine/core';
import Link from 'next/link';
import { Icon } from '@iconify-icon/react';
import { DiscoveryCellRendererFactory } from './CellRendererFactory';
import { getTagInfo } from '../../../Study/utils';
import type { TagData } from '../../../Study/types';
import { toSafeUrl } from '../../../Study/StudyDetails/StudyItems/Renderers/safeUrl';
import { useDiscoveryContext } from '../../DiscoveryProvider';
import type { CellRendererFunction, CellRenderFunctionProps } from './types';
import { DataAccessCellRenderer } from './DataAccessCellRenderer';
import { TruncatedStringWithTooltip } from '../../../../components/DataItems/TruncatedStringWithTooltip';
import type { JSONObject } from '@gen3/core';
import { getParamsValueAsString } from '../../../../utils/values';
import { FaRegCircleCheck as RegisteredStudyIcon } from 'react-icons/fa6';
import { FiMinusCircle as UnregisteredStudyIcon } from 'react-icons/fi';

export const TruncatedStringWithTooltipCellRenderer: CellRendererFunction = (
  { value }: CellRenderFunctionProps,
  params?: JSONObject,
) => {
  return <TruncatedStringWithTooltip value={value} params={params} />;
};

// TODO need to type this
export const RenderArrayCell: CellRendererFunction = ({
  value,
}: CellRenderFunctionProps) => {
  if (isArray(value)) {
    return (
      <div className="w-64 flex flex-wrap gap-0.5">
        {value.map((x, index) => (
          <Badge
            variant="outline"
            classNames={{ root: 'basis-1/3' }}
            color="accent-light"
            key={`${x}-value-${index}`}
          >
            {x}
          </Badge>
        ))}
      </div>
    );
  }
  return <span>{value}</span>;
};

// Define the valid textTransform values
const validTextTransforms: Array<CSSProperties['textTransform']> = [
  'none',
  'capitalize',
  'uppercase',
  'lowercase',
  'full-width',
  'full-size-kana',
  'inherit',
  'initial',
  'revert',
  'unset',
];

// Type guard function
const isTextTransform = (
  value: any,
): value is CSSProperties['textTransform'] => {
  return validTextTransforms.includes(value);
};

export const RenderArrayCellNegativePositive: CellRendererFunction = ({
  value,
  cell,
}: CellRenderFunctionProps) => {
  if (isArray(value)) {
    return (
      <div className="w-64 flex flex-wrap gap-0.5">
        {value.map((x, index) => (
          <Badge
            variant="filled"
            color={x === 'Positive' ? 'green' : 'gray'}
            classNames={{ root: 'basis-1/3' }}
            key={`${cell?.id ?? 'cell'}-value-${index}`}
          >
            {x}
          </Badge>
        ))}
      </div>
    );
  }
  // TODO: This is a hack to get around the fact that the data is not typed
  return <span>{value as any}</span>;
};

export const RenderLinkCell: CellRendererFunction = ({
  value,
}: CellRenderFunctionProps) => {
  const content = value as string;
  const href = typeof content === 'string' ? toSafeUrl(content) : undefined;
  // unsupported schemes (e.g. javascript:) are shown as plain text, not a link
  if (!href) return <span>{content}</span>;
  return (
    <Link
      href={href}
      onClick={(ev) => ev.stopPropagation()}
      target="_blank"
      rel="noreferrer"
    >
      {content}
    </Link>
  );
};

const RenderYearOfBirthRestricted: CellRendererFunction = (
  { value }: CellRenderFunctionProps,
  params?: JSONObject,
) => {
  const ttValue = isTextTransform(params?.transform)
    ? params?.transform
    : undefined;
  const size = (params?.size as string) || 'sm';
  const restrictedYear = (params?.yearCutoff as number) || 1935;
  const valueIfNotAvailable = params?.valueIfNotAvailable || '';
  const content = value as string | string[];
  if (content === undefined || content === null) {
    return <Text size={size}>{`${valueIfNotAvailable}`} </Text>;
  }
  if (content === '') {
    return <Text size={size}>{`${valueIfNotAvailable}`} </Text>;
  }

  // Check if the content is a string and represents a year less than 1935
  let displayContent;
  if (
    typeof content === 'string' &&
    !Number.isNaN(Number(content)) &&
    Number(content) < restrictedYear // TODO: This NEEDS TO be a computed constant
  ) {
    displayContent = restrictedYear.toLocaleString();
  } else if (isArray(content)) {
    displayContent = content
      .map((item) => {
        if (
          typeof item === 'string' &&
          !Number.isNaN(Number(item)) &&
          Number(item) < restrictedYear
        ) {
          return restrictedYear.toLocaleString();
        }
        return item;
      })
      .join(', ');
  } else {
    displayContent = content;
  }

  return (
    <Text tt={ttValue} size={size}>
      {displayContent}
    </Text>
  );
};

// given a field name, extract the value from the row using the type guards above

export const RenderLinkWithURL: CellRendererFunction = (
  { value, cell }: CellRenderFunctionProps,

  params?: JSONObject,
) => {
  const size = (params?.size as string) || 'sm';
  const content = toString(value);
  if (!content) {
    return (
      <Text size={size}>{`${
        getParamsValueAsString(params, 'valueIfNotAvailable') ?? ''
      }`}</Text>
    );
  }
  const ttValue = isTextTransform(params?.transform)
    ? params?.transform
    : undefined;
  const rowData = getParamsValueAsString(
    cell?.row?.original,
    toString(params?.['hrefValueFromField']),
  );
  if (rowData) {
    return (
      <a
        href={`http://${rowData}`}
        onClick={(ev) => ev.stopPropagation()}
        target="_blank"
        rel="noreferrer"
      >
        <Text c="utility.0" tt={ttValue} size={size}>
          {content}
        </Text>
      </a>
    );
  }
  return (
    <a
      href={`http://${content}`}
      onClick={(ev) => ev.stopPropagation()}
      target="_blank"
      rel="noreferrer"
    >
      <Text c="utility.0" tt={ttValue} size={size}>
        {content}
      </Text>
    </a>
  );
};

const RenderStringCell: CellRendererFunction = (
  { value }: CellRenderFunctionProps,
  params?: JSONObject,
) => {
  const ttValue = isTextTransform(params?.transform)
    ? params?.transform
    : undefined;
  const size = (params?.size as string) || 'sm';
  const valueIfNotAvailable = params?.valueIfNotAvailable || '';
  const content = value as string | string[];
  if (content === undefined || content === null) {
    return (
      <Text textWrap="wrap" size={size}>
        {`${valueIfNotAvailable}`}
      </Text>
    );
  }
  if (content === '') {
    return (
      <Text textWrap="wrap" size={size}>
        {`${valueIfNotAvailable}`}
      </Text>
    );
  }
  return (
    <Text textWrap="wrap" tt={ttValue} size={size}>
      {isArray(content) ? content.join(', ') : content}
    </Text>
  );
};

const RenderNumberCell: CellRendererFunction = (
  { value }: CellRenderFunctionProps,
  params?: JSONObject,
) => {
  const isContentEmpty = value === undefined || value === null;
  const paramsValueIfNotAvailable = params?.valueIfNotAvailable || '';
  const content = value as number | number[];
  const size = (params?.size as string) || 'sm';
  if (isContentEmpty) {
    return <Text size={size}>{`${paramsValueIfNotAvailable}`}</Text>;
  }

  let stringValue = '';
  // check if content is an array of all numbers
  if (isArray(content) && content.every((item) => typeof item === 'number')) {
    stringValue = content.map((v) => v.toLocaleString()).join('; ');
  } else {
    stringValue = content.toLocaleString();
  }

  return <Text size={size}>{stringValue}</Text>;
};

const RenderParagraphsCell: CellRendererFunction = ({
  value,
}: CellRenderFunctionProps) => {
  const content = value as string | string[];
  return (
    <React.Fragment>
      {isArray(content)
        ? content
            .join('\n')
            .split('\n')
            .map((paragraph, i) => <p key={i}>{paragraph}</p>)
        : content.split('\n').map((paragraph, i) => <p key={i}>{paragraph}</p>)}
    </React.Fragment>
  );
};

const RegistrationStatusCellRenderer: CellRendererFunction = ({
  value,
}: CellRenderFunctionProps) => {
  const isRegistered = value[0];
  return (
    <>
      {isRegistered ? (
        <Badge leftSection={<RegisteredStudyIcon />} color="green">
          Linked
        </Badge>
      ) : (
        <Badge leftSection={<UnregisteredStudyIcon />} color="grey">
          Not Linked
        </Badge>
      )}
    </>
  );
};

const RenderIfArrayHasData: CellRendererFunction = ({
  value,
}: CellRenderFunctionProps) => {
  const content = value as string | string[];
  if (isArray(content) && content.length > 0) {
    return (
      <Icon
        icon="gen3:checked-filled"
        height={22}
        width={22}
        className="text-utility-success"
      />
    );
  }
  return (
    <Icon
      icon="gen3:cancel-filled"
      height={22}
      width={22}
      className="text-utility-error"
    />
  );
};

// TODO Fix below
// eslint-disable-next-line react/prop-types
export const DiscoveryRenderTagsCell: CellRendererFunction = ({
  value,
}: CellRenderFunctionProps) => {
  const content = value as TagData[];
  const { discoveryConfig: config } = useDiscoveryContext();
  return (
    <div className="flex space-x-1 space-y-4">
      {content.map((x: TagData) => {
        const { color, display, label } = getTagInfo(x, config.tags);
        if (!display) return null;
        return (
          <Badge
            key={x.name}
            role="button"
            size="lg"
            radius="sm"
            variant="filled"
            tabIndex={0}
            aria-label={x.name}
            style={{
              backgroundColor: color,
              borderColor: color,
              color: 'white',
            }}
          >
            {label}
          </Badge>
        );
      })}
    </div>
  );
};

export const Gen3DiscoveryStandardCellRenderers = {
  array: {
    NegativePositive: RenderArrayCellNegativePositive,
    HasData: RenderIfArrayHasData,
    default: RenderArrayCell,
  },
  string: {
    default: RenderStringCell,
    yearOfBirthRestricted: RenderYearOfBirthRestricted,
    truncated: TruncatedStringWithTooltipCellRenderer,
  },
  number: {
    default: RenderNumberCell,
  },
  paragraphs: {
    default: RenderParagraphsCell,
  },
  tags: {
    default: DiscoveryRenderTagsCell,
  },
  link: {
    default: RenderLinkCell,
    withURL: RenderLinkWithURL,
  },
  dataAccess: {
    default: DataAccessCellRenderer,
  },
  registrationStatus: {
    default: RegistrationStatusCellRenderer,
  },
};

export const registerDiscoveryDefaultCellRenderers = () => {
  DiscoveryCellRendererFactory.registerCellRendererCatalog(
    Gen3DiscoveryStandardCellRenderers,
  );
};
