import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { TicketsPage } from './pages/TicketsPage';
import { CreateTicketPage } from './pages/CreateTicketPage';
import { TicketDetailPage } from './pages/TicketDetailPage';
import { ServiceCatalogPage } from './pages/ServiceCatalogPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { ReportsPage } from './pages/ReportsPage';
import { SlaManagementPage } from './pages/SlaManagementPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => (
  <BrowserRouter>
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route
                path="/my-tickets"
                element={
                  <TicketsPage
                    title="My Tickets"
                    subtitle="Tickets you created or that are assigned directly to you."
                    defaultScope="mine"
                  />
                }
              />
              <Route path="/tickets/new" element={<CreateTicketPage />} />
              <Route path="/tickets/:id" element={<TicketDetailPage />} />
              <Route path="/service-catalog" element={<ServiceCatalogPage />} />
              <Route path="/settings" element={<SettingsPage />} />

              {/* Employee & Admin routes */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} />}>
                <Route
                  path="/all-tickets"
                  element={
                    <TicketsPage
                      title="All Service Desk Tickets"
                      subtitle="Search, triage, and manage active ITSM tickets across permitted queues."
                      defaultScope="all"
                    />
                  }
                />
                <Route
                  path="/problems"
                  element={
                    <TicketsPage
                      title="Problem Management"
                      subtitle="Track root-cause analysis, workarounds, permanent fixes, and linked incidents."
                      lockedType="PROBLEM"
                    />
                  }
                />
                <Route
                  path="/changes"
                  element={
                    <TicketsPage
                      title="Change Management"
                      subtitle="Review implementation plans, risk assessments, approvals, and release schedules."
                      lockedType="CHANGE_REQUEST"
                    />
                  }
                />
                <Route path="/employees" element={<EmployeesPage />} />
              </Route>

              {/* Admin-only routes */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route path="/users" element={<UserManagementPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/sla" element={<SlaManagementPage />} />
                <Route path="/audit-logs" element={<AuditLogsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  </BrowserRouter>
);

export default App;
