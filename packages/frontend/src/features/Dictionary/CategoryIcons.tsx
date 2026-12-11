import React from 'react';
import type { IconType } from 'react-icons';

/*
 * Glyphs of the data portal's dictionary graph that react-icons has nothing close
 * to. They follow the react-icons contract (size, color and svg props) so they can
 * sit in the same map as the react-icons glyphs; the lines are drawn in the
 * current color on a transparent background, the node circle supplies the color.
 */

/** Annotation: a plus whose right arm forks in two */
export const NotationIcon: IconType = ({
  size = 10,
  color = 'currentColor',
  ...props
}) => (
  <svg
    viewBox="2 3.5 15 14"
    width={size}
    height={size}
    fill="none"
    stroke={color}
    strokeWidth={1.4}
    strokeLinecap="round"
    {...(props as React.SVGProps<SVGSVGElement>)}
  >
    <path d="M2.5,10.2 L12.5,10.2" />
    <path d="M16.5,5.5 L12.5,10.2" />
    <path d="M16.5,15.5 L12.5,10.2" />
    <path d="M7.25,16.5 L7.25,4.5" />
  </svg>
);

/** Index file: rows of staggered dashes */
export const IndexFileIcon: IconType = ({
  size = 10,
  color = 'currentColor',
  ...props
}) => (
  <svg
    viewBox="3 5 14 9"
    width={size}
    height={size}
    fill="none"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    {...(props as React.SVGProps<SVGSVGElement>)}
  >
    <path d="M4.5,6.5 L7.5,6.5 M10.5,6.5 L13.5,6.5" />
    <path d="M5.5,9.5 L8.5,9.5 M11.5,9.5 L14.5,9.5" />
    <path d="M7,12.5 L10,12.5 M13,12.5 L16,12.5" />
  </svg>
);

/** Any other category: two short dashes */
export const DefaultIcon: IconType = ({
  size = 10,
  color = 'currentColor',
  ...props
}) => (
  <svg
    viewBox="0 0 12 2"
    width={size}
    height={size}
    fill={color}
    {...(props as React.SVGProps<SVGSVGElement>)}
  >
    <rect x="0" y="0" width="5" height="2" rx="0.5" />
    <rect x="7" y="0" width="5" height="2" rx="0.5" />
  </svg>
);
