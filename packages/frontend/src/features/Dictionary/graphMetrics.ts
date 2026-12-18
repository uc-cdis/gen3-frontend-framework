// Sizes shared by the graph and its nodes
export const NODE_RADIUS = 10;
// Space between a node's circle and its label, and estimated label width per
// character
export const LABEL_GAP = 6;
export const CHAR_WIDTH = 8;
// Opacity of everything that is not part of the selection
export const DIM_OPACITY = 0.2;

/** Distance from a node's centre to the right end of its label */
export const labelWidth = (name?: string): number =>
  NODE_RADIUS + LABEL_GAP + (name?.length ?? 0) * CHAR_WIDTH;
