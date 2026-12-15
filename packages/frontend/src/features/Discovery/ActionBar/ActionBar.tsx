import type { ComponentType, ReactElement } from 'react';
import { Fragment } from 'react';
import { Loader, Text } from '@mantine/core';
import { DataLibraryStoreMode } from '@gen3/core';
import type {
  DiscoveryIndexConfig,
  DiscoveryItemDataHook,
  DiscoveryItemsDataHook,
  ExportFromDiscoveryActions,
  ExportSelectionActionButton,
} from '../types';
import type { ExportActionButtonProps } from './types';
import DownloadManifestButton from './DownloadManifestButton';
import AddToDataLibrary from './AddToDataLibrary';
import ExportToWorkspaceButton from './ExportToWorkspaceButton';
import DownloadAllAsZipButton from './DownloadAsZipButton';
import { LoginGate } from '../../../components/Login/LoginGate';
import ErrorCard from '../../../components/MessageCards/ErrorCard';
import { useSelectedResourcesWithItemData } from './useSelectedResourcesWithItemData';

type ActionButtonType = ExportSelectionActionButton['type'];

/**
 * The button component used for each type of action button.
 * Types without an entry (e.g. 'download', 'link') are not rendered by the ActionBar.
 */
export const ACTION_BUTTONS: Partial<
  Record<ActionButtonType, ComponentType<ExportActionButtonProps<any, any>>>
> = {
  manifest: DownloadManifestButton,
  addToDataLibrary: AddToDataLibrary,
  exportToWorkspace: ExportToWorkspaceButton,
  zip: DownloadAllAsZipButton,
};

export interface ActionBarProps extends Pick<
  ExportFromDiscoveryActions,
  | 'buttons'
  | 'exportDataFields'
  | 'verifyExternalLogins'
  | 'dataLibraryStoreMode'
> {
  selectedResources: Array<Record<string, unknown>>;
  /** field holding the guid of a selected resource; needed with an item loader */
  uidField?: string;
  /**
   * Item loader configured for the index. When set, it is run for each selected
   * resource and the actions get the full item data.
   */
  itemLoader?: DiscoveryItemDataHook;
  /**
   * Plural version of the item loader, preferred over itemLoader: loads all
   * the selected items in one query. Must not change during the life of the bar.
   */
  itemsLoader?: DiscoveryItemsDataHook;
  discoveryConfig?: DiscoveryIndexConfig;
}

const ActionBar = ({
  buttons,
  selectedResources,
  exportDataFields,
  verifyExternalLogins,
  dataLibraryStoreMode = DataLibraryStoreMode.ApiOnly,
  uidField = '',
  itemLoader,
  itemsLoader,
  discoveryConfig,
}: ActionBarProps): ReactElement => {
  const selectedCount = selectedResources.length;
  const { resources, isLoading, failedIds, loaders } =
    useSelectedResourcesWithItemData({
      selectedResources,
      uidField,
      useItemData: uidField ? itemLoader : undefined,
      useItemsData: uidField ? itemsLoader : undefined,
      discoveryConfig,
    });

  return (
    <div className="w-full">
      {loaders}
      <div
        role="toolbar"
        aria-label="Export actions"
        className="flex items-center justify-end py-1 px-2 mb-1 w-full gap-x-1.5"
      >
        <Text fw={600} aria-live="polite">
          {selectedCount === 0
            ? 'No resources selected'
            : `${selectedCount} selected`}
        </Text>
        {isLoading ? (
          <output className="flex items-center gap-x-1.5 text-sm">
            <Loader size="xs" />
            <span>Loading study details…</span>
          </output>
        ) : null}
        {/* the actions are disabled until the study details are loaded */}
        <fieldset
          disabled={isLoading}
          className="flex items-center gap-x-1.5 m-0 p-0 border-0 min-w-0"
        >
          {buttons.map((buttonConfig, index) => {
            const ActionButton = ACTION_BUTTONS[buttonConfig.type];
            if (!ActionButton) {
              console.warn(
                `ActionBar: unsupported action button type "${buttonConfig.type}"`,
              );
              return null;
            }

            // the index keeps the key unique when buttons of the same type are repeated
            const key = `${buttonConfig.type}-${index}`;
            const button = (
              <ActionButton
                buttonConfig={buttonConfig}
                selectedResources={resources}
                exportDataFields={exportDataFields}
                verifyExternalLogins={verifyExternalLogins}
                dataLibraryStoreMode={dataLibraryStoreMode}
              />
            );

            return buttonConfig.enableRedirectToLogin ? (
              <LoginGate key={key} loginLabel={buttonConfig.label}>
                {button}
              </LoginGate>
            ) : (
              <Fragment key={key}>{button}</Fragment>
            );
          })}
        </fieldset>
      </div>
      {failedIds.length > 0 ? (
        <ErrorCard
          message={`Details could not be loaded for ${failedIds.length} of the selected studies. Exports may be missing data for them.`}
        />
      ) : null}
    </div>
  );
};

export default ActionBar;
