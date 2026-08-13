import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import PublicLayout from './components/PublicLayout';
import PublicHomePage from './pages/public/PublicHomePage';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const PublicKnowledgePage = lazy(() => import('./pages/public/PublicKnowledgePage'));
const PublicKnowledgeDetailPage = lazy(() => import('./pages/public/PublicKnowledgeDetailPage'));
const PublicTopicsPage = lazy(() => import('./pages/public/PublicTopicsPage'));
const PublicTopicDetailPage = lazy(() => import('./pages/public/PublicTopicDetailPage'));
const PublicOutputPage = lazy(() => import('./pages/public/PublicOutputPage'));
const AppDashboardPage = lazy(() => import('./pages/app/AppDashboardPage'));
const AppInboxPage = lazy(() => import('./pages/app/AppInboxPage'));
const AppLibraryPage = lazy(() => import('./pages/app/AppLibraryPage'));
const AppKnowledgeEditorPage = lazy(() => import('./pages/app/AppKnowledgeEditorPage'));
const AppTopicsPage = lazy(() => import('./pages/app/AppTopicsPage'));
const AppTopicDetailPage = lazy(() => import('./pages/app/AppTopicDetailPage'));
const AppOutputsPage = lazy(() => import('./pages/app/AppOutputsPage'));
const AppOutputEditorPage = lazy(() => import('./pages/app/AppOutputEditorPage'));
const AppTrashPage = lazy(() => import('./pages/app/AppTrashPage'));
const AppSettingsPage = lazy(() => import('./pages/app/AppSettingsPage'));

function Loading() { return <div className="kb-state"><span className="kb-loader" />页面加载中…</div>; }
const lazyPage = (element: React.ReactNode) => <Suspense fallback={<Loading />}>{element}</Suspense>;

export default function App() {
  return <Routes>
    <Route element={<PublicLayout />}>
      <Route index element={<PublicHomePage />} />
      <Route path="knowledge" element={lazyPage(<PublicKnowledgePage />)} />
      <Route path="knowledge/:slug" element={lazyPage(<PublicKnowledgeDetailPage />)} />
      <Route path="topics" element={lazyPage(<PublicTopicsPage />)} />
      <Route path="topics/:slug" element={lazyPage(<PublicTopicDetailPage />)} />
      <Route path="outputs/:slug" element={lazyPage(<PublicOutputPage />)} />
      <Route path="projects" element={lazyPage(<ProjectsPage />)} />
      <Route path="about" element={lazyPage(<AboutPage />)} />
    </Route>

    <Route path="app" element={<AppShell />}>
      <Route index element={lazyPage(<AppDashboardPage />)} />
      <Route path="inbox" element={lazyPage(<AppInboxPage />)} />
      <Route path="library" element={lazyPage(<AppLibraryPage />)} />
      <Route path="library/new" element={lazyPage(<AppKnowledgeEditorPage />)} />
      <Route path="library/:id" element={lazyPage(<AppKnowledgeEditorPage />)} />
      <Route path="topics" element={lazyPage(<AppTopicsPage />)} />
      <Route path="topics/:id" element={lazyPage(<AppTopicDetailPage />)} />
      <Route path="outputs" element={lazyPage(<AppOutputsPage />)} />
      <Route path="outputs/:id" element={lazyPage(<AppOutputEditorPage />)} />
      <Route path="trash" element={lazyPage(<AppTrashPage />)} />
      <Route path="settings" element={lazyPage(<AppSettingsPage />)} />
    </Route>

    <Route path="notes" element={<Navigate to="/app/library" replace />} />
    <Route path="notes/new" element={<Navigate to="/app/library/new" replace />} />
    <Route path="notes/:id" element={<Navigate to="/app/library" replace />} />
    <Route path="documents" element={<Navigate to="/app/inbox" replace />} />
    <Route path="projects/:id" element={<Navigate to="/projects" replace />} />
    <Route path="projects/:id/space" element={<Navigate to="/app/topics" replace />} />
    <Route path="contact" element={<Navigate to="/about" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
