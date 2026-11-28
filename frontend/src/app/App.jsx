import React, { lazy, Suspense } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Link, Navigate
} from "react-router-dom";

import { RouteScroll } from "./routing/RouteScroll";
import { RouteRecovery, RouteLoading } from "./routing/RouteRecovery";

import { PublicLayout } from "../features/public/layouts/PublicLayout";
import { Home } from "../features/public/pages/Home";

import { HealthProvider } from "./providers/HealthContext";
import { AuthProvider } from "./providers/AuthContext";
import { ProtectedRoute } from "./routing/ProtectedRoute";

const SpecializedApplication = lazy(() => import("../features/hierarchy/components/PublicHierarchy").then(module => ({ default: module.SpecializedApplication })));
const HierarchyWorkspace = lazy(() => import("../features/hierarchy/pages/HierarchyWorkspace").then(module => ({ default: module.HierarchyWorkspace })));
const SubscriptionManagement = lazy(() => import("../features/subscriptions/pages/Subscriptions").then(module => ({ default: module.SubscriptionManagement })));
const OperationsManagement = lazy(() => import("../features/operations/pages/Operations").then(module => ({ default: module.OperationsManagement })));
const PasswordRecovery = lazy(() => import("../features/auth/pages/PasswordRecovery").then(module => ({ default: module.PasswordRecovery })));
const AssessmentManagement = lazy(() => import("../features/assessments/pages/Assessments").then(module => ({ default: module.AssessmentManagement })));
const FeesManagement = lazy(() => import("../features/fees/pages/Fees").then(module => ({ default: module.FeesManagement })));
const TimetableManagement = lazy(() => import("../features/timetable/pages/Timetable").then(module => ({ default: module.TimetableManagement })));
const AttendanceManagement = lazy(() => import("../features/attendance/pages/Attendance").then(module => ({ default: module.AttendanceManagement })));
const LearningWorkspace = lazy(() => import("../features/lms/pages/LearningWorkspace").then(module => ({ default: module.LearningWorkspace })));
const EmployeeWorkspace = lazy(() => import("../features/employee-workspace/pages/EmployeeWorkspace").then(module => ({ default: module.EmployeeWorkspace })));
const WorkspaceSelector = lazy(() => import("../features/workspace/pages/WorkspaceSelector").then(module => ({ default: module.WorkspaceSelector })));
const PublicAdmission = lazy(() => import("../features/hierarchy/components/PublicHierarchy").then(module => ({ default: module.AdmissionEntry })));
const AccountActivation = lazy(() => import("../features/activation/pages/AccountActivation").then(module => ({ default: module.AccountActivation })));
const StudentParentPortal = lazy(() => import("../features/student-portal/pages/StudentParentPortal").then(module => ({ default: module.StudentParentPortal })));
const AdmissionManagement = lazy(() => import("../features/admissions/pages/AdmissionManagement").then(module => ({ default: module.AdmissionManagement })));
const AcademicManagement = lazy(() => import("../features/academics/pages/AcademicManagement").then(module => ({ default: module.AcademicManagement })));
const InstituteAdminDashboard = lazy(() => import("../features/institute-admin/pages/InstituteAdminDashboard").then(module => ({ default: module.InstituteAdminDashboard })));
const Discovery = lazy(() => import("../features/public/pages/Discovery").then(module => ({ default: module.Discovery })));
const BrowseCategories = lazy(() => import("../features/public/pages/PublicPages").then(module => ({ default: module.BrowseCategories })));
const About = lazy(() => import("../features/public/pages/PublicPages").then(module => ({ default: module.About })));
const Contact = lazy(() => import("../features/public/pages/PublicPages").then(module => ({ default: module.Contact })));
const WebsiteManagement = lazy(() => import("../features/institute-admin/pages/WebsiteManagement").then(module => ({ default: module.WebsiteManagement })));
const InstitutionWebsite = lazy(() => import("../features/public/pages/InstitutionWebsite").then(module => ({ default: module.InstitutionWebsite })));
const Status = lazy(() => import("../features/public/pages/Status").then(module => ({ default: module.Status })));
const AuthPage = lazy(() => import("../features/auth/pages/AuthPage").then(module => ({ default: module.AuthPage })));
const AccountWorkspace = lazy(() => import("../features/workspace/pages/AccountWorkspace").then(module => ({ default: module.AccountWorkspace })));
const SuperAdminDashboard = lazy(() => import("../features/super-admin/pages/SuperAdminDashboard").then(module => ({ default: module.SuperAdminDashboard })));

export default function App() {
  return (
  <BrowserRouter>
    <RouteScroll />
    <AuthProvider>
      <HealthProvider>
        <RouteRecovery>
          <Suspense fallback={<RouteLoading />}>
        <Routes>

          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="categories/:type" element={<BrowseCategories />} />
            <Route path="categories/:type/:category" element={<BrowseCategories />} />
            <Route path="categories/:type/:category/:subcategory" element={<BrowseCategories />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="explore" element={<Discovery />} />

            <Route path="status" element={<Status />} />
          </Route>

          <Route path="institute/:slug" element={<InstitutionWebsite />} />
          <Route path="institute/:slug/specialized-apply" element={<SpecializedApplication />} />
          <Route path="institute/:slug/admissions/apply" element={<PublicAdmission />} />
<Route path="forgot-password" element={<PasswordRecovery key="forgot"/>} />
<Route path="reset-password" element={<PasswordRecovery key="reset" reset/>} />
<Route path="activate" element={<AccountActivation />} />
<Route path="institute/:slug/:section" element={<InstitutionWebsite />} />
          <Route
            path="login"
            element={<AuthPage key="login" />}
          />

          <Route
            path="register"
            element={<Navigate to="/explore" replace />}
          />

          <Route element={<ProtectedRoute />}>
            <Route path="account" element={<AccountWorkspace />} />
            <Route path="learning/:instituteId" element={<LearningWorkspace />} />
            <Route path="learning/:instituteId/:courseId" element={<LearningWorkspace />} />
            <Route path="hierarchy/:instituteId" element={<HierarchyWorkspace />} />
            <Route path="institute-admin/:instituteId" element={<InstituteAdminDashboard />} />
            <Route path="institute-admin/:instituteId/website" element={<WebsiteManagement />} />
            <Route path="employee/:instituteId" element={<EmployeeWorkspace />} />
            <Route path="workspaces" element={<WorkspaceSelector />} />
<Route path="portal/:instituteId" element={<StudentParentPortal />} />
<Route path="institute-admin/:instituteId/operations" element={<OperationsManagement/>} />
<Route path="institute-admin/:instituteId/examinations" element={<AssessmentManagement kind="EXAM"/>} />
<Route path="institute-admin/:instituteId/assignments" element={<AssessmentManagement kind="ASSIGNMENT"/>} />
<Route path="institute-admin/:instituteId/fees" element={<FeesManagement />} />
<Route path="institute-admin/:instituteId/timetable" element={<TimetableManagement />} />
<Route path="institute-admin/:instituteId/attendance" element={<AttendanceManagement />} />
<Route path="institute-admin/:instituteId/admissions" element={<AdmissionManagement />} />
<Route path="institute-admin/:instituteId/academics" element={<AcademicManagement />} />
          </Route>

          <Route
            element={<ProtectedRoute roles={["SUPER_ADMIN"]} />}
          >
            <Route path="super-admin/subscriptions" element={<SubscriptionManagement/>} />
            <Route
              path="super-admin"
              element={<SuperAdminDashboard />}
            />
          </Route>

          <Route
            path="*"
            element={
              <section className="p-8">
                <h1>Page not found</h1>
                <Link to="/">Return home</Link>
              </section>
            }
          />

        </Routes>
          </Suspense>
        </RouteRecovery>
      </HealthProvider>
    </AuthProvider>
  </BrowserRouter>
);
}
