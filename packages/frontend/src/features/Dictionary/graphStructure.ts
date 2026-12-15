/**
 * Structure of the dictionary graph around one selected node, following the data
 * portal's dictionary graph. An edge points from a child (source) to its parent
 * (target), so the "related" nodes of a selection are the node itself and
 * everything it reaches by following those edges, up to the root.
 */

export interface GraphEdge {
  /** the child node id */
  source: string;
  /** the parent node id */
  target: string;
}

export interface DataModelStructureEntry {
  nodeId: string;
  /** nodes that lie between this entry and the previous one */
  nodesBefore: string[];
  /** links between this entry, the nodes before it and the previous entry */
  linksBefore: GraphEdge[];
}

const MAX_ROUTES = 1000;

const uniqueEdges = (edges: GraphEdge[]): GraphEdge[] => {
  const seen = new Set<string>();
  return edges.filter((edge) => {
    const key = `${edge.source}=>${edge.target}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/** parents (targets) of every node */
const parentsOf = (edges: GraphEdge[]): Map<string, string[]> => {
  const parents = new Map<string, string[]>();
  edges.forEach(({ source, target }) => {
    if (!parents.has(source)) parents.set(source, []);
    parents.get(source)?.push(target);
  });
  return parents;
};

/** ids of every node the given node reaches through its parents, itself excluded */
const ancestorsOf = (
  id: string,
  parents: Map<string, string[]>,
): Set<string> => {
  const found = new Set<string>();
  const queue = [...(parents.get(id) ?? [])];
  while (queue.length > 0) {
    const next = queue.pop() as string;
    if (found.has(next) || next === id) continue;
    found.add(next);
    queue.push(...(parents.get(next) ?? []));
  }
  return found;
};

/**
 * The selected node and all of its ancestors up to the root: the nodes to keep
 * highlighted when a node is selected.
 */
export const getRelatedNodeIds = (
  id: string,
  edges: GraphEdge[],
): Set<string> => {
  const related = ancestorsOf(id, parentsOf(edges));
  related.add(id);
  return related;
};

/** The edges that run between related nodes */
export const getRelatedEdges = (
  related: Set<string>,
  edges: GraphEdge[],
): GraphEdge[] =>
  edges.filter(
    ({ source, target }) => related.has(source) && related.has(target),
  );

/**
 * Every route from the root down to the selected node, each as a list of node ids
 * starting at the root.
 */
export const getAllRoutes = (id: string, edges: GraphEdge[]): string[][] => {
  const parents = parentsOf(uniqueEdges(edges));
  const routes: string[][] = [];
  // the walk keeps one path, only copied when it reaches a root
  const path: string[] = [];
  const onPath = new Set<string>();
  const walk = (current: string) => {
    if (routes.length >= MAX_ROUTES) return;
    const next = (parents.get(current) ?? []).filter(
      (p) => p !== current && !onPath.has(p),
    );
    if (next.length === 0) {
      routes.push([...path, current].reverse());
      return;
    }
    path.push(current);
    onPath.add(current);
    next.forEach(walk);
    path.pop();
    onPath.delete(current);
  };
  walk(id);
  return routes;
};

/**
 * The nodes every route from the root to the selected node passes through, with a
 * summary (nodes and links) of what lies between each two of them. For a node that
 * is linked straight to its parents this is just the chain of ancestors, and where
 * routes branch the branching nodes are summarised as "N nodes with M links".
 */
export const getDataModelStructure = (
  id: string,
  edges: GraphEdge[],
): DataModelStructureEntry[] => {
  const all = uniqueEdges(edges);
  const related = getRelatedNodeIds(id, all);
  const inside = getRelatedEdges(related, all);
  const parents = parentsOf(inside);
  const ancestors = new Map<string, Set<string>>();
  related.forEach((node) => ancestors.set(node, ancestorsOf(node, parents)));

  const relatedList = [...related];
  const roots = new Set(relatedList.filter((node) => !parents.has(node)));

  // a node is critical when removing it cuts the selected node off from the roots
  const reachesRootWithout = (skipped: string) => {
    const seen = new Set<string>([id]);
    const queue = [id];
    while (queue.length > 0) {
      const current = queue.pop() as string;
      if (current !== id && roots.has(current)) return true;
      (parents.get(current) ?? []).forEach((parent) => {
        if (parent !== skipped && !seen.has(parent)) {
          seen.add(parent);
          queue.push(parent);
        }
      });
    }
    return roots.has(id) && id !== skipped;
  };
  const critical = relatedList
    .filter((node) => node === id || !reachesRootWithout(node))
    // closer to the root means fewer ancestors
    .sort(
      (a, b) =>
        (ancestors.get(a)?.size ?? 0) - (ancestors.get(b)?.size ?? 0) ||
        a.localeCompare(b),
    );

  return critical.map((nodeId, i) => {
    if (i === 0) return { nodeId, nodesBefore: [], linksBefore: [] };
    const above = critical[i - 1];
    const between = relatedList.filter(
      (node) =>
        node !== above &&
        node !== nodeId &&
        ancestors.get(nodeId)?.has(node) &&
        ancestors.get(node)?.has(above),
    );
    const members = new Set([above, nodeId, ...between]);
    const linksBefore = inside.filter(
      ({ source, target }) =>
        members.has(source) &&
        members.has(target) &&
        source !== above &&
        target !== nodeId,
    );
    return { nodeId, nodesBefore: between, linksBefore };
  });
};
