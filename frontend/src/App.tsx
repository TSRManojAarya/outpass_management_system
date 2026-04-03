/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useAuthStore } from './store/authStore';
import Login from './pages/auth/Login';
import Dashboard from './pages/admin/Dashboard';
import UserManagement from './pages/admin/UserManagement';
import PassManagement from './pages/admin/PassManagement';
import SecurityLogs from './pages/admin/SecurityLogs';
import Settings from './pages/admin/Settings';
import StudentDashboard from './pages/student/StudentDashboard';
import RequestPass from './pages/student/RequestPass';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

export default function App() {
  const { user } = useAuthStore();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!user ? <Login /> : <Navigate to={user.role === 'STUDENT' ? "/student" : "/admin"} />} />
        
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'STAFF', 'SECURITY']}>
            <Dashboard />
          </ProtectedRoute>
        } />

        <Route path="/admin/users" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'STAFF']}>
            <UserManagement />
          </ProtectedRoute>
        } />

        <Route path="/admin/passes" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'STAFF', 'SECURITY']}>
            <PassManagement />
          </ProtectedRoute>
        } />

        <Route path="/admin/security" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'SECURITY']}>
            <SecurityLogs />
          </ProtectedRoute>
        } />

        <Route path="/admin/settings" element={
          <ProtectedRoute allowedRoles={['ADMIN', 'STAFF', 'SECURITY']}>
            <Settings />
          </ProtectedRoute>
        } />

        {/* Student Routes */}
        <Route path="/student" element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <StudentDashboard />
          </ProtectedRoute>
        } />

        <Route path="/student/request" element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <RequestPass />
          </ProtectedRoute>
        } />

        {/* Redirect root to dashboard based on role */}
        <Route path="/" element={<Navigate to={user ? (user.role === 'STUDENT' ? "/student" : "/admin") : "/login"} />} />
      </Routes>
    </BrowserRouter>
  );
}
