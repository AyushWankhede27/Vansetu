import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider, useApp } from './context/AppContext';
import type { UserRole } from './shared/types';
import { PublicLayout, WorkspaceLayout } from './components/Layout';
import { Card, Skeleton } from './components/ui/primitives';
import { LandingPage } from './pages/LandingPage';
import { EligibilityPage } from './pages/EligibilityPage';
import { LoginPage, RegisterPage } from './pages/AuthPage';
import { HelpPage, HowItWorksPage, ResourcesPage } from './pages/PublicInfoPages';
import { VanMitraPage } from './pages/VanMitraPage';
import { StudentOverview } from './pages/student/StudentOverview';
import { ApplicationWizard } from './pages/student/ApplicationWizard';
import {
  StudentApplicationDetailPage,
  StudentApplicationsPage,
  StudentDocumentsPage,
  StudentGrievancesPage,
  StudentNotificationsPage,
  StudentPaymentsPage,
  StudentProgressPage,
  StudentSettingsPage,
} from './pages/student/StudentSections';
import { InstituteWorkspace } from './pages/workspaces/InstituteWorkspace';
import { VerificationWorkspace } from './pages/workspaces/VerificationWorkspace';
import { ScreeningWorkspace } from './pages/workspaces/ScreeningWorkspace';
import { MinistryWorkspace } from './pages/workspaces/MinistryWorkspace';
import {
  FinanceWorkspace,
  GrievanceWorkspace,
  SuperAdminWorkspace,
} from './pages/workspaces/FinanceGrievanceAdmin';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
});

function ProtectedWorkspace({
  allowedRoles,
  title,
  breadcrumb,
  children,
}: {
  allowedRoles: UserRole[];
  title: string;
  breadcrumb?: string;
  children: React.ReactNode;
}) {
  const { user, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="max-w-[1240px] mx-auto px-6 py-12">
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return (
      <WorkspaceLayout title="Permission denied" breadcrumb="Access control">
        <Card className="p-6 max-w-xl space-y-2 border-[#DC4545] bg-[#FDECEC] dark:bg-[#311515]">
          <h2 className="font-display text-lg font-bold text-[#A61D1D] dark:text-[#FCA5A5]">
            This workspace is outside your authorized role
          </h2>
          <p className="text-sm text-[#7A1717] dark:text-[#FECACA]">
            Permissions are enforced on the server. Sign in with an account assigned to this role to view these records.
          </p>
        </Card>
      </WorkspaceLayout>
    );
  }
  return (
    <WorkspaceLayout title={title} breadcrumb={breadcrumb}>
      {children}
    </WorkspaceLayout>
  );
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Portal */}
      <Route path="/" element={<PublicLayout><LandingPage /></PublicLayout>} />
      <Route path="/eligibility" element={<PublicLayout><EligibilityPage /></PublicLayout>} />
      <Route path="/how-it-works" element={<PublicLayout><HowItWorksPage /></PublicLayout>} />
      <Route path="/resources" element={<PublicLayout><ResourcesPage /></PublicLayout>} />
      <Route path="/help" element={<PublicLayout><HelpPage /></PublicLayout>} />
      <Route path="/vanmitra" element={<PublicLayout><VanMitraPage /></PublicLayout>} />
      <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />
      <Route path="/register" element={<PublicLayout><RegisterPage /></PublicLayout>} />

      {/* Student Workspace */}
      <Route
        path="/app/student"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Student overview" breadcrumb="VanSetu / Student">
            <StudentOverview />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/applications"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Applications" breadcrumb="Student / Applications">
            <StudentApplicationsPage />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/applications/:id"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Application record" breadcrumb="Student / Applications">
            <StudentApplicationDetailPage />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/apply"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="New application" breadcrumb="Student / Apply">
            <ApplicationWizard />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/documents"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Document vault" breadcrumb="Student / Documents">
            <StudentDocumentsPage />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/notifications"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Notifications" breadcrumb="Student / Notifications">
            <StudentNotificationsPage />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/payments"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Fellowship payments" breadcrumb="Student / Payments">
            <StudentPaymentsPage />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/progress"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Fellowship progress" breadcrumb="Student / Progress">
            <StudentProgressPage />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/grievances"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Grievances & appeals" breadcrumb="Student / Grievances">
            <StudentGrievancesPage />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/student/settings"
        element={
          <ProtectedWorkspace allowedRoles={['student']} title="Scholarship passport & settings" breadcrumb="Student / Settings">
            <StudentSettingsPage />
          </ProtectedWorkspace>
        }
      />

      {/* Official Role Workspaces */}
      <Route
        path="/app/institute"
        element={
          <ProtectedWorkspace allowedRoles={['institute_officer', 'ministry_admin', 'super_admin']} title="Institution queue" breadcrumb="VanSetu / Institute Officer">
            <InstituteWorkspace />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/verification"
        element={
          <ProtectedWorkspace allowedRoles={['verification_officer', 'ministry_admin', 'super_admin']} title="Verification workbench" breadcrumb="VanSetu / Verification">
            <VerificationWorkspace />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/screening"
        element={
          <ProtectedWorkspace allowedRoles={['screening_committee', 'ministry_admin', 'super_admin']} title="Screening committee" breadcrumb="VanSetu / Screening">
            <ScreeningWorkspace />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/ministry"
        element={
          <ProtectedWorkspace allowedRoles={['ministry_admin', 'super_admin']} title="Ministry administration" breadcrumb="VanSetu / Ministry Admin">
            <MinistryWorkspace />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/finance"
        element={
          <ProtectedWorkspace allowedRoles={['finance_officer', 'ministry_admin', 'super_admin']} title="Finance ledger" breadcrumb="VanSetu / Finance">
            <FinanceWorkspace />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/grievance"
        element={
          <ProtectedWorkspace allowedRoles={['grievance_officer', 'ministry_admin', 'super_admin']} title="Grievance desk" breadcrumb="VanSetu / Grievance">
            <GrievanceWorkspace />
          </ProtectedWorkspace>
        }
      />
      <Route
        path="/app/admin"
        element={
          <ProtectedWorkspace allowedRoles={['super_admin']} title="System & audit governance" breadcrumb="VanSetu / Super Admin">
            <SuperAdminWorkspace />
          </ProtectedWorkspace>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </QueryClientProvider>
  );
}
