import type { ReactElement } from 'react';
import React from 'react';
import { RenderTagsCell } from '../../../TableRenderers/CellRenderers';
import type { StudyResource } from '../../../types';
import type { FieldRendererFunction } from '../RendererFactory';
import type { JSONValue } from '@gen3/core';

interface RenderTagsConfig {
  categories?: string[] | '*'; // list of categories to show
}

/**
 * Renders multiple tags *
 * @param {JSONValue} fieldValue - JSON object containing the data from which the field's value is extracted
 * @param {string} _label - Label for the tags
 * @param {Record<string, any>} [fieldConfig] - Configuration for rendering tags.
 *
 * @returns {ReactElement | null} Returns tags cells
 */
const RenderDetailTags: FieldRendererFunction = (
  fieldValue: JSONValue,
  _label: string | undefined,
  fieldConfig?: Record<string, any>,
): ReactElement => {
  const resource = fieldValue as StudyResource;
  if (fieldConfig === undefined) {
    return <React.Fragment />;
  }
  const tagsToRender =
    fieldConfig.categories === undefined || fieldConfig.categories === '*'
      ? '*'
      : fieldConfig.categories;

  if (fieldConfig.contentType === 'tags') {
    const tags =
      tagsToRender === '*'
        ? resource.tags
        : (resource.tags || []).filter((tag) =>
            tagsToRender.includes(tag.category),
          );
    return (
      <div key={`detail-tag-${fieldConfig.field}`}>
        {RenderTagsCell({ value: tags })}
      </div>
    );
  }
  return <React.Fragment />;
};

export default RenderDetailTags;
