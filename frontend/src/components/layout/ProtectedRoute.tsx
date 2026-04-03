import React from 'react';
import { useAuthStore } from '../../store/authStore';

export const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles: string[] }) => {
  const { user, token } = useAuthStore();

  if (!token) {
    // In a real app, redirect to login
    return <div className="p-8 text-center">Please log in to access this page.</div>;
  }

  if (user && !allowedRoles.includes(user.role)) {
    return <div className="p-8 text-center text-red-600">Access Denied: Insufficient Permissions</div>;
  }

  return <>{children}</>;
};
