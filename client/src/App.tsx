// all routes
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LandingPage } from './pages/public/LandingPage';
import { AdminSignupPage } from './pages/public/AdminSignupPage';
import { AdminLoginPage } from './pages/public/AdminLoginPage';
import { WorkspaceHomePage } from './pages/public/WorkspaceHomePage';
import { TakerSignupPage } from './pages/public/TakerSignupPage';
import { TakerLoginPage } from './pages/public/TakerLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { TestEditorPage } from './pages/admin/TestEditorPage';
import { QuestionEditorPage } from './pages/admin/QuestionEditorPage';
import { TakerDashboardPage } from './pages/taker/TakerDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/admin/signup" element={<AdminSignupPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/w/:slug" element={<WorkspaceHomePage />} />
      <Route path="/w/:slug/signup" element={<TakerSignupPage />} />
      <Route path="/w/:slug/login" element={<TakerLoginPage />} />

      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/tests/:testId" element={<TestEditorPage />} />
        <Route path="/admin/tests/:testId/questions/new" element={<QuestionEditorPage />} />
        <Route path="/admin/questions/:questionId/edit" element={<QuestionEditorPage />} />
      </Route>

      <Route element={<ProtectedRoute role="test_taker" />}>
        <Route path="/taker" element={<TakerDashboardPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
