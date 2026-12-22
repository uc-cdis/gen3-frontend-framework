import {
  ClinicalDataAnalysisPage,
  ClinicalDataAnalysisServerSideProps,
} from './pages/ClinicalDataAnalysis';

import { getNavPageLayoutPropsFromConfig } from './lib/common/staticProps';
import ContentSource from './lib/content';
import { type SessionConfiguration } from './lib/session/types';
import {
  type Fonts,
  type Gen3AppConfigData,
  type RegisteredIcons,
} from './lib/content/types';
import ErrorCard from './components/MessageCards/ErrorCard';
import { registerCohortDiscoveryApp } from './features/CohortDiscovery/registerApp';
import { registerCohortSimilarityApp } from './features/CohortSimilarity/registerApp';
import { registerCohortComparisonApp } from './features/CohortComparison/registerApp';
import { registerIGVApp } from './features/genomic/igv/registerApp';
import { registerMetadataSchemaApp } from './features/Dictionary';
import { CollapsableSidebar } from './components/CollapsableSidebar';
import { DropdownWithIcon } from './components/DropdownWithIcon/DropdownWithIcon';
import {
  ActionButton,
  DownloadButton,
  DropdownButton,
  Gen3Button,
  Gen3ButtonReverse,
  JSONObjectDownloadButton,
  UploadJSONButton,
} from './components/Buttons';

import PanelErrorBoundary from './components/PanelErrorBoundary';

import CountsValue from './components/counts/CountsValue';

import SegmentedControl from './components/SegmentedControl';

import TopBar from './features/Navigation/TopBar/TopBar';

import '@gen3/core'; // export Gen3 data UI standard pages
import Gen3Provider, {
  createCSSVariables,
  createMantineTheme,
} from './components/Providers/Gen3Provider';
import DiscoveryPage from './pages/Discovery/DiscoveryPage';
import { DiscoveryPageGetServerSideProps } from './pages/Discovery/data';

import ProjectCenterPage from './pages/ProjectCenter/ProjectCenterPage';
import { ProjectCenterPageGetServerSideProps } from './pages/ProjectCenter/data';

import QueryPage from './pages/Query/QueryPage';
import { QueryPageGetServerSideProps } from './pages/Query/data';

import LandingPage from './pages/Landing/LandingPage';
import { LandingPageGetServerSideProps } from './pages/Landing/data';

import ExplorerPage from './pages/Explorer/ExplorerPage';
import {
  ExplorerPageGetServerSideProps,
  ExplorerPageGetServerSidePropsForConfigId,
  type ExplorerPageProps,
} from './pages/Explorer';

import ColorThemePage from './pages/Theme/ColorThemePage';
import { ColorThemePageGetServerSideProps } from './pages/Theme';

import { ProfilePage, ProfilePageGetServerSideProps } from './pages/Profile';
import { LoginPage, LoginPageGetServerSideProps } from './pages/Login';

import {
  DataDictionaryPage,
  DictionaryPageGetServerSideProps,
} from './pages/DataDictionary';

import AuthzPage from './pages/admin/authz/Authz';
import { AdminAuthZPageGetServerSideProps } from './pages/admin/authz/data';

import { Custom401Page, Custom401PageGetServerSideProps } from './pages/401';
import { Custom403Page, Custom403PageGetServerSideProps } from './pages/403';

import { Custom404Page, Custom404PageGetServerSideProps } from './pages/404';
import {
  StaticConfigPage,
  StaticConfigPageGetServerSideProps,
  type StaticConfigPageProps,
  type StaticPageAccessChecker,
  type StaticConfigPageOptions,
} from './pages/StaticPage';

import SubmissionPage from './pages/Submission/SubmissionPage';
import { SubmissionPageGetServerSideProps } from './pages/Submission/data';

import WorkspacePage from './pages/Workspace/WorkspacePage';
import {
  WorkspaceNoAccessPage,
  WorkspaceRequestAccessPage,
} from './pages/Workspace/index';
import {
  WorkspaceNoAccessPageServerSideProps,
  WorkspacePageGetServerSideProps,
} from './pages/Workspace/data';

import AnalysisPage from './pages/Analysis/AnalysisPage';
import {
  AnalysisPageGetServerSideProps,
  type AnalysisPageLayoutProps,
} from './pages/Analysis';

import AnalysisEditorPage from './pages/admin/analysis/Analysis';
import { AnalysisEditorPageGetServerSideProps } from './pages/admin/analysis/data';

import AiSearchPage from './pages/AISearch/AISearchPage';
import { AISearchPageGetServerSideProps } from './pages/AISearch/data';

import NotebookLitePage from './pages/NotebookLite/NotebookLitePage';
import { NotebookLitePageGetStaticProps } from './pages/NotebookLite';

import {
  DataLibraryPage,
  DataLibraryPageGetServerSideProps,
} from './pages/DataLibrary'; // TODO Replace with AppTool plugin
import {
  CrosswalkPage,
  CrosswalkPageGetServerSideProps,
} from './pages/Crosswalk';

import {
  TabbedCohortBuilderPage,
  TabbedCohortBuilderPageGetServerSideProps,
} from './pages/TabbedCohortBuilder';

import {
  RepositoryPage,
  RepositoryPageGetServerSideProps,
} from './pages/Repository';

import {
  InfoRolloverButton,
  type InfoRolloverButtonProps,
} from './components/InfoRolloverButton';

import { TailwindConfig } from './utils/tailwindConfig';
import typographyPlugin from './vendor/tailwindcss-typography/index.js';

import sessionToken from './api/auth/sessionToken';
import sessionLogout from './api/auth/sessionLogout';
import credentialsLogin from './api/auth/credentialsLogin';
import credentialsLogout from './api/auth/credentialsLogout';
import analysisApiCohortDiscovery from './features/CohortDiscovery/api/analysisApiCohortDiscovery';
import {
  type QueryConfiguration,
  type QueryPageLayoutProps,
} from './pages/Query';

import type { AuthorizedRoutesConfig, RouteConfig } from './lib/authz/type';
import { DefaultAuthorizedRoutesConfig } from './lib/authz/type';
import {
  AuthzMappingsGate,
  useAuthzMappingsStatus,
} from './components/Providers/AuthzMappingsProvider';
import OverflowTooltippedLabel from './components/OverflowTooltippedLabel';
import type { NavigationRailItem } from './components/NavigationRail';
import NavigationRail from './components/NavigationRail';
import { ACTIVITY_CHANNEL } from './lib/session/constants';
import { useIframeActivityForwarding } from './lib/session/useIframeActivity';

import {
  registerBaseSowerActions,
  type SowerConfiguration,
} from './features/Sower';

export * from './components/Profile';
export * from './components/Login';

export * from './components/Modals';
export * from './components/MessageCards';
export * from './components/charts';
export * from './components/facets';
export * from './components/Protected';
// features
export * from './features/Navigation';
export * from './features/Discovery';
export * from './features/Dictionary';
export * from './features/Study';
export * from './features/CohortBuilder';
export * from './features/Query';
export * from './features/Workspace';
export * from './features/Analysis';
export * from './features/StaticNotebook';
export * from './features/Profile';
export * from './features/FileSummary';
export * from './utils/';
export * from './types';

export {
  ContentSource,
  type Fonts,
  type RegisteredIcons,
  type SessionConfiguration,
  type ExplorerPageProps,
  type AnalysisPageLayoutProps,
  type RouteConfig,
  type AuthorizedRoutesConfig,
  // components
  CollapsableSidebar,
  DownloadButton,
  JSONObjectDownloadButton,
  DropdownButton,
  DropdownWithIcon,
  SegmentedControl,
  Gen3Button,
  Gen3ButtonReverse,
  OverflowTooltippedLabel,
  UploadJSONButton,
  ActionButton,
  ErrorCard,
  TopBar,
  CountsValue,
  PanelErrorBoundary,
  type NavigationRailItem,
  NavigationRail,
  type InfoRolloverButtonProps,
  InfoRolloverButton,
  ACTIVITY_CHANNEL,
  useIframeActivityForwarding,
  // Pages
  type QueryConfiguration,
  type QueryPageLayoutProps,
  type Gen3AppConfigData,
  DiscoveryPage,
  DiscoveryPageGetServerSideProps,
  ProjectCenterPage,
  ProjectCenterPageGetServerSideProps,
  QueryPage,
  QueryPageGetServerSideProps,
  LandingPage,
  LandingPageGetServerSideProps,
  ColorThemePage,
  ColorThemePageGetServerSideProps,
  DataDictionaryPage,
  DictionaryPageGetServerSideProps,
  ExplorerPage,
  ExplorerPageGetServerSideProps,
  ExplorerPageGetServerSidePropsForConfigId,
  ProfilePage,
  ProfilePageGetServerSideProps,
  LoginPage,
  LoginPageGetServerSideProps,
  TailwindConfig,
  typographyPlugin,
  Gen3Provider,
  getNavPageLayoutPropsFromConfig,
  AuthzPage,
  AdminAuthZPageGetServerSideProps,
  WorkspacePage,
  WorkspacePageGetServerSideProps,
  WorkspaceNoAccessPage,
  WorkspaceNoAccessPageServerSideProps,
  WorkspaceRequestAccessPage,
  AnalysisPage,
  AnalysisPageGetServerSideProps,
  ClinicalDataAnalysisPage,
  ClinicalDataAnalysisServerSideProps,
  Custom401Page,
  Custom401PageGetServerSideProps,
  Custom403Page,
  Custom403PageGetServerSideProps,
  Custom404Page,
  Custom404PageGetServerSideProps,
  StaticConfigPage,
  StaticConfigPageGetServerSideProps,
  type StaticConfigPageProps,
  type StaticPageAccessChecker,
  type StaticConfigPageOptions,
  sessionToken,
  sessionLogout,
  credentialsLogin,
  credentialsLogout,
  // theming
  createMantineTheme,
  createCSSVariables,
  AiSearchPage,
  AISearchPageGetServerSideProps,
  CrosswalkPage,
  CrosswalkPageGetServerSideProps,
  SubmissionPage,
  SubmissionPageGetServerSideProps,
  DataLibraryPage,
  DataLibraryPageGetServerSideProps,
  NotebookLitePage,
  NotebookLitePageGetStaticProps,
  registerMetadataSchemaApp,
  AnalysisEditorPage,
  AnalysisEditorPageGetServerSideProps,
  TabbedCohortBuilderPage,
  TabbedCohortBuilderPageGetServerSideProps,
  RepositoryPage,
  RepositoryPageGetServerSideProps,
  // apps
  registerCohortDiscoveryApp,
  registerCohortSimilarityApp,
  registerCohortComparisonApp,
  registerIGVApp,
  // appApis
  analysisApiCohortDiscovery,
  // Defaults
  DefaultAuthorizedRoutesConfig,
  AuthzMappingsGate,
  useAuthzMappingsStatus,
  // Sower Actions
  registerBaseSowerActions,
  type SowerConfiguration,
};
