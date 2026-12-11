/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */
import React, { useMemo, useRef, useState, useCallback } from 'react';
import type { IconType } from 'react-icons';
import {
  FaBookOpen,
  FaChartSimple,
  FaCommentDots,
  FaFile,
  FaFlask,
  FaImage,
  FaLaptop,
  FaPlus,
  FaTableList,
  FaUser,
  FaWrench,
} from 'react-icons/fa6';
import { LuClipboardPen } from 'react-icons/lu';
import { DefaultIcon, IndexFileIcon, NotationIcon } from './CategoryIcons';
import { formatDataForGraph } from './graphViewDataUtils';
import type { DataDictionary } from './types';

interface GraphViewType {
  categories: string;
  dictionary: DataDictionary;
  selectedId: string;
}

const CATEGORY_COLOR_MAP: Record<string, string> = {
  administrative: '#8c38e0',
  biospecimen: '#27AE60',
  clinical: '#FF7F15',
  data_file: '#437400',
  index_file: '#26D9B1',
  notation: '#d12c1a',
  annotation: '#d12c1a',
  data_observations: '#26D9B1',
  medical_history: '#037496',
  case: '#8c38e0',
  experiment: '#FF7F15',
  analysis: '#26D9B1',
  internal: '#555555',
  clinical_assessment: '#3283C8',
  metadata_file: '#F4B940',
  experimental_methods: '#E74C3C',
  imaging: '#7EC500',
  study_administration: '#733EA3',
  subject_characteristics: '#05B8EE',
};
// Glyph drawn in the node circle, by category
const CATEGORY_ICON_MAP: Record<string, IconType> = {
  administrative: FaBookOpen,
  case: FaBookOpen,
  study_administration: FaCommentDots,
  analysis: FaChartSimple,
  biospecimen: FaFlask,
  clinical: FaPlus,
  medical_history: FaPlus,
  clinical_assessment: LuClipboardPen,
  data_file: FaFile,
  internal: FaFile,
  data_observations: FaLaptop,
  experimental_methods: FaWrench,
  imaging: FaImage,
  index_file: IndexFileIcon,
  metadata_file: FaTableList,
  notation: NotationIcon,
  annotation: NotationIcon,
  subject_characteristics: FaUser,
};
const ICON_SIZE = 10;
const DEFAULT_NODE_COLOR = '#9b9b9b';
const REQUIRED_EDGE_COLOR = '#ca4400';
const OPTIONAL_EDGE_COLOR = '#070707';
const NODE_RADIUS = 10;
// Space between a node's circle and its label, estimated label width per character,
// and the space kept free after the label
const LABEL_GAP = 6;
const CHAR_WIDTH = 7.5;
const LABEL_PAD = 10;
const MARKER_RADIUS = 3;
const MIN_SCALE = 0.2;
const MAX_SCALE = 3;
// Vertical gap between stacked terminal points on the same parent; a little less
// than the 6px markers so neighbouring ones overlap slightly
const TERM_STEP = 5;
// Largest corner radius of a line
const CORNER_RADIUS = 10;
// Width of the channel space to the right of the last column
const LAST_COLUMN_GAP = 60;
// Clearance between a channel and the nodes/labels of the neighbouring columns
const CHANNEL_MARGIN = 6;
// Where connections on a node's left side stack in one vertical column,
// measured left of the node centre
const LEFT_STACK_OFFSET = NODE_RADIUS + LABEL_GAP;
const INITIAL_SCALE = 0.85;
const INITIAL_TRANSLATE = { x: 80, y: 60 };

type Point = { x: number; y: number };

const edgeKeyOf = (edge: { source: string; target: string }) =>
  `${edge.source}=>${edge.target}`;

/**
 * SVG path through the corners of an orthogonal polyline, with each corner
 * rounded as far as the neighbouring segments allow (at most CORNER_RADIUS).
 */
const roundedPath = (corners: Point[]): string => {
  // drop repeated points so every segment has a direction
  const points = corners.filter(
    (point, i) =>
      i === 0 || point.x !== corners[i - 1].x || point.y !== corners[i - 1].y,
  );
  if (points.length < 2) return '';
  const parts = [`M ${points[0].x},${points[0].y}`];
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const next = points[i + 1];
    const lenIn = Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y);
    const lenOut = Math.abs(next.x - cur.x) + Math.abs(next.y - cur.y);
    const r = Math.min(CORNER_RADIUS, lenIn / 2, lenOut / 2);
    const inX = Math.sign(cur.x - prev.x);
    const inY = Math.sign(cur.y - prev.y);
    const outX = Math.sign(next.x - cur.x);
    const outY = Math.sign(next.y - cur.y);
    parts.push(
      `L ${cur.x - inX * r},${cur.y - inY * r}`,
      `Q ${cur.x},${cur.y} ${cur.x + outX * r},${cur.y + outY * r}`,
    );
  }
  const last = points[points.length - 1];
  parts.push(`L ${last.x},${last.y}`);
  return parts.join(' ');
};

const GraphView = ({ dictionary }: GraphViewType) => {
  const dataAndLinks = useMemo(
    () => formatDataForGraph(dictionary),
    [dictionary],
  );

  const [scale, setScale] = useState(INITIAL_SCALE);
  const [translate, setTranslate] = useState(INITIAL_TRANSLATE);
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });

  const nodes = dataAndLinks.data;

  const posMap = useMemo(
    () =>
      Object.fromEntries(
        nodes.map((n) => [
          n.id,
          { x: n.x, y: n.y, name: n.name, category: n.category },
        ]),
      ),
    [nodes],
  );

  // x just past the right end of a node's label
  const nodeRightX = useCallback(
    (id: string) => {
      const node = posMap[id];
      if (!node) return 0;
      return (
        node.x +
        NODE_RADIUS +
        LABEL_GAP +
        (node.name?.length ?? 0) * CHAR_WIDTH +
        LABEL_PAD
      );
    },
    [posMap],
  );

  // x of the column holding connections on a node's left side
  const nodeLeftX = useCallback(
    (id: string) => {
      const node = posMap[id];
      if (!node) return 0;
      return node.x - LEFT_STACK_OFFSET;
    },
    [posMap],
  );

  // Each side of a node has ONE vertical column holding every connection on that
  // side: connections leaving the node (dots) and connections arriving at it
  // (dots too) are stacked together, each at its own y, centred on the node's row.
  // Arriving connections from sources of the same category share one slot.
  // Slots are ordered by the y of the node at the other end of the connection so
  // lines cross as little as possible.
  const ports = useMemo(() => {
    type Slot = { sortY: number; edgeKeys: Array<[string, 'start' | 'term']> };
    const slotsByNodeSide: Record<string, Record<string, Slot>> = {};
    const addToSlot = (
      node: string,
      side: 'left' | 'right',
      slotId: string,
      sortY: number,
      edgeKey: string,
      kind: 'start' | 'term',
    ) => {
      const slots = (slotsByNodeSide[`${node}:${side}`] ??= {});
      const slot = (slots[slotId] ??= { sortY, edgeKeys: [] });
      slot.sortY = Math.min(slot.sortY, sortY);
      slot.edgeKeys.push([edgeKey, kind]);
    };

    dataAndLinks.rawEdges?.forEach((e) => {
      const src = posMap[e.source];
      const tgt = posMap[e.target];
      if (!src || !tgt) return;
      const edgeKey = edgeKeyOf(e);
      // same column counts as the right side at both ends
      const srcSide = tgt.x < src.x ? 'left' : 'right';
      const tgtSide = tgt.x > src.x ? 'left' : 'right';
      // lines going right to the same column leave as one line, which only
      // splits where it turns towards each target
      const startSlot =
        tgt.x > src.x ? `out:column:${tgt.x}` : `out:${edgeKey}`;
      addToSlot(e.source, srcSide, startSlot, tgt.y, edgeKey, 'start');
      addToSlot(
        e.target,
        tgtSide,
        `in:${src.category ?? ''}`,
        src.y,
        edgeKey,
        'term',
      );
    });

    const startMap: Record<string, { x: number; y: number }> = {};
    const termYMap: Record<string, number> = {};
    const groups: Array<{
      id: string;
      side: 'left' | 'right';
      x: number;
      ys: number[];
    }> = [];
    Object.entries(slotsByNodeSide).forEach(([key, slots]) => {
      const [id, side] = key.split(':') as [string, 'left' | 'right'];
      const node = posMap[id];
      if (!node) return;
      const x = side === 'left' ? node.x - LEFT_STACK_OFFSET : nodeRightX(id);
      const ordered = Object.entries(slots).sort(
        ([idA, a], [idB, b]) => a.sortY - b.sortY || idA.localeCompare(idB),
      );
      const ys = ordered.map(([, slot], i) => {
        const y = node.y + (i - (ordered.length - 1) / 2) * TERM_STEP;
        slot.edgeKeys.forEach(([edgeKey, kind]) => {
          if (kind === 'start') startMap[edgeKey] = { x, y };
          else termYMap[edgeKey] = y;
        });
        return y;
      });
      groups.push({ id, side, x, ys });
    });
    return { startMap, termYMap, groups };
  }, [dataAndLinks.rawEdges, posMap, nodeRightX]);

  // Routing of every edge. Vertical segments never run through a column's nodes
  // or labels: they sit in the gap beside the target's column (lines going left) or
  // beside the source's column (lines going right). Every column starts
  // below the end of the one to its left, so the horizontal run along the source's
  // row never meets another column's nodes either. Edges to the same target share a
  // trunk; different nodes using the same gap get separate evenly spaced slots,
  // always inside the gap.
  const routes = useMemo(() => {
    const columnXs = [...new Set(nodes.map((n) => n.x))].sort((a, b) => a - b);
    const columnRight = columnXs.map((x) =>
      Math.max(...nodes.filter((n) => n.x === x).map((n) => nodeRightX(n.id))),
    );
    const columnLeft = columnXs.map((x) => x - LEFT_STACK_OFFSET);

    // gap g lies between column g and column g + 1
    const gapBounds = (g: number) => {
      const start = columnRight[g] + CHANNEL_MARGIN;
      const end =
        g + 1 < columnXs.length
          ? columnLeft[g + 1] - CHANNEL_MARGIN
          : start + LAST_COLUMN_GAP;
      return { start, end: Math.max(end, start) };
    };

    // who needs a vertical channel in each gap, and at what height
    const items: Array<{ key: string; gap: number; item: string }> = [];
    const itemsByGap: Record<number, Map<string, number>> = {};
    dataAndLinks.rawEdges?.forEach((e) => {
      const src = posMap[e.source];
      const tgt = posMap[e.target];
      if (!src || !tgt) return;
      const goesRight = tgt.x > src.x;
      // Lines going left turn in the gap beside the target's column, one channel
      // per target. Lines going right turn in the gap beside their source's
      // column and run along the target's row; those to the same column share one
      // channel, so they look like one line until they split towards each target.
      // Channels of targets further down are nearer the source so lines do not
      // cross.
      const gap = columnXs.indexOf(goesRight ? src.x : tgt.x);
      if (gap < 0) return;
      const item = goesRight ? `S:${e.source}>${tgt.x}` : `T:${e.target}`;
      const map = (itemsByGap[gap] ??= new Map());
      map.set(item, goesRight ? Math.min(map.get(item) ?? 0, -tgt.y) : tgt.y);
      items.push({ key: edgeKeyOf(e), gap, item });
    });

    const result: Record<string, number> = {};
    items.forEach(({ key, gap, item }) => {
      const ordered = [...itemsByGap[gap].entries()].sort(
        ([, a], [, b]) => a - b,
      );
      const index = ordered.findIndex(([k]) => k === item);
      const { start, end } = gapBounds(gap);
      result[key] =
        start + ((index + 1) * (end - start)) / (ordered.length + 1);
    });
    return result;
  }, [dataAndLinks.rawEdges, posMap, nodes, nodeRightX]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      setIsPanning(true);
      panStart.current = {
        x: e.clientX - translate.x,
        y: e.clientY - translate.y,
      };
      e.preventDefault();
    },
    [translate],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isPanning) return;
      setTranslate({
        x: e.clientX - panStart.current.x,
        y: e.clientY - panStart.current.y,
      });
    },
    [isPanning],
  );

  const stopPanning = useCallback(() => setIsPanning(false), []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setScale((s) =>
      Math.max(MIN_SCALE, Math.min(MAX_SCALE, s * (1 - e.deltaY * 0.001))),
    );
  }, []);

  const zoomIn = () =>
    setScale((s) => Math.min(MAX_SCALE, +(s + 0.1).toFixed(2)));
  const zoomOut = () =>
    setScale((s) => Math.max(MIN_SCALE, +(s - 0.1).toFixed(2)));
  const reset = () => {
    setScale(INITIAL_SCALE);
    setTranslate(INITIAL_TRANSLATE);
  };

  const btnClass =
    'w-8 h-8 bg-white border border-gray-300 rounded flex items-center justify-center hover:bg-gray-100 text-gray-600 select-none text-base font-bold shadow-sm';

  return (
    <div
      role="application"
      aria-label="Data dictionary graph view"
      tabIndex={0}
      className="relative w-full h-full min-h-[800px] overflow-hidden bg-base-lighter"
      style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={stopPanning}
      onMouseLeave={stopPanning}
      onWheel={handleWheel}
    >
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-1">
        <button onClick={reset} className={btnClass} title="Reset view">
          ⤢
        </button>
        <button onClick={zoomIn} className={btnClass} title="Zoom in">
          +
        </button>
        <button onClick={zoomOut} className={btnClass} title="Zoom out">
          −
        </button>
      </div>

      <svg aria-hidden="true" className="w-full h-full">
        <g
          transform={`translate(${translate.x},${translate.y}) scale(${scale})`}
        >
          {/* ── Edges ─────────────────────────────────────────────────────────
              Each edge is an orthogonal line: out of the child, along a vertical
              channel in the gap beside a column (see routes), along the parent's
              row, into the parent. The channels never cross a node or label.
              Connections on one side of a node are joined by one vertical bar, and
              each ends in a dot at its own y (see ports).
          ────────────────────────────────────────────────────────────────── */}
          {ports.groups.map((g) => (
            <line
              key={`${g.id}-${g.side}`}
              x1={g.x}
              y1={Math.min(...g.ys)}
              x2={g.x}
              y2={Math.max(...g.ys)}
              stroke={OPTIONAL_EDGE_COLOR}
              strokeWidth={1.5}
            />
          ))}

          {dataAndLinks.rawEdges?.map((edge, i) => {
            const src = posMap[edge.source];
            const tgt = posMap[edge.target];
            if (!src || !tgt) return null;

            const edgeKey = edgeKeyOf(edge);
            const termY = ports.termYMap[edgeKey] ?? tgt.y;
            const color = edge.required
              ? REQUIRED_EDGE_COLOR
              : OPTIONAL_EDGE_COLOR;

            // Lines going left leave the left of the child and meet the right of
            // the parent; lines going right leave the child's right and meet the
            // parent's left. Same column: both ends on the right, looping out.
            const goesRight = tgt.x > src.x;
            const start = ports.startMap[edgeKey];
            const startX = start?.x ?? src.x;
            const startY = start?.y ?? src.y;
            const termX = goesRight
              ? nodeLeftX(edge.target)
              : nodeRightX(edge.target);
            const channelX = routes[edgeKey] ?? (startX + termX) / 2;

            const corners: Point[] = [
              { x: startX, y: startY },
              { x: channelX, y: startY },
              { x: channelX, y: termY },
              { x: termX, y: termY },
            ];
            const d = roundedPath(corners);

            return (
              <g key={i}>
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.5}
                  strokeOpacity={0.85}
                />
                {/* dots where the line leaves the child and meets the parent */}
                {[
                  { x: startX, y: startY },
                  { x: termX, y: termY },
                ].map((dot, end) => (
                  <circle
                    key={end}
                    cx={dot.x}
                    cy={dot.y}
                    r={MARKER_RADIUS}
                    fill={color}
                    opacity={0.85}
                  />
                ))}
              </g>
            );
          })}

          {/* Nodes rendered on top */}
          {nodes.map((node) => {
            const color =
              CATEGORY_COLOR_MAP[node.category ?? ''] ?? DEFAULT_NODE_COLOR;
            const Icon = CATEGORY_ICON_MAP[node.category ?? ''] ?? DefaultIcon;
            return (
              <g key={node.id} transform={`translate(${node.x},${node.y})`}>
                {/* the border is the background colour (text-base-lighter is the
                    container's bg-base-lighter), so lines passing behind the node
                    are cut off around it */}
                <circle
                  r={NODE_RADIUS}
                  fill={color}
                  className="text-base-lighter"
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
                <text
                  x={NODE_RADIUS + LABEL_GAP}
                  y={4}
                  fontSize={13}
                  fill="#333333"
                  style={{ userSelect: 'none' }}
                >
                  {node.name}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};

export default GraphView;
