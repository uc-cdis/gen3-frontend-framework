import type {
  DataDictionary,
  DDLink,
  DDLinkWithSubgroup,
  DictionaryEntry,
} from './types';

interface linkProps
  extends DDLink, Partial<Omit<DDLinkWithSubgroup, 'required'>> {}

interface nodeLinkListProps extends linkProps {
  source: nodesDictionaryEntry;
  target: nodesDictionaryEntry;
  exists?: number;
}

interface nodeExtendedPropsLinksRequiered extends nodesDictionaryEntry {
  links: linkProps[];
}
interface nodesDictionaryEntry extends DictionaryEntry {
  name?: string;
  count: number;
}
interface nodesDataDictionary {
  [x: string]: nodesDictionaryEntry;
}
interface createNodesAndEdgesProps {
  dictionary: DataDictionary;
  counts_search?: { [key: string]: number };
  links_search?: { [key: string]: number };
}

interface nameEdgesInProps {
  [key: string]: nodeLinkListProps[] | undefined;
}

/** the ids of a node and all of its descendants, for every node */
type Hierarchy = Map<string, Set<string>>;

/**
 * Get subgroup links from link
 * @param {object} link - array of links
 * @param {object} nameToNode - key (node name) value (node object) map
 * @param {string} sourceId - source id for subgroup links
 * This function traverse links recursively and return all nested subgroup lnks
 */
const getSubgroupLinks = (
  link: linkProps,
  nameToNode: nodesDataDictionary,
  sourceId: string,
) => {
  let subgroupLinks: nodeLinkListProps[] = [];
  if (link.subgroup) {
    link.subgroup.forEach((sgLink) => {
      const sgTempLink = sgLink as linkProps;
      if (sgTempLink.subgroup) {
        subgroupLinks = subgroupLinks.concat(
          getSubgroupLinks(sgTempLink, nameToNode, sourceId),
        );
      } else {
        subgroupLinks.push({
          source: nameToNode[sourceId],
          target: nameToNode[sgTempLink.target_type],
          exists: 1,
          ...sgTempLink,
        });
      }
    });
  }
  return subgroupLinks;
};

/**
 * Given a data dictionary that defines a set of nodes
 *    and edges, returns the nodes and edges in correct format
 *
 * @method createNodesAndEdges
 * @param props: Object (normally taken from redux state) that includes dictionary
 *    property defining the dictionary as well as other optional properties
 *    such as counts_search and links_search (created by getCounts) with
 *    information about the number of each type (node) and link (between
 *    nodes with a link's source and target types) that actually
 *    exist in the data
 * @param createAll: Include all nodes and edges or only those that are populated in
 *    counts_search and links_search
 * @param nodesToHide: Array of nodes to hide from graph
 * @returns { nodes, edges } Object containing nodes and edges
 */
export function createNodesAndEdges(
  props: createNodesAndEdgesProps,
  createAll: boolean,
  nodesToHide = ['program'],
) {
  const { dictionary } = props;
  const nodes: nodesDictionaryEntry[] = Object.keys(dictionary)
    .filter(
      (key) =>
        !key.startsWith('_') &&
        dictionary[key].type === 'object' &&
        dictionary[key].category !== 'internal' &&
        !nodesToHide.includes(key),
    )
    .map((key) => {
      let count = 0;
      if (props.counts_search) {
        count = props.counts_search[`_${key}_count`];
      }
      return {
        name: dictionary[key].title,
        count,
        ...dictionary[key],
      };
    })
    .filter((node) => createAll || node.count !== 0);

  const nameToNode = nodes.reduce(
    (db: nodesDataDictionary, node: nodesDictionaryEntry) => {
      db[node.id] = node;
      return db;
    },
    {},
  );

  const hideDb = nodesToHide.reduce((db: { [key: string]: boolean }, name) => {
    db[name] = true;
    return db;
  }, {});

  const edges = nodes
    .filter(
      (node): node is nodeExtendedPropsLinksRequiered =>
        node.links !== undefined && node.links.length > 0,
    )
    .reduce(
      // add each node's links to the edge list
      (list: nodeLinkListProps[], node) => {
        const newLinks = node.links.map((link) => ({
          source: node,
          target: nameToNode[link.target_type],
          exists: 1,
          ...link,
        }));
        return list.concat(newLinks);
      },
      [],
    )
    .reduce(
      // add link subgroups to the edge list
      (list: nodeLinkListProps[], link) => {
        let result = list;
        if (link.target_type in nameToNode) {
          // "subgroup" link entries in dictionary are not links themselves ...
          result.push(link);
        }
        if (link.subgroup) {
          const sgLinks = getSubgroupLinks(link, nameToNode, link.source.id);
          result = result.concat(sgLinks);
        }
        return result;
      },
      [],
    )
    .filter(
      // target type exist and is not in hide list
      (link) => link.target_type in nameToNode && !(link.target_type in hideDb),
    )
    .map((link) => {
      // decorate each link with its "exists" count if available
      //  (number of instances of link between source and target types in the data)
      const res = link;
      res.exists = props.links_search
        ? props.links_search[
            `${res.source.id}_${res.name}_to_${res.target.id}_link`
          ]
        : 0;
      return res;
    })
    .filter(
      // filter out if no instances of this link exists and createAll is not specified
      (link) => createAll || link.exists || link.exists === undefined,
    );
  return {
    nodes,
    edges,
  };
}

/**
 * Find the root of the given graph (no edges out)
 * @method findRoot
 * @param nodes
 * @param edges
 * @return {string} rootName or null if no root
 */
export function findRoot(
  nodes: nodesDictionaryEntry[],
  edges: nodeLinkListProps[],
) {
  const couldBeRoot = edges.reduce(
    (db, edge) => {
      // At some point the d3 force layout converts
      //   edge.source and edge.target into node references ...
      const sourceName =
        typeof edge.source === 'object' ? edge.source.id : edge.source;
      if (db[sourceName]) {
        db[sourceName] = false;
      }
      return db;
    },
    // initialize emptyDb - any node could be the root
    nodes.reduce((emptyDb: { [key: string]: boolean }, node) => {
      const res = emptyDb;
      res[node.id] = true;
      return res;
    }, {}),
  );
  const rootNode = nodes.find((n) => couldBeRoot[n.id]);
  return rootNode ? rootNode.id : null;
}

/**
 * Recursive helper function for getTreeHierarchy
 * Returns the hierarchy of the tree in the form of a map
 * Each (key, value) consists of (node, node's descendants including the node itself)
 * @method getTreeHierarchyHelper
 * @param root
 * @param name2EdgesIn
 * @param hierarchy
 * @return {map}
 */
function getTreeHierarchyHelper(
  node: string,
  name2EdgesIn: nameEdgesInProps,
  hierarchy: Hierarchy,
) {
  const descendants = new Set<string>();
  descendants.add(node);
  hierarchy.set(node, descendants);
  (name2EdgesIn[node] ?? []).forEach((edge) => {
    const sourceName =
      typeof edge.source === 'object' ? edge.source.id : edge.source;
    if (!hierarchy.get(sourceName)) {
      // don't want to visit node again
      hierarchy = getTreeHierarchyHelper(sourceName, name2EdgesIn, hierarchy);
      descendants.add(sourceName);
      hierarchy.get(sourceName)?.forEach((n) => {
        descendants.add(n);
      });
    }
  });
  hierarchy.set(node, descendants);
  return hierarchy;
}

/**
 * Returns the hierarchy of the tree in the form of a map
 * Each (key, value) consists of (node, node's descendants including the node itself)
 * @method getTreeHierarchy
 * @param root
 * @param name2EdgesIn
 * @return {map}
 */
export function getTreeHierarchy(root: string, name2EdgesIn: nameEdgesInProps) {
  return getTreeHierarchyHelper(root, name2EdgesIn, new Map());
}

/**
 * Arrange nodes in dictionary graph breadth first, and build level database.
 * If a node links to multiple parents, then place it under the highest parent ...
 * Exported for testing.
 *
 * @param {Array} nodes
 * @param {Array} edges
 * @return { nodesBreadthFirst, treeLevel2Names, name2Level } where
 *          nodesBreadthFirst is array of node names, and
 *          treeLevel2Names is an array of arrays of node names,
 *          and name2Level is a mapping of node name to level
 */
export function nodesBreadthFirst(
  nodes: nodesDictionaryEntry[],
  edges: nodeLinkListProps[],
) {
  const result: {
    bfOrder: string[];
    treeLevel2Names: Array<string[]>;
    name2Level: { [key: string]: number };
  } = {
    bfOrder: [],
    treeLevel2Names: [],
    name2Level: {},
  };

  // mapping of node name to edges that point into that node
  const name2EdgesIn = edges.reduce(
    (db: nameEdgesInProps, edge: nodeLinkListProps) => {
      // At some point the d3 force layout converts edge.source
      //   and edge.target into node references ...
      const targetName =
        typeof edge.target === 'object' ? edge.target.id : edge.target;
      if (db[targetName]) {
        db[targetName].push(edge);
      } else {
        console.error(`Edge points to unknown node: ${targetName}`);
      }
      return db;
    },
    // initialize emptyDb - include nodes that have no incoming edges (leaves)
    nodes.reduce(
      (emptyDb: { [key: string]: [] }, node: nodesDictionaryEntry) => {
        const res = emptyDb;
        res[node.id] = [];
        return res;
      },
      {},
    ),
  );

  // root node has no edges coming out of it, just edges coming in
  const root = findRoot(nodes, edges);
  if (!root) {
    return result;
  }

  const processedNodes = new Set(); // account for nodes that link to multiple other nodes
  let queue = [];
  queue.push({ query: root, level: 0 });

  // just 2b safe - could be user gives us a graph without a 'project'
  if (!name2EdgesIn[root]) {
    name2EdgesIn[root] = [];
  }

  const name2ActualLvl: { [key: string]: number | undefined } = {};
  const hierarchy = getTreeHierarchy(root, name2EdgesIn);
  // Run through this once to determine the actual level of each node
  for (let head = 0; head < queue.length; head += 1) {
    const { query, level } = queue[head]; // breadth first
    // set to topmost level if multiple
    if (name2ActualLvl[query] === undefined) {
      name2ActualLvl[query] = level;
    }
    (name2EdgesIn[query] ?? []).forEach((edge) => {
      // At some point the d3 force layout converts edge.source
      //   and edge.target into node references ...
      const sourceName =
        typeof edge.source === 'object' ? edge.source.id : edge.source;
      if (name2EdgesIn[sourceName]) {
        const isAncestor = hierarchy.get(sourceName)?.has(query);
        // only push node if it is not an ancestor of the current node, or else --> cycle
        if (!isAncestor) {
          queue.push({ query: sourceName, level: level + 1 });
        }
      } else {
      }
    });
  }

  // Reset and run for real
  queue = [];
  queue.push({ query: root, level: 0 });

  // queue.shift is O(n), so just keep pushing, and move the head
  for (let head = 0; head < queue.length; head += 1) {
    const { query, level } = queue[head]; // breadth first
    result.bfOrder.push(query);
    processedNodes.add(query);
    if (result.treeLevel2Names.length <= level) {
      result.treeLevel2Names.push([]);
    }
    result.treeLevel2Names[level].push(query);
    result.name2Level[query] = level;
    (name2EdgesIn[query] ?? []).forEach((edge) => {
      // At some point the d3 force layout converts edge.source
      //   and edge.target into node references ...
      const sourceName =
        typeof edge.source === 'object' ? edge.source.id : edge.source;
      if (name2EdgesIn[sourceName]) {
        if (
          !processedNodes.has(sourceName) &&
          name2ActualLvl[sourceName] === level + 1
        ) {
          //
          // edge source has not yet been processed via another link from the source
          // to a node higher in the graph
          //
          processedNodes.add(sourceName); // don't double-queue a node
          queue.push({ query: sourceName, level: level + 1 });
        }
      } else {
      }
    });
  }
  return result;
}

/**
 * No column except the first may hold a single node. A node that is alone in its column
 * is moved to the column left of the column(s) it links to (left of its leftmost
 * link target), joining whatever is already there. Columns left empty are removed.
 *
 * A lone node that cannot move left (it would land in the first column, or it has no
 * links to a placed node) stays where it is.
 *
 * @param treeLevel2Names columns of node ids, first column is the root
 * @param edges edges of the graph (source links to target)
 * @return new array of columns, the input is not modified
 */
export function mergeLoneColumns(
  treeLevel2Names: string[][],
  edges: nodeLinkListProps[],
): string[][] {
  const columns = treeLevel2Names.map((column) => [...column]);

  const targetsOf = edges.reduce((db: { [key: string]: string[] }, edge) => {
    const sourceId =
      typeof edge.source === 'object' ? edge.source.id : edge.source;
    const targetId =
      typeof edge.target === 'object' ? edge.target.id : edge.target;
    (db[sourceId] ??= []).push(targetId);
    return db;
  }, {});

  // every successful move empties a column, so this always terminates
  let moved = true;
  while (moved) {
    moved = false;
    const columnOf: { [key: string]: number | undefined } = {};
    columns.forEach((column, index) =>
      column.forEach((id) => {
        columnOf[id] = index;
      }),
    );

    for (let index = 1; index < columns.length; index += 1) {
      if (columns[index].length !== 1) continue;
      const id = columns[index][0];
      const targetColumns = (targetsOf[id] ?? [])
        .map((targetId) => columnOf[targetId])
        .filter(
          (column): column is number =>
            column !== undefined && column !== index,
        );
      if (targetColumns.length === 0) continue;

      // left of the leftmost target, but never into the first column
      const destination = Math.max(1, Math.min(...targetColumns) - 1);
      if (destination === index) continue;

      columns[destination].push(id);
      columns.splice(index, 1);
      moved = true;
      break; // column indexes changed, start over
    }
  }
  return columns;
}

// Share of a node's links that must lead to its own column or the right for it to
// count as a hub
const HUB_SHARE = 0.75;

/**
 * Move the nodes that do not sit where a dictionary reader expects them:
 *
 * 1. Hubs: a node with most (at least HUB_SHARE) of its links to its own column or to
 *    columns on its right (such as an annotation that links to nodes all over the
 *    graph) goes in the column left of its leftmost link.
 * 2. Leaves: a node that nothing links to (not counting the hubs) goes in the last
 *    column, so the last column holds the files and records at the end of the graph.
 *
 * Columns left empty are removed and lone columns merged as in mergeLoneColumns.
 *
 * @param treeLevel2Names columns of node ids, first column is the root
 * @param edges edges of the graph (source links to target)
 * @return new array of columns, or the input itself when the arrangement would
 *   leave a column holding a single node
 */
export function arrangeColumns(
  treeLevel2Names: string[][],
  edges: nodeLinkListProps[],
): string[][] {
  if (treeLevel2Names.length < 3) return treeLevel2Names;
  const columns = treeLevel2Names.map((column) => [...column]);
  const last = columns.length - 1;

  const idOf = (node: nodeLinkListProps['source']) =>
    typeof node === 'object' ? node.id : node;
  const columnOf: Record<string, number | undefined> = {};
  columns.forEach((column, c) =>
    column.forEach((id) => {
      columnOf[id] = c;
    }),
  );
  const targetsOf: Record<string, string[]> = {};
  const hasChild = new Set<string>();
  edges.forEach((edge) => {
    const source = idOf(edge.source);
    const target = idOf(edge.target);
    if (columnOf[source] === undefined || columnOf[target] === undefined)
      return;
    (targetsOf[source] ??= []).push(target);
    hasChild.add(target);
  });

  // 1. hubs
  const moves: Record<string, number | undefined> = {};
  const hubs = new Set<string>();
  Object.entries(targetsOf).forEach(([id, targets]) => {
    const own = columnOf[id];
    if (own === undefined || own === 0) return;
    const right = targets.filter((t) => (columnOf[t] ?? -1) >= own).length;
    if (right < HUB_SHARE * targets.length) return;
    const destination = Math.max(
      1,
      Math.min(...targets.map((t) => columnOf[t] ?? Infinity)) - 1,
    );
    if (destination < own) {
      moves[id] = destination;
      hubs.add(id);
    }
  });

  // 2. leaves, once the hubs no longer count as children
  const hasRealChild = new Set<string>();
  Object.entries(targetsOf).forEach(([id, targets]) => {
    if (hubs.has(id)) return;
    targets.forEach((t) => hasRealChild.add(t));
  });
  columns.forEach((column, c) =>
    column.forEach((id) => {
      if (c > 0 && c < last && !hubs.has(id) && !hasRealChild.has(id)) {
        moves[id] = last;
      }
    }),
  );

  const arranged = columns.map((column, c) =>
    column.filter((id) => moves[id] === undefined || moves[id] === c),
  );
  Object.entries(moves).forEach(([id, destination]) => {
    if (destination !== undefined && destination !== columnOf[id]) {
      arranged[destination].push(id);
    }
  });
  const result = mergeLoneColumns(
    arranged.filter((column, c) => c === 0 || column.length > 0),
    edges,
  );
  // a lone column that cannot be merged (such as one holding only the project)
  // breaks the layout rule, so keep the columns as they were
  const lone = result.some((column, c) => c > 0 && column.length === 1);
  return lone ? treeLevel2Names : result;
}

// ─── Layout optimisation ───────────────────────────────────────────────────
// Nodes are handled as numbers (indexes) here so the cost can be recomputed
// thousands of times quickly.

interface LayoutProblem {
  ids: string[];
  /** [source index, target index] pairs, unique, between placed nodes only */
  edges: Array<[number, number]>;
}

const buildProblem = (
  columns: string[][],
  edges: nodeLinkListProps[],
): { problem: LayoutProblem; layout: number[][] } => {
  const ids = columns.flat();
  const index = new Map(ids.map((id, i) => [id, i]));
  const seen = new Set<string>();
  const pairs: Array<[number, number]> = [];
  edges.forEach((edge) => {
    const source = index.get(
      typeof edge.source === 'object' ? edge.source.id : edge.source,
    );
    const target = index.get(
      typeof edge.target === 'object' ? edge.target.id : edge.target,
    );
    if (source === undefined || target === undefined) return;
    const key = `${source}:${target}`;
    if (!seen.has(key)) {
      seen.add(key);
      pairs.push([source, target]);
    }
  });
  return {
    problem: { ids, edges: pairs },
    layout: columns.map((column) => column.map((id) => index.get(id) ?? -1)),
  };
};

const orientation = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));

/**
 * Rows of the nodes, as a waterfall: every column starts on the row below the end
 * of the column to its left, so no two columns share a row. Lines running to the
 * right along a node's row then never meet another column's nodes. Matches
 * placeNodesOnGraph.
 */
const rowsOf = (layout: number[][], count: number) => {
  const row = new Float64Array(count);
  let start = 0;
  layout.forEach((column) => {
    column.forEach((node, rank) => {
      row[node] = start + rank;
    });
    start += column.length;
  });
  return row;
};

interface LayoutMeasure {
  crossings: number;
  /** total vertical distance of all edges, in rows */
  length: number;
  /** edges whose source is left of their target */
  against: number;
  /** edges inside one column, drawn as loops out to the right of the column */
  loops: number;
  /**
   * Nodes by which the last column falls short of the biggest earlier column (the
   * last column should hold the most nodes)
   */
  lastColumnShortfall: number;
  /** columns after the first that hold a single node */
  lone: number;
}

const measureLayout = (
  problem: LayoutProblem,
  layout: number[][],
): LayoutMeasure => {
  const count = problem.ids.length;
  const col = new Float64Array(count);
  layout.forEach((column, c) => column.forEach((node) => (col[node] = c)));
  const row = rowsOf(layout, count);

  const m = problem.edges.length;
  const x1 = new Float64Array(m);
  const y1 = new Float64Array(m);
  const x2 = new Float64Array(m);
  const y2 = new Float64Array(m);
  let length = 0;
  let against = 0;
  let loops = 0;
  problem.edges.forEach(([s, t], e) => {
    // edges inside one column loop out to the right of it
    const sameColumn = col[s] === col[t];
    x1[e] = col[s] + (sameColumn ? 0.3 : 0);
    x2[e] = col[t] + (sameColumn ? 0.3 : 0);
    y1[e] = row[s];
    y2[e] = row[t];
    length += Math.abs(row[s] - row[t]);
    if (col[s] < col[t]) against += 1;
    if (col[s] === col[t]) loops += 1;
  });

  let crossings = 0;
  for (let i = 0; i < m; i += 1) {
    const [s1, t1] = problem.edges[i];
    for (let j = i + 1; j < m; j += 1) {
      const [s2, t2] = problem.edges[j];
      // edges that share a node never cross
      if (s1 === s2 || s1 === t2 || t1 === s2 || t1 === t2) continue;
      const o1 = orientation(x1[i], y1[i], x2[i], y2[i], x1[j], y1[j]);
      const o2 = orientation(x1[i], y1[i], x2[i], y2[i], x2[j], y2[j]);
      if (o1 === 0 || o2 === 0 || o1 === o2) continue;
      const o3 = orientation(x1[j], y1[j], x2[j], y2[j], x1[i], y1[i]);
      const o4 = orientation(x1[j], y1[j], x2[j], y2[j], x2[i], y2[i]);
      if (o3 !== 0 && o4 !== 0 && o3 !== o4) crossings += 1;
    }
  }

  const lone = layout.filter(
    (column, c) => c > 0 && column.length === 1,
  ).length;
  const sizes = layout.map((column) => column.length);
  const lastSize = sizes[sizes.length - 1] ?? 0;
  const biggestEarlier = Math.max(0, ...sizes.slice(1, -1));
  const lastColumnShortfall = Math.max(0, biggestEarlier - lastSize);

  return {
    crossings,
    length,
    against,
    loops,
    lastColumnShortfall,
    lone,
  };
};

/**
 * Count crossings between edges, drawing each edge as a straight line from
 * (column, row) of its source to that of its target. Edges inside a single column are
 * treated as a vertical line just right of the column, which is where they are
 * drawn. Edges that share a node never count as crossing.
 *
 * @param columns columns of node ids
 * @param edges edges of the graph
 */
export function countCrossings(
  columns: string[][],
  edges: nodeLinkListProps[],
): number {
  const { problem, layout } = buildProblem(columns, edges);
  return measureLayout(problem, layout).crossings;
}

// Crossings dominate; the other terms break ties and steer the layout
const LENGTH_WEIGHT = 0.01; // shorter lines
const AGAINST_WEIGHT = 4; // children to the right of their parents is the norm
const LOOP_WEIGHT = 0.6; // a line between two nodes of one column loops out to the side
const LAST_COLUMN_WEIGHT = 5; // the last column should hold the most nodes
const LONE_COLUMN_WEIGHT = 1000; // a column should not hold a single node
// Upper bound on layouts tried, keeps big dictionaries fast
const MAX_LAYOUT_EVALUATIONS = 15000;

const layoutCost = (problem: LayoutProblem, layout: number[][]) => {
  const { crossings, length, against, loops, lastColumnShortfall, lone } =
    measureLayout(problem, layout);
  return (
    crossings +
    LOOP_WEIGHT * loops +
    LENGTH_WEIGHT * length +
    AGAINST_WEIGHT * against +
    LAST_COLUMN_WEIGHT * lastColumnShortfall +
    LONE_COLUMN_WEIGHT * lone
  );
};

// A node may end up at most this many columns from where it started, so the layout
// keeps the shape of the dictionary instead of collapsing into a few tall columns
const MAX_COLUMN_SHIFT = 2;

export interface ReduceCrossingsOptions {
  /** also try moving nodes to other columns (default true) */
  moveBetweenColumns?: boolean;
}

const BARYCENTER_SWEEPS = 12;

const searchLayout = (
  problem: LayoutProblem,
  start: number[][],
  moveBetweenColumns: boolean,
): { layout: number[][]; cost: number } => {
  const clone = (layout: number[][]) => layout.map((column) => [...column]);

  const startColumn: number[] = [];
  start.forEach((column, c) =>
    column.forEach((node) => {
      startColumn[node] = c;
    }),
  );
  const mayMoveTo = (node: number, column: number) =>
    Math.abs(startColumn[node] - column) <= MAX_COLUMN_SHIFT;

  let best = clone(start);
  let bestCost = layoutCost(problem, best);
  let evaluations = 0;
  const tryLayout = (candidate: number[][]) => {
    evaluations += 1;
    const cost = layoutCost(problem, candidate);
    if (cost < bestCost - 1e-9) {
      bestCost = cost;
      best = candidate;
      return true;
    }
    return false;
  };

  const neighboursOf: number[][] = problem.ids.map(() => []);
  problem.edges.forEach(([s, t]) => {
    neighboursOf[s].push(t);
    neighboursOf[t].push(s);
  });

  // 1. barycenter sweeps, keeping the best layout seen
  const current = clone(start);
  for (let sweep = 0; sweep < BARYCENTER_SWEEPS; sweep += 1) {
    const order = current.map((_, i) => i).slice(1);
    if (sweep % 2 === 1) order.reverse();
    order.forEach((c) => {
      const row = rowsOf(current, problem.ids.length);
      current[c] = current[c]
        .map((node, rank) => {
          const near = neighboursOf[node];
          const value = near.length
            ? near.reduce((sum, n) => sum + row[n], 0) / near.length
            : row[node];
          return { node, rank, value };
        })
        .sort((a, b) => a.value - b.value || a.rank - b.rank)
        .map(({ node }) => node);
    });
    tryLayout(clone(current));
  }

  // 2. local search
  let improved = true;
  while (improved && evaluations < MAX_LAYOUT_EVALUATIONS) {
    improved = false;

    // move a node within its column
    for (let c = 1; c < best.length; c += 1) {
      for (let from = 0; from < best[c].length; from += 1) {
        for (let to = 0; to < best[c].length; to += 1) {
          if (to === from || evaluations >= MAX_LAYOUT_EVALUATIONS) continue;
          const candidate = clone(best);
          const [moved] = candidate[c].splice(from, 1);
          candidate[c].splice(to, 0, moved);
          if (tryLayout(candidate)) improved = true;
        }
      }
    }
    if (!moveBetweenColumns) continue;

    // move a node to another column
    for (let c = 1; c < best.length; c += 1) {
      for (let from = 0; from < best[c].length; from += 1) {
        for (let target = 1; target < best.length; target += 1) {
          if (target === c) continue;
          // a column is never emptied (checked below), and the cost makes leaving a
          // lone column behind a very bad move
          if (from >= best[c].length) continue;
          if (!mayMoveTo(best[c][from], target)) continue;
          for (let to = 0; to <= best[target].length; to += 1) {
            if (evaluations >= MAX_LAYOUT_EVALUATIONS) break;
            const candidate = clone(best);
            const [moved] = candidate[c].splice(from, 1);
            if (candidate[c].length === 0) break;
            candidate[target].splice(to, 0, moved);
            if (tryLayout(candidate)) {
              improved = true;
              break;
            }
          }
        }
      }
    }

    // swap two nodes in different columns
    for (let a = 1; a < best.length; a += 1) {
      for (let b = a + 1; b < best.length; b += 1) {
        for (let i = 0; i < best[a].length; i += 1) {
          for (let j = 0; j < best[b].length; j += 1) {
            if (evaluations >= MAX_LAYOUT_EVALUATIONS) continue;
            if (!mayMoveTo(best[a][i], b) || !mayMoveTo(best[b][j], a))
              continue;
            const candidate = clone(best);
            [candidate[a][i], candidate[b][j]] = [
              candidate[b][j],
              candidate[a][i],
            ];
            if (tryLayout(candidate)) improved = true;
          }
        }
      }
    }
  }
  return { layout: best, cost: bestCost };
};

/**
 * Rearrange nodes to reduce line crossings and overlaps. The first column (the
 * root) is never touched.
 *
 * 1. Barycenter sweeps order the nodes inside each column (each node goes
 *    towards the average row of the nodes it links to).
 * 2. Local search then keeps any single change that lowers the cost: moving a
 *    node within its column, and, unless disabled, moving a node to another
 *    column or swapping two nodes in different columns. A column is never
 *    emptied and never left holding a single node, so the lone-column rule of
 *    mergeLoneColumns still holds.
 *
 * Moving nodes between columns lets the last column grow, so long lines can run
 * past the shorter columns before turning towards their node.
 *
 * @param treeLevel2Names columns of node ids
 * @param edges edges of the graph
 * @param options see ReduceCrossingsOptions
 * @return new array of columns, the input is not modified
 */
export function reduceCrossings(
  treeLevel2Names: string[][],
  edges: nodeLinkListProps[],
  { moveBetweenColumns = true }: ReduceCrossingsOptions = {},
): string[][] {
  const { problem, layout: start } = buildProblem(treeLevel2Names, edges);
  const { layout } = searchLayout(problem, start, moveBetweenColumns);
  return layout.map((column) => column.map((node) => problem.ids[node]));
}

/**
 * Positions of the nodes. Every column starts on the row below the end of the one
 * to its left (a waterfall), matching rowsOf.
 */
const placeNodesOnGraph = (
  treeLevel2Names: string[][],
  dictionary: DataDictionary,
) => {
  // wide enough for the vertical line channels between columns
  const xSpacing = 150;
  const ySpacing = 40;
  let currentX = 0;
  let rowsUsed = 0;

  const positions: {
    id: string;
    name?: string;
    category?: string;
    x: number;
    y: number;
  }[] = [];

  treeLevel2Names.forEach((level) => {
    // find longest name in level
    const longestName = level.reduce((longest, id) => {
      const nameLength = dictionary[id]?.title?.length;
      return nameLength && nameLength > longest ? nameLength : longest;
    }, 0);
    level.forEach((id) => {
      positions.push({
        id,
        name: dictionary[id].title,
        category: dictionary[id].category,
        x: currentX,
        y: ySpacing * rowsUsed,
      });
      rowsUsed += 1;
    });
    currentX += longestName * 8 + xSpacing;
  });

  return positions;
};

// Edges for drawing and selecting (source = child, target = parent)
const toGraphEdges = (edges: nodeLinkListProps[]) =>
  edges.map((e) => ({
    source: e.source.id,
    target: e.target.id,
    required: !!e.required,
  }));

export const formatDataForGraph = (dictionary: DataDictionary) => {
  const { nodes, edges } = createNodesAndEdges(
    {
      dictionary: dictionary,
    },
    true,
    [],
  );
  const nodeTree = nodesBreadthFirst(nodes, edges);

  const merged = mergeLoneColumns(nodeTree.treeLevel2Names, edges);
  const arranged = arrangeColumns(merged, edges);
  const graphData = placeNodesOnGraph(
    // nodes are only moved between columns by the search when arranging did nothing
    reduceCrossings(arranged, edges, {
      moveBetweenColumns: arranged === merged,
    }),
    dictionary,
  );

  return {
    data: graphData,
    rawEdges: toGraphEdges(edges),
  };
};
