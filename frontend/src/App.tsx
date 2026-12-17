import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PageTransitionProvider } from './components/fx/PageTransition';
import { SanctuaryIntroProvider } from './components/fx/SanctuaryIntro';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { LandingPage } from './pages/LandingPage';
import {
  AssessmentPage,
  DashboardPage,
  HistoryPage,
  OnboardingPage,
  PoseLibraryPage,
  ReportPage,
  SessionPage,
  SettingsPage,
  SignInPage,
} from './pages/WorkflowRoutePages';
import type { UiLanguage } from './theme/yogaCopy';

export function App() {
  const [language, setLanguage] = useState<UiLanguage>('en');
  const toggleLanguage = () => setLanguage((prev) => (prev === 'en' ? 'ta' : 'en'));

  return (
    <BrowserRouter>
      <ToastProvider>
        <ErrorBoundary>
          <SanctuaryIntroProvider>
            <PageTransitionProvider>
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
                  element={<OnboardingPage language={language} onToggleLanguage={toggleLanguage} />}
                />
                <Route
                  path="/assessment"
                  element={<AssessmentPage language={language} onToggleLanguage={toggleLanguage} />}
                />
                <Route
                  path="/session"
                  element={<SessionPage language={language} onToggleLanguage={toggleLanguage} />}
                />
                <Route
                  path="/poses"
                  element={
                    <PoseLibraryPage language={language} onToggleLanguage={toggleLanguage} />
                  }
                />
                <Route
                  path="/dashboard"
                  element={<DashboardPage language={language} onToggleLanguage={toggleLanguage} />}
                />
                <Route
                  path="/history"
                  element={<HistoryPage language={language} onToggleLanguage={toggleLanguage} />}
                />
                <Route
                  path="/settings"
                  element={<SettingsPage language={language} onToggleLanguage={toggleLanguage} />}
                />
                <Route
                  path="/report"
                  element={<ReportPage language={language} onToggleLanguage={toggleLanguage} />}
                />
                <Route
                  path="/design-system"
                  element={
                    <DesignSystemPage language={language} onToggleLanguage={toggleLanguage} />
                  }
                />
                <Route
                  path="*"
                  element={<LandingPage language={language} onToggleLanguage={toggleLanguage} />}
                />
              </Routes>
            </PageTransitionProvider>
          </SanctuaryIntroProvider>
        </ErrorBoundary>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
