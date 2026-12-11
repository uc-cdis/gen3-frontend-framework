import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { GEN3_SUBMISSION_API } from '@gen3/core';

export type TemplateFormat = 'tsv' | 'json';

/** Nodes that have no submission template */
export const NODES_WITHOUT_TEMPLATES = ['program', 'project'];

export const templateUrl = (nodeId: string, format: TemplateFormat) =>
  `${GEN3_SUBMISSION_API}/template/${encodeURIComponent(nodeId)}?format=${format}`;

/** The nodes of a selection that have a template to download */
export const getTemplateNodeIds = (nodeIds: string[]): string[] =>
  nodeIds.filter((id) => !NODES_WITHOUT_TEMPLATES.includes(id));

/** The readme saved next to the templates: the order they must be submitted in */
export const templatesReadme = (
  format: TemplateFormat,
  routes: string[][],
  nodeName: string,
  dictionaryVersion: string,
  date: Date = new Date(),
) =>
  [
    `The following ${format.toUpperCase()} templates were downloaded on ${date.toLocaleDateString()} ${date.toLocaleTimeString()}.`,
    `The following are all possible paths from the "Project" node to "${nodeName}" using data dictionary version ${dictionaryVersion}.`,
    `The downloaded ${format.toUpperCase()} files need to be submitted in the order shown in the chosen path(s) below:`,
    ...routes.map(
      (route, index) => `${index + 1}. ${getTemplateNodeIds(route).join(',')}`,
    ),
  ].join('\n');

interface DownloadTemplatesParams {
  format: TemplateFormat;
  /** every node of the selection */
  nodeIds: string[];
  /** every route from the root to the selected node */
  routes: string[][];
  nodeName: string;
  dictionaryVersion?: string;
}

/**
 * Downloads the submission template of every node in the selection (except the
 * program and project) as one zip file, with a readme giving the submission order.
 */
export const downloadTemplates = async ({
  format,
  nodeIds,
  routes,
  nodeName,
  dictionaryVersion = 'Unknown',
}: DownloadTemplatesParams): Promise<void> => {
  const zip = new JSZip();
  await Promise.all(
    getTemplateNodeIds(nodeIds).map(async (nodeId) => {
      const response = await fetch(templateUrl(nodeId, format), {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(`cannot download template for node "${nodeId}"`);
      }
      zip.file(`${nodeId}-template.${format}`, await response.text());
    }),
  );
  zip.file(
    'README.txt',
    templatesReadme(format, routes, nodeName, dictionaryVersion),
  );
  saveAs(await zip.generateAsync({ type: 'blob' }), `templates-${format}.zip`);
};
