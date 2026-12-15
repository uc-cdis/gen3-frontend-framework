/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex, jsx-a11y/click-events-have-key-events */
import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FaXmark } from 'react-icons/fa6';
import { getCategoryColor, getCategoryIcon } from './categoryStyle';
import type { formatDataForGraph } from './graphViewDataUtils';
import { getRelatedEdges, getRelatedNodeIds } from './graphStructure';
import NodePopup from './NodePopup';
import PropertiesTable from './PropertiesTable';
import { snakeCaseToLabel } from './utils';
import type { DataDictionary } from './types';

interface GraphViewType {
  dictionary: DataDictionary;
  /** the layout of the dictionary, from formatDataForGraph */
  graph: ReturnType<typeof formatDataForGraph>;
  /** the node clicked in the graph: it and its ancestors stay highlighted */
  selectedNodeId?: string | null;
  onSelectNode?: (id: string | null) => void;
  /** the properties of the selected node are open over the graph */
  propertiesOpen?: boolean;
  onPropertiesOpenChange?: (open: boolean) => void;
}

const noop = () => undefined;

const ICON_SIZE = 10;
const REQUIRED_EDGE_COLOR = '#ca4400';
const OPTIONAL_EDGE_COLOR = '#070707';
const NODE_RADIUS = 10;
// Space between a node's circle and its label, estimated label width per character,
// and the space kept free after the label
const LABEL_GAP = 6;
const CHAR_WIDTH = 8;
const LABEL_PAD = 10;
// Left and right padding of the box around the selected node
const SELECTED_BOX_PAD = 10;
const MARKER_RADIUS = 3;
// Opacity of everything that is not part of the selection
const DIM_OPACITY = 0.2;
// Pointer movement (px) beyond which a press is a pan, not a click
const CLICK_SLOP = 3;
const MIN_SCALE = 0.2;
const MAX_SCALE = 3;
// Distance (px) the arrow keys pan the graph
const KEY_PAN_STEP = 40;
// Text of an unrelated node: dimmed, but still readable (4.5:1 on the background)
const DIMMED_LABEL_COLOR = '#595959';
const LABEL_COLOR = '#333333';
// Outline of the focused node
const FOCUS_COLOR = '#1a1a1a';
const REQUIRED_EDGE_WIDTH = 2.5;
const OPTIONAL_EDGE_WIDTH = 1.5;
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

const GraphView = ({
  dictionary,
  graph: dataAndLinks,
  selectedNodeId = null,
  onSelectNode = noop,
  propertiesOpen = false,
  onPropertiesOpenChange = noop,
}: GraphViewType) => {
  const [scale, setScale] = useState(INITIAL_SCALE);
  const [translate, setTranslate] = useState(INITIAL_TRANSLATE);
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });
  const pressedAt = useRef({ x: 0, y: 0 });
  const dragged = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const propertiesCloseRef = useRef<HTMLButtonElement>(null);
  const instructionsId = useId();
  // the node with keyboard focus, and whether the popup should take focus
  // because the node was selected from the keyboard
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [popupFocus, setPopupFocus] = useState(false);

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

  // The selected node and the ones above it, up to the root, stay highlighted
  const selection = useMemo(() => {
    if (!selectedNodeId || !posMap[selectedNodeId]) return null;
    const related = getRelatedNodeIds(selectedNodeId, dataAndLinks.rawEdges);
    return {
      nodes: related,
      edges: new Set(
        getRelatedEdges(related, dataAndLinks.rawEdges).map(edgeKeyOf),
      ),
    };
  }, [selectedNodeId, posMap, dataAndLinks.rawEdges]);

  // read out when the selection changes (the dimming is only visual)
  const announcement = useMemo(() => {
    if (!selection || !selectedNodeId) return '';
    const name = (id: string) => posMap[id]?.name ?? id;
    const others = [...selection.nodes]
      .filter((id) => id !== selectedNodeId)
      .map(name);
    return `${name(selectedNodeId)} selected. ${
      others.length > 0
        ? `Connected nodes: ${others.join(', ')}.`
        : 'It has no connected nodes.'
    }`;
  }, [selection, selectedNodeId, posMap]);

  const selectedNode =
    selection && selectedNodeId
      ? { ...posMap[selectedNodeId], id: selectedNodeId }
      : null;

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
      // the connections at each y, so a bar can follow only the related ones
      edgeKeys: string[][];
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
      groups.push({
        id,
        side,
        x,
        ys,
        edgeKeys: ordered.map(([, slot]) => slot.edgeKeys.map(([key]) => key)),
      });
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
      dragged.current = false;
      pressedAt.current = { x: e.clientX, y: e.clientY };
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
      if (
        Math.abs(e.clientX - pressedAt.current.x) > CLICK_SLOP ||
        Math.abs(e.clientY - pressedAt.current.y) > CLICK_SLOP
      ) {
        dragged.current = true;
      }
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

  // a click on the empty graph clears the selection, a drag only pans
  const handleBackgroundClick = useCallback(() => {
    if (!dragged.current) {
      onSelectNode(null);
      onPropertiesOpenChange(false);
    }
  }, [onSelectNode, onPropertiesOpenChange]);

  // gives the keyboard focus back to a node, e.g. when its popup is closed
  const focusNode = (id: string | null) => {
    if (!id) return;
    containerRef.current
      ?.querySelector<SVGElement>(`[data-node-id="${id}"]`)
      ?.focus();
  };

  const selectNode = (id: string, fromKeyboard = false) => {
    if (dragged.current) return;
    const selecting = id !== selectedNodeId;
    onSelectNode(selecting ? id : null);
    if (!selecting) onPropertiesOpenChange(false);
    setPopupFocus(selecting && fromKeyboard);
  };

  // Escape, the popup's close button: clear the selection, keep the place
  const closeSelection = () => {
    const id = selectedNodeId;
    onSelectNode(null);
    onPropertiesOpenChange(false);
    setPopupFocus(false);
    focusNode(id);
  };

  // the properties panel takes focus when it opens
  useEffect(() => {
    if (propertiesOpen) propertiesCloseRef.current?.focus();
  }, [propertiesOpen]);

  // Keyboard alternative to dragging and wheel zoom: arrows pan, + and - zoom
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && selectedNodeId) {
      e.preventDefault();
      closeSelection();
      return;
    }
    if (e.target !== e.currentTarget) return;
    const pan: Record<string, Point> = {
      ArrowLeft: { x: KEY_PAN_STEP, y: 0 },
      ArrowRight: { x: -KEY_PAN_STEP, y: 0 },
      ArrowUp: { x: 0, y: KEY_PAN_STEP },
      ArrowDown: { x: 0, y: -KEY_PAN_STEP },
    };
    if (pan[e.key]) {
      e.preventDefault();
      setTranslate((t) => ({ x: t.x + pan[e.key].x, y: t.y + pan[e.key].y }));
    } else if (e.key === '+' || e.key === '=') {
      zoomIn();
    } else if (e.key === '-' || e.key === '_') {
      zoomOut();
    } else if (e.key === '0') {
      reset();
    }
  };

  const zoomIn = () =>
    setScale((s) => Math.min(MAX_SCALE, +(s + 0.1).toFixed(2)));
  const zoomOut = () =>
    setScale((s) => Math.max(MIN_SCALE, +(s - 0.1).toFixed(2)));
  const reset = () => {
    setScale(INITIAL_SCALE);
    setTranslate(INITIAL_TRANSLATE);
  };

  const btnClass =
    'w-8 h-8 bg-white border border-gray-300 rounded flex items-center justify-center hover:bg-gray-100 text-gray-700 select-none text-base font-bold shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary';

  // `lit` picks the connections to draw: the related ones when something is
  // selected (all of them otherwise), or the rest to be dimmed
  const renderBars = (lit: boolean) =>
    ports.groups.map((g) => {
      const ys = g.ys.filter(
        (_, i) =>
          !selection ||
          g.edgeKeys[i].some((key) => selection.edges.has(key)) === lit,
      );
      if (ys.length === 0) return null;
      return (
        <line
          key={`${g.id}-${g.side}`}
          x1={g.x}
          y1={Math.min(...ys)}
          x2={g.x}
          y2={Math.max(...ys)}
          stroke={OPTIONAL_EDGE_COLOR}
          strokeWidth={1.5}
        />
      );
    });

  const renderEdges = (lit: boolean) =>
    dataAndLinks.rawEdges?.map((edge, i) => {
      const src = posMap[edge.source];
      const tgt = posMap[edge.target];
      if (!src || !tgt) return null;

      const edgeKey = edgeKeyOf(edge);
      if (selection && selection.edges.has(edgeKey) !== lit) return null;
      const termY = ports.termYMap[edgeKey] ?? tgt.y;
      const color = edge.required ? REQUIRED_EDGE_COLOR : OPTIONAL_EDGE_COLOR;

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

      return (
        <g key={i}>
          <path
            d={roundedPath(corners)}
            fill="none"
            stroke={color}
            strokeWidth={
              edge.required ? REQUIRED_EDGE_WIDTH : OPTIONAL_EDGE_WIDTH
            }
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
    });

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Data dictionary graph view"
      aria-describedby={instructionsId}
      tabIndex={0}
      className="relative w-full h-full min-h-[800px] overflow-hidden bg-base-lighter focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
      onKeyDown={handleKeyDown}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={stopPanning}
      onMouseLeave={stopPanning}
      onWheel={handleWheel}
      onClick={handleBackgroundClick}
    >
      <p id={instructionsId} className="sr-only">
        Press Tab to move between nodes and Enter to select one. Use the arrow
        keys to move the graph, plus and minus to zoom, 0 to reset the view and
        Escape to clear the selection.
      </p>
      <div role="status" className="sr-only">
        {announcement}
      </div>

      <div
        role="group"
        aria-label="Graph view controls"
        className="absolute top-4 left-4 z-10 flex flex-col gap-1"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={reset} className={btnClass} title="Reset view">
          <span aria-hidden="true">⤢</span>
        </button>
        <button onClick={zoomIn} className={btnClass} title="Zoom in">
          <span aria-hidden="true">+</span>
        </button>
        <button onClick={zoomOut} className={btnClass} title="Zoom out">
          <span aria-hidden="true">−</span>
        </button>
      </div>

      <svg
        role="group"
        aria-label="Data dictionary graph"
        className="w-full h-full"
      >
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
          {/* Dimmed connections are drawn in one group, so lines laid over each
              other (shared trunks) fade together instead of piling up dark */}
          <g opacity={selection ? DIM_OPACITY : 1}>
            {selection && renderBars(false)}
            {selection && renderEdges(false)}
          </g>
          <g>
            {renderBars(true)}
            {renderEdges(true)}
          </g>

          {/* Nodes rendered on top */}
          {nodes.map((node) => {
            const color = getCategoryColor(node.category);
            const Icon = getCategoryIcon(node.category);
            const isSelected = node.id === selectedNodeId;
            const isFocused = node.id === focusedId;
            const isDimmed = !!selection && !selection.nodes.has(node.id);
            const label = node.name ?? node.id;
            // the box around a node is as wide as its label plus some space
            // after it (it stops short of the line ends, which sit LABEL_PAD
            // past the label)
            const boxWidth =
              2 * NODE_RADIUS +
              LABEL_GAP +
              label.length * CHAR_WIDTH +
              SELECTED_BOX_PAD;
            return (
              <g
                key={node.id}
                data-node-id={node.id}
                transform={`translate(${node.x},${node.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={
                  node.category
                    ? `${label}, ${snakeCaseToLabel(node.category)}`
                    : label
                }
                style={{ cursor: 'pointer', outline: 'none' }}
                onFocus={() => setFocusedId(node.id)}
                onBlur={() => setFocusedId(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  selectNode(node.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectNode(node.id, true);
                  }
                }}
              >
                {/* keyboard focus: a two-tone outline that shows on any background */}
                {isFocused ? (
                  <>
                    <rect
                      x={-NODE_RADIUS - 7}
                      y={-NODE_RADIUS - 6}
                      width={boxWidth + 6}
                      height={2 * NODE_RADIUS + 12}
                      rx={7}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={4}
                    />
                    <rect
                      x={-NODE_RADIUS - 7}
                      y={-NODE_RADIUS - 6}
                      width={boxWidth + 6}
                      height={2 * NODE_RADIUS + 12}
                      rx={7}
                      fill="none"
                      stroke={FOCUS_COLOR}
                      strokeWidth={2}
                      strokeDasharray="5 3"
                    />
                  </>
                ) : null}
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
                      container's bg-base-lighter), so lines passing behind the node
                      are cut off around it */}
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
          })}
        </g>
      </svg>

      {selectedNode ? (
        <NodePopup
          key={selectedNode.id}
          title={selectedNode.name ?? selectedNode.id}
          focusOnOpen={popupFocus}
          node={dictionary[selectedNode.id]}
          left={
            translate.x +
            scale *
              (selectedNode.x +
                (NODE_RADIUS +
                  LABEL_GAP +
                  (selectedNode.name?.length ?? 0) * CHAR_WIDTH) /
                  2)
          }
          top={translate.y + scale * (selectedNode.y + NODE_RADIUS + 8)}
          propertiesOpen={propertiesOpen}
          onToggleProperties={() => onPropertiesOpenChange(!propertiesOpen)}
          onClose={closeSelection}
        />
      ) : null}

      {selectedNode && propertiesOpen ? (
        <section
          aria-label={`${selectedNode.name ?? selectedNode.id} properties`}
          className="absolute bottom-4 right-4 top-4 z-30 flex w-2/3 max-w-4xl flex-col overflow-hidden rounded border border-solid border-base-light bg-base-max shadow-lg"
          style={{ cursor: 'default' }}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          <header className="flex items-center justify-between border-0 border-b border-solid border-base-light px-4 py-2">
            <h3 className="m-0 text-lg">
              {selectedNode.name ?? selectedNode.id}
            </h3>
            <button
              type="button"
              ref={propertiesCloseRef}
              aria-label="Close properties"
              className="cursor-pointer border-0 bg-transparent p-1"
              onClick={() => {
                onPropertiesOpenChange(false);
                focusNode(selectedNodeId);
              }}
            >
              <FaXmark aria-hidden="true" />
            </button>
          </header>
          <div className="overflow-auto p-4">
            <PropertiesTable
              properties={dictionary[selectedNode.id]?.properties ?? {}}
              required={dictionary[selectedNode.id]?.required}
              category={selectedNode.category ?? ''}
              subCategory={selectedNode.id}
              selectedProperty=""
              appendRef={noop}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
};

export default GraphView;
