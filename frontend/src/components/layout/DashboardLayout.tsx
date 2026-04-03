import { LayoutDashboard, Users, ShieldAlert, Settings, LogOut, Menu, Ticket } from 'lucide-react';
import React, { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { motion } from 'motion/react';
import clsx from 'clsx';
import { Link, useLocation, useNavigate } from 'react-router-dom';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout } = useAuthStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { icon: LayoutDashboard, label: 'Overview', path: '/admin', roles: ['ADMIN', 'STAFF', 'SECURITY'] },
    { icon: Users, label: 'User Management', path: '/admin/users', roles: ['ADMIN', 'STAFF'] },
    { icon: Ticket, label: 'Pass Requests', path: '/admin/passes', roles: ['ADMIN', 'STAFF', 'SECURITY'] },
    { icon: ShieldAlert, label: 'Security Logs', path: '/admin/security', roles: ['ADMIN'] },
    { icon: Settings, label: 'Settings', path: '/admin/settings', roles: ['ADMIN'] },
    // Student Routes
    { icon: LayoutDashboard, label: 'Overview', path: '/student', roles: ['STUDENT'] },
    { icon: Ticket, label: 'Request Pass', path: '/student/request', roles: ['STUDENT'] },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex font-sans text-gray-900">
      {/* Sidebar */}
      <aside 
        className={clsx(
          "bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-20 transition-all duration-300 ease-in-out flex flex-col",
          isSidebarOpen ? "w-64" : "w-20"
        )}
      >
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
              E
            </div>
            {isSidebarOpen && (
              <span className="font-semibold text-lg tracking-tight text-gray-900">EduGuard</span>
            )}
          </div>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-1">
          {navItems.filter(item => !item.roles || item.roles.includes(user?.role || '')).map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.label}
                to={item.path}
                className={clsx(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-200 group",
                  isActive 
                    ? "bg-indigo-50 text-indigo-700" 
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                )}
              >
                <item.icon size={20} className={clsx(isActive ? "text-indigo-600" : "text-gray-400 group-hover:text-gray-600")} />
                {isSidebarOpen && <span className="text-sm font-medium">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut size={20} />
            {isSidebarOpen && <span className="text-sm font-medium">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={clsx("flex-1 flex flex-col min-h-screen transition-all duration-300", isSidebarOpen ? "ml-64" : "ml-20")}>
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-10 px-8 flex items-center justify-between">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <Menu size={20} />
          </button>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">{user?.email}</p>
              <p className="text-xs text-gray-500 uppercase tracking-wider">{user?.role}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-indigo-100 border-2 border-white shadow-sm flex items-center justify-center text-indigo-700 font-medium">
              {user?.email[0].toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-8 overflow-y-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
