import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicOnlyRoute } from './PublicOnlyRoute';
import { RoleRoute } from './RoleRoute';

// Eagerly loaded landing & auth shell for instant first paint
import LandingPage from '../pages/public/LandingPage';
import NotFoundPage from '../pages/public/NotFoundPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';

// Lazy-loaded workspace routes for lean production chunks
const DashboardPage = lazy(() => import('../pages/app/DashboardPage'));
const DocumentsPage = lazy(() => import('../pages/app/DocumentsPage'));
const AiChatPage = lazy(() => import('../pages/app/AiChatPage'));
const SummariesPage = lazy(() => import('../pages/app/SummariesPage'));
const FlashcardsPage = lazy(() => import('../pages/app/FlashcardsPage'));
const QuizCenterPage = lazy(() => import('../pages/app/QuizCenterPage'));
const KnowledgeMapPage = lazy(() => import('../pages/app/KnowledgeMapPage'));
const StudyPlannerPage = lazy(() => import('../pages/app/StudyPlannerPage'));
const VoiceTutorPage = lazy(() => import('../pages/app/VoiceTutorPage'));
const AnalyticsPage = lazy(() => import('../pages/app/AnalyticsPage'));
const BookmarksPage = lazy(() => import('../pages/app/BookmarksPage'));
const RevisionNotesPage = lazy(() => import('../pages/app/RevisionNotesPage'));
const InterviewPrepPage = lazy(() => import('../pages/app/InterviewPrepPage'));
const AdminDashboardPage = lazy(() => import('../pages/app/AdminDashboardPage'));
const SettingsPage = lazy(() => import('../pages/app/SettingsPage'));
const ConnectGeminiPage = lazy(() => import('../pages/app/ConnectGeminiPage'));
const DesignSystemShowcase = lazy(() => import('../pages/DesignSystemShowcase'));

function RouteLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas text-primary">
      <Loader2 className="h-7 w-7 animate-spin" aria-label="Loading page" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/design-system" element={<DesignSystemShowcase />} />

        {/* Public-only Auth */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <PublicOnlyRoute>
              <ForgotPasswordPage />
            </PublicOnlyRoute>
          }
        />

        {/* Protected Workspace — All 12 Modules Code-Split */}
        <Route path="/app" element={<Navigate to="/app/dashboard" replace />} />
        <Route path="/app/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/app/documents" element={<ProtectedRoute><DocumentsPage /></ProtectedRoute>} />
        <Route path="/app/chat" element={<ProtectedRoute><AiChatPage /></ProtectedRoute>} />
        <Route path="/app/chat/:conversationId" element={<ProtectedRoute><AiChatPage /></ProtectedRoute>} />
        <Route path="/app/summaries" element={<ProtectedRoute><SummariesPage /></ProtectedRoute>} />
        <Route path="/app/summaries/:documentId" element={<ProtectedRoute><SummariesPage /></ProtectedRoute>} />
        <Route path="/app/flashcards" element={<ProtectedRoute><FlashcardsPage /></ProtectedRoute>} />
        <Route path="/app/quizzes" element={<ProtectedRoute><QuizCenterPage /></ProtectedRoute>} />
        <Route path="/app/knowledge-map" element={<ProtectedRoute><KnowledgeMapPage /></ProtectedRoute>} />
        <Route path="/app/planner" element={<ProtectedRoute><StudyPlannerPage /></ProtectedRoute>} />
        <Route path="/app/voice-tutor" element={<ProtectedRoute><VoiceTutorPage /></ProtectedRoute>} />
        <Route path="/app/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
        <Route path="/app/bookmarks" element={<ProtectedRoute><BookmarksPage /></ProtectedRoute>} />
        <Route path="/app/revision-notes" element={<ProtectedRoute><RevisionNotesPage /></ProtectedRoute>} />
        <Route path="/app/interview-prep" element={<ProtectedRoute><InterviewPrepPage /></ProtectedRoute>} />
        <Route
          path="/app/admin"
          element={
            <ProtectedRoute>
              <RoleRoute role="ADMIN">
                <AdminDashboardPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/connect-gemini"
          element={
            <ProtectedRoute requireGeminiKey={false}>
              <ConnectGeminiPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/connect-ai-key"
          element={
            <ProtectedRoute requireGeminiKey={false}>
              <ConnectGeminiPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/settings"
          element={
            <ProtectedRoute requireGeminiKey={false}>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
