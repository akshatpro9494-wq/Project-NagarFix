import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { CivicProvider } from './context/CivicContext';
import { useAdaptiveMotion } from './hooks/useAdaptiveMotion';
import { AppLayout } from './layouts/AppLayout';
import { HomePage } from './pages/HomePage';

// Route-level code splitting for lean initial bundle & fast mobile LCP
const ReportPage = lazy(() => import('./pages/ReportPage').then((m) => ({ default: m.ReportPage })));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage })));
const ExplorePage = lazy(() => import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage })));
const TrackPage = lazy(() => import('./pages/TrackPage').then((m) => ({ default: m.TrackPage })));
const ComplaintDetailPage = lazy(() => import('./pages/ComplaintDetailPage').then((m) => ({ default: m.ComplaintDetailPage })));
const DashboardPage = lazy(() => import('./pages/CitizenPortalPages').then((m) => ({ default: m.DashboardPage })));
const DraftsPage = lazy(() => import('./pages/CitizenPortalPages').then((m) => ({ default: m.DraftsPage })));
const NotificationsPage = lazy(() => import('./pages/CitizenPortalPages').then((m) => ({ default: m.NotificationsPage })));
const ProfileSettingsPage = lazy(() => import('./pages/CitizenPortalPages').then((m) => ({ default: m.ProfileSettingsPage })));
const LoginPage = lazy(() => import('./pages/CitizenPortalPages').then((m) => ({ default: m.LoginPage })));
const OfficerPortalPage = lazy(() => import('./pages/OfficerPortalPage').then((m) => ({ default: m.OfficerPortalPage })));
const AdminPortalPage = lazy(() => import('./pages/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage })));
const HelpPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.HelpPage })));
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const PrivacyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.NotFoundPage })));

const RouteFallback = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 min-h-[60vh] space-y-5" aria-busy="true" aria-label="Loading view">
    <div className="h-7 w-56 bg-slate-200/80 rounded-lg animate-pulse" />
    <div className="h-4 w-80 max-w-full bg-slate-200/60 rounded animate-pulse" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
      <div className="h-36 bg-slate-100 border border-slate-200/70 rounded-xl animate-pulse" />
      <div className="h-36 bg-slate-100 border border-slate-200/70 rounded-xl animate-pulse" />
    </div>
  </div>
);

const scrollPositionCache = new Map<string, number>();

const AppRoutesShell: React.FC = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const prevKeyRef = useRef<string>(location.key || location.pathname);

  useEffect(() => {
    const saveScroll = () => {
      scrollPositionCache.set(location.key || location.pathname, window.scrollY);
    };
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      saveScroll();
      window.removeEventListener('scroll', saveScroll);
    };
  }, [location.key, location.pathname]);

  useEffect(() => {
    const currentKey = location.key || location.pathname;
    if (prevKeyRef.current !== currentKey) {
      prevKeyRef.current = currentKey;
      if (navigationType === 'POP') {
        const savedY = scrollPositionCache.get(currentKey) ?? 0;
        requestAnimationFrame(() => window.scrollTo({ top: savedY, behavior: 'auto' }));
      } else if (!location.hash) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, [location.hash, location.key, location.pathname, navigationType]);

  return (
    <AppLayout>
      <Suspense fallback={<RouteFallback />}>
        <div key={location.pathname} className="nf-route-enter">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/report/:category" element={<ReportPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/categories/:slug" element={<CategoriesPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/track" element={<TrackPage />} />
            <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute requireRole="citizen">
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="/drafts" element={<DraftsPage />} />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute requireRole="citizen">
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/profile" element={<ProfileSettingsPage />} />
            <Route path="/settings" element={<ProfileSettingsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/officer/*"
              element={
                <ProtectedRoute requireRole="officer">
                  <OfficerPortalPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute requireRole="district_admin">
                  <AdminPortalPage />
                </ProtectedRoute>
              }
            />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
      </Suspense>
    </AppLayout>
  );
};

export default function App() {
  useAdaptiveMotion();

  return (
    <ErrorBoundary>
      <CivicProvider>
        <BrowserRouter>
          <AppRoutesShell />
        </BrowserRouter>
      </CivicProvider>
    </ErrorBoundary>
  );
}
