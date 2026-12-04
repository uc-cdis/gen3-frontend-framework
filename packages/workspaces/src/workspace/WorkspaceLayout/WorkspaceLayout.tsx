import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { FocusTrap } from '@mantine/core';

import SettingsPanel from '../../workspace/WorkspaceLayout/SettingsPanel';
import WorkspaceToolbar from './WorkspaceToolbar';
import {
  useDisclosure,
  useResizeObserver,
  useWindowEvent,
} from '@mantine/hooks';
import {
  CoreState,
  selectWorkspaceFullscreen,
  selectWorkspaceTier,
  setWorkspaceFullscreen,
  useCoreDispatch,
  useCoreSelector,
} from '@gen3/core';
import { WorkspaceTier } from '../../types';
import ToolsPanel from './ToolsPanel';
import {
  FreeWorkspaceTierConfiguration,
  RemoteComputeWorkspaceTierConfiguration,
} from '../tiers/types';

// true fullscreen: cover the whole viewport, including the site header
const FULLSCREEN_STYLE =
  'fixed top-0 left-0 w-full h-full z-[100] flex flex-col bg-base-lightest';
const DEFAULT_STYLE = 'flex flex-col w-full grow';

interface WorkspaceLayoutProps {
  children: ReactNode;
  className?: string;
  /** Extra content rendered in the toolbar row, between fullscreen and Hide Tools. */
  toolbarExtra?: ReactNode;
  tierConfiguration:
    | FreeWorkspaceTierConfiguration
    | RemoteComputeWorkspaceTierConfiguration;
}

const WorkspaceLayout = ({
  children,
  tierConfiguration,
}: WorkspaceLayoutProps) => {
  const workspaceTier = useCoreSelector(
    (state: CoreState) => selectWorkspaceTier(state) as WorkspaceTier | null,
  );
  const [toolsExpanded, { set: setToolsExpanded }] = useDisclosure(true);
  const [settingsExpanded, { set: setSettingsExpanded }] = useDisclosure(true);
  const [toolbarRef, toolbarRect] = useResizeObserver<HTMLDivElement>();

  const isFullScreen = useCoreSelector((state) =>
    selectWorkspaceFullscreen(state),
  );
  const coreDispatch = useCoreDispatch();

  // leaving the workspace should never leave the page stuck in fullscreen
  useEffect(
    () => () => {
      coreDispatch(setWorkspaceFullscreen(false));
    },
    [coreDispatch],
  );

  // Escape leaves fullscreen, unless it was meant for another dialog or menu
  useWindowEvent('keydown', (event) => {
    if (!isFullScreen || event.key !== 'Escape' || event.defaultPrevented) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target?.closest?.(
        '[role="dialog"]:not([data-workspace-fullscreen]), [role="menu"], [role="listbox"]',
      )
    ) {
      return;
    }
    coreDispatch(setWorkspaceFullscreen(false));
  });

  // tell screen reader users when the mode changes (not on first render)
  const [announcement, setAnnouncement] = useState('');
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setAnnouncement(
      isFullScreen
        ? 'Fullscreen mode on. Press Escape to exit.'
        : 'Fullscreen mode off.',
    );
  }, [isFullScreen]);

  useEffect(() => {
    if (isFullScreen) {
      setToolsExpanded(false);
      setSettingsExpanded(false);
    } else {
      setToolsExpanded(true);
      setSettingsExpanded(true);
    }
  }, [isFullScreen, setSettingsExpanded, setToolsExpanded]);

  if (!workspaceTier) return null;

  return (
    // while fullscreen the workspace behaves as a modal: focus stays inside it
    <FocusTrap active={isFullScreen}>
      <div
        className={isFullScreen ? FULLSCREEN_STYLE : DEFAULT_STYLE}
        role={isFullScreen ? 'dialog' : 'region'}
        aria-modal={isFullScreen ? true : undefined}
        aria-label={isFullScreen ? 'Workspace, fullscreen' : 'Workspace'}
        data-workspace-fullscreen={isFullScreen ? '' : undefined}
      >
        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>
        <WorkspaceToolbar
          toolbarConfiguration={tierConfiguration.toolbar}
          ref={toolbarRef}
        />
        <div
          className="flex w-full nowrap"
          style={{
            height: `calc(100% - ${toolbarRect?.height ?? 0}px`,
          }}
        >
          {tierConfiguration.dataAndTools.enabled && (
            <ToolsPanel
              expanded={toolsExpanded}
              setExpanded={setToolsExpanded}
              width={tierConfiguration.dataAndTools.width}
            />
          )}
          {children}
          {tierConfiguration.settings.enabled && (
            <SettingsPanel
              showKernels={tierConfiguration.settings.showKernels}
              expanded={settingsExpanded}
              setExpanded={setSettingsExpanded}
              width={tierConfiguration.settings.width}
            />
          )}
        </div>
      </div>
    </FocusTrap>
  );
};

export default WorkspaceLayout;
