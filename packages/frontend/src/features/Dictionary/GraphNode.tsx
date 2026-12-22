/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex, jsx-a11y/click-events-have-key-events */
import React from 'react';
import { getCategoryColor, getCategoryIcon } from './categoryStyle';
import { snakeCaseToLabel } from './utils';
import {
  CHAR_WIDTH,
  DIM_OPACITY,
  LABEL_GAP,
  NODE_RADIUS,
} from './graphMetrics';

const ICON_SIZE = 15;
// Padding of the box around the selected node, left and right together
const SELECTED_BOX_PAD = 10;
// Text of an unrelated node: dimmed, but still readable (4.5:1 on the background)
const DIMMED_LABEL_COLOR = '#595959';
const LABEL_COLOR = '#333333';
// Outline of the focused node
const FOCUS_COLOR = '#1a1a1a';

interface GraphNodeProps {
  node: { id: string; x: number; y: number; name?: string; category?: string };
  isSelected: boolean;
  isFocused: boolean;
  /** not part of the selection */
  isDimmed: boolean;
  onSelect: (id: string, fromKeyboard: boolean) => void;
  onFocusChange: (id: string | null) => void;
}

/** One node of the graph: its circle, icon and label. */
const GraphNode = ({
  node,
  isSelected,
  isFocused,
  isDimmed,
  onSelect,
  onFocusChange,
}: GraphNodeProps) => {
  const color = getCategoryColor(node.category);
  const Icon = getCategoryIcon(node.category);
  const label = node.name ?? node.id;
  // the box around a node is as wide as its label plus some space after it (it
  // stops short of the line ends, which sit past the label)
  const boxWidth =
    2 * NODE_RADIUS + LABEL_GAP + label.length * CHAR_WIDTH + SELECTED_BOX_PAD;
  return (
    <g
      data-node-id={node.id}
      transform={`translate(${node.x},${node.y})`}
      // an svg group cannot be a button element
      // eslint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={
        node.category ? `${label}, ${snakeCaseToLabel(node.category)}` : label
      }
      style={{ cursor: 'pointer', outline: 'none' }}
      onFocus={() => onFocusChange(node.id)}
      onBlur={() => onFocusChange(null)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id, false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(node.id, true);
        }
      }}
    >
      {/* keyboard focus: a two-tone outline that shows on any background */}
      {isFocused
        ? [
            { stroke: '#ffffff', strokeWidth: 4 },
            { stroke: FOCUS_COLOR, strokeWidth: 2, strokeDasharray: '5 3' },
          ].map((outline) => (
            <rect
              key={outline.stroke}
              x={-NODE_RADIUS - 7}
              y={-NODE_RADIUS - 6}
              width={boxWidth + 6}
              height={2 * NODE_RADIUS + 12}
              rx={7}
              fill="none"
              {...outline}
            />
          ))
        : null}
      {/* only the graphic fades; the label stays readable */}
      <g opacity={isDimmed ? DIM_OPACITY : 1}>
        {isSelected ? (
          <rect
            x={-NODE_RADIUS - 4}
            y={-NODE_RADIUS - 3}
            width={boxWidth}
            height={2 * NODE_RADIUS + 6}
            rx={5}
            fill="#ffffff"
            stroke={color}
            strokeWidth={1.5}
          />
        ) : null}
        {/* the border is the background colour (text-base-lighter is the
            container's bg-base-lighter), so lines passing behind the node are
            cut off around it */}
        <circle
          r={NODE_RADIUS}
          fill={color}
          className={isSelected ? 'text-white' : 'text-base-lighter'}
          stroke="currentColor"
          strokeWidth={2.5}
        />
        <Icon
          x={-ICON_SIZE / 2}
          y={-ICON_SIZE / 2}
          size={ICON_SIZE}
          color="#ffffff"
          aria-hidden="true"
        />
      </g>
      <text
        x={NODE_RADIUS + LABEL_GAP}
        y={4}
        fontSize={13}
        fill={isDimmed ? DIMMED_LABEL_COLOR : LABEL_COLOR}
        style={{ userSelect: 'none' }}
        aria-hidden="true"
      >
        {node.name}
      </text>
    </g>
  );
};

export default React.memo(GraphNode);
