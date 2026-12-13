// all routes
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { LandingPage } from './pages/public/LandingPage';
import { AdminSignupPage } from './pages/public/AdminSignupPage';
import { AdminLoginPage } from './pages/public/AdminLoginPage';
import { WorkspaceHomePage } from './pages/public/WorkspaceHomePage';
import { TakerSignupPage } from './pages/public/TakerSignupPage';
import { TakerLoginPage } from './pages/public/TakerLoginPage';
import { VerifyEmailPage } from './pages/public/VerifyEmailPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { AcceptInvitePage } from './pages/public/AcceptInvitePage';
import { DevMailPage } from './pages/public/DevMailPage';
import { AccountDashboardPage } from './pages/AccountDashboardPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { TestEditorPage } from './pages/admin/TestEditorPage';
import { QuestionEditorPage } from './pages/admin/QuestionEditorPage';
import { PreviewTestPage } from './pages/admin/PreviewTestPage';
import { TestResultsPage } from './pages/admin/TestResultsPage';
import { GradeAttemptPage } from './pages/admin/GradeAttemptPage';
import { TakersListPage } from './pages/admin/TakersListPage';
import { QuestionBankPage } from './pages/admin/QuestionBankPage';
import { ImportQuestionsPage } from './pages/admin/ImportQuestionsPage';
import { TeamPage } from './pages/admin/TeamPage';
import { BrandingPage } from './pages/admin/BrandingPage';
import { BillingPage } from './pages/admin/BillingPage';
import { BillingCallbackPage } from './pages/admin/BillingCallbackPage';
import { EarningsPage } from './pages/admin/EarningsPage';
import { TakerDashboardPage } from './pages/taker/TakerDashboardPage';
import { TestInstructionsPage } from './pages/taker/TestInstructionsPage';
import { ResultPage } from './pages/taker/ResultPage';
import { PayForTestPage } from './pages/taker/PayForTestPage';
import { PaymentCallbackPage } from './pages/taker/PaymentCallbackPage';
import { CameraCheckPage } from './pages/taker/CameraCheckPage';
import { VerifyCertificatePage } from './pages/public/VerifyCertificatePage';
import { ProctoringReviewPage } from './pages/admin/ProctoringReviewPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { useAuth } from './context/AuthContext';

// heavy pages load only when opened
const AnalyticsPage = lazy(() =>
  import('./pages/admin/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage }))
);
const TakeTestPage = lazy(() =>
  import('./pages/taker/TakeTestPage').then((module) => ({ default: module.TakeTestPage }))
);
const TakerProgressPage = lazy(() =>
  import('./pages/taker/TakerProgressPage').then((module) => ({ default: module.TakerProgressPage }))
);

function App() {
  const { paymentsEnabled } = useAuth();

  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/admin/signup" element={<AdminSignupPage />} />
      <Route path="/login" element={<AdminLoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/w/:slug" element={<WorkspaceHomePage />} />
      <Route path="/w/:slug/signup" element={<TakerSignupPage />} />
      <Route path="/w/:slug/login" element={<TakerLoginPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/accept-invite/:token" element={<AcceptInvitePage />} />
      <Route path="/verify/:certificateNumber" element={<VerifyCertificatePage />} />
      {import.meta.env.DEV && <Route path="/dev/mail" element={<DevMailPage />} />}

      <Route element={<ProtectedRoute />}>
        <Route path="/account" element={<AccountDashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute role="admin" />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/tests/:testId" element={<TestEditorPage />} />
          <Route path="/admin/tests/:testId/preview" element={<PreviewTestPage />} />
          <Route path="/admin/tests/:testId/questions/new" element={<QuestionEditorPage />} />
          <Route path="/admin/questions/:questionId/edit" element={<QuestionEditorPage />} />
          <Route path="/admin/tests/:testId/results" element={<TestResultsPage />} />
          <Route path="/admin/attempts/:attemptId" element={<GradeAttemptPage />} />
          <Route path="/admin/takers" element={<TakersListPage />} />
          <Route path="/admin/bank" element={<QuestionBankPage />} />
          <Route path="/admin/tests/:testId/import" element={<ImportQuestionsPage />} />
          <Route path="/admin/team" element={<TeamPage />} />
          <Route path="/admin/branding" element={<BrandingPage />} />
          {paymentsEnabled && <Route path="/admin/billing" element={<BillingPage />} />}
          {paymentsEnabled && (
            <Route path="/admin/billing/callback" element={<BillingCallbackPage />} />
          )}
          {paymentsEnabled && <Route path="/admin/earnings" element={<EarningsPage />} />}
          <Route path="/admin/attempts/:attemptId/proctoring" element={<ProctoringReviewPage />} />
          <Route path="/admin/analytics" element={<AnalyticsPage />} />
          <Route path="/admin/tests/:testId/analytics" element={<AnalyticsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="test_taker" />}>
        <Route path="/taker" element={<TakerDashboardPage />} />
        <Route path="/taker/tests/:testId" element={<TestInstructionsPage />} />
        <Route path="/taker/attempts/:attemptId" element={<TakeTestPage />} />
        <Route path="/taker/attempts/:attemptId/result" element={<ResultPage />} />
        <Route path="/taker/progress" element={<TakerProgressPage />} />
        <Route path="/taker/tests/:testId/camera-check" element={<CameraCheckPage />} />
        {paymentsEnabled && <Route path="/taker/tests/:testId/pay" element={<PayForTestPage />} />}
        {paymentsEnabled && (
          <Route path="/taker/payments/callback" element={<PaymentCallbackPage />} />
        )}
      </Route>

      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default App;
