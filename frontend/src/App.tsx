import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { KolamRouteTransition } from './components/editorial/KolamRouteTransition';
import { ToriiShrineIntroProvider } from './components/fx/ToriiShrineIntro.jsx';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { attachGlobalSakugaDelegation } from './components/ui/sakugaFXBridge.js';
import { ToastProvider } from './components/ui/Toast';
import { AssessmentPage } from './pages/AssessmentPage';
import { DashboardPage } from './pages/DashboardPage';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { HealthProfilePage } from './pages/HealthProfilePage';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PoseLibraryPage } from './pages/PoseLibraryPage';
import { ReportPage } from './pages/ReportPage';
import { SessionDetailPage } from './pages/SessionDetailPage';
import { SessionPage } from './pages/SessionPage';
import { SessionPlannerPage } from './pages/SessionPlannerPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignInPage } from './pages/SignInPage';
import { useAuthStore } from './store/useAuthStore';
import type { UiLanguage } from './theme/yogaCopy';

export function App() {
  const [language, setLanguage] = useState<UiLanguage>('en');
  const toggleLanguage = () => setLanguage((prev) => (prev === 'en' ? 'ta' : 'en'));
  const initializeAuth = useAuthStore((s) => s.initialize);

  useEffect(() => initializeAuth(), [initializeAuth]);
  useEffect(() => attachGlobalSakugaDelegation(), []);

  return (
    <BrowserRouter>
      <ToastProvider>
        <ErrorBoundary>
          <ToriiShrineIntroProvider>
            <KolamRouteTransition />
            <Routes>
              <Route
                path="/"
                element={<LandingPage language={language} onToggleLanguage={toggleLanguage} />}
              />
              <Route
                path="/sign-in"
                element={<SignInPage language={language} onToggleLanguage={toggleLanguage} />}
              />
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute>
                    <OnboardingPage
                      language={language}
                      onToggleLanguage={toggleLanguage}
                      onApplyLanguage={setLanguage}
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessment"
                element={
                  <ProtectedRoute>
                    <AssessmentPage language={language} onToggleLanguage={toggleLanguage} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/health-profile"
                element={
                  <ProtectedRoute>
                    <HealthProfilePage
                      language={language}
                      onToggleLanguage={toggleLanguage}
                      onApplyLanguage={setLanguage}
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/session"
                element={<SessionPage language={language} onToggleLanguage={toggleLanguage} />}
              />
              <Route
                path="/poses"
                element={<PoseLibraryPage language={language} onToggleLanguage={toggleLanguage} />}
              />
              <Route
                path="/plan"
                element={
                  <ProtectedRoute>
                    <SessionPlannerPage language={language} onToggleLanguage={toggleLanguage} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage language={language} onToggleLanguage={toggleLanguage} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <HistoryPage language={language} onToggleLanguage={toggleLanguage} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history/:id"
                element={
                  <ProtectedRoute>
                    <SessionDetailPage language={language} onToggleLanguage={toggleLanguage} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <SettingsPage language={language} onToggleLanguage={toggleLanguage} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/report"
                element={
                  <ProtectedRoute>
                    <ReportPage language={language} onToggleLanguage={toggleLanguage} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/design-system"
                element={<DesignSystemPage language={language} onToggleLanguage={toggleLanguage} />}
              />
              <Route
                path="*"
                element={<LandingPage language={language} onToggleLanguage={toggleLanguage} />}
              />
            </Routes>
          </ToriiShrineIntroProvider>
        </ErrorBoundary>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
