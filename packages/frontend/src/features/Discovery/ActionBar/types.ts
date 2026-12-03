import type { DataLibraryStoreMode, ExportDatasetFields } from '@gen3/core';
import type { ExportSelectionActionButton } from '../types';
import type { StylingOverride } from '../../../types';

export interface ExportActionProps<
  T extends Record<string, any> = Record<string, any>,
> {
  selectedResources: Array<T>;
  exportDataFields: ExportDatasetFields;
  verifyExternalLogins?: boolean;
  dataLibraryStoreMode?: DataLibraryStoreMode;
}

export interface ExportActionButtonProps<
  T extends Record<string, any> = Record<string, any>,
  B extends ExportSelectionActionButton = ExportSelectionActionButton,
> extends ExportActionProps<T> {
  buttonConfig: B;
  classNames?: StylingOverride;
}

export type ActionButtonFunction<
  T extends Record<string, any> = Record<string, any>,
> = (props: ExportActionProps<T>) => void;
