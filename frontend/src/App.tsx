import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import HomePage from "./pages/HomePage";
import { AboutPage, HowItWorksPage, PrivacyPage, TermsPage } from "./pages/InfoPages";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { ReportMissingPage, ReportFoundPage, SearchPage, CaseDetailsPage } from "./pages/CasePages";
import { MatchesPage, MatchDetailsPage } from "./pages/MatchPages";
import { UserDashboardPage, NotificationsPage, ProfilePage, AdminDashboardPage, AdminReviewPage } from "./pages/DashboardPages";
import { VerificationPage, AdminVerificationsPage, AdminOrganizationsPage, OrganizationDashboardPage } from "./pages/AdminPages";
import { useAuth } from "./contexts/AuthContext";
import { LoadingState, ErrorBox } from "./components/ui";

function Protected({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState text="Loading…" />;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== "admin_verifier")
    return <div className="max-w-xl mx-auto"><ErrorBox text="Administrator access required. This area is for authorized verifiers only." /></div>;
  return <>{children}</>;
}

export default function App() {
  return <BrowserRouter><AppLayout><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/how-it-works" element={<HowItWorksPage />} />
    <Route path="/privacy" element={<PrivacyPage />} />
    <Route path="/terms" element={<TermsPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/search-missing" element={<SearchPage kind="missing" />} />
    <Route path="/search-found" element={<SearchPage kind="found" />} />
    <Route path="/missing/:id" element={<CaseDetailsPage kind="missing" />} />
    <Route path="/found/:id" element={<CaseDetailsPage kind="found" />} />
    <Route path="/dashboard" element={<Protected><UserDashboardPage /></Protected>} />
    <Route path="/report-missing" element={<Protected><ReportMissingPage /></Protected>} />
    <Route path="/report-found" element={<Protected><ReportFoundPage /></Protected>} />
    <Route path="/matches" element={<Protected><MatchesPage /></Protected>} />
    <Route path="/matches/:id" element={<Protected><MatchDetailsPage /></Protected>} />
    <Route path="/notifications" element={<Protected><NotificationsPage /></Protected>} />
    <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
    <Route path="/verification" element={<Protected><VerificationPage /></Protected>} />
    <Route path="/organization" element={<Protected><OrganizationDashboardPage /></Protected>} />
    <Route path="/admin" element={<Protected adminOnly><AdminDashboardPage /></Protected>} />
    <Route path="/admin/review" element={<Protected adminOnly><AdminReviewPage /></Protected>} />
    <Route path="/admin/verifications" element={<Protected adminOnly><AdminVerificationsPage /></Protected>} />
    <Route path="/admin/organizations" element={<Protected adminOnly><AdminOrganizationsPage /></Protected>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AppLayout></BrowserRouter>;
}
