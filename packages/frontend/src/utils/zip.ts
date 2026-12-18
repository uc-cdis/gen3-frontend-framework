import type JSZip from 'jszip';
import { saveAs } from 'file-saver';

/** Saves the files added to a zip as a download called `fileName` */
export const saveZip = async (zip: JSZip, fileName: string): Promise<void> => {
  saveAs(await zip.generateAsync({ type: 'blob' }), fileName);
};
