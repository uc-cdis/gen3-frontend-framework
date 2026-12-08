import type { ReactElement } from 'react';
import React from 'react';
import { discoveryFieldStyle, jsonValueToElement } from './utils';
import type { JSONValue } from '@gen3/core';

/**
 * Renders a block of text.
 *
 * @param {JSONValue} fieldValue - The value to render.
 * @returns {ReactElement} The rendered block of text.
 */
const BlockTextField = (fieldValue: JSONValue): ReactElement => (
  <div className={`${discoveryFieldStyle} text-sm`}>
    {jsonValueToElement(fieldValue)}
  </div>
);

export default BlockTextField;
