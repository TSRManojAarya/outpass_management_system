import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Users, ShieldAlert, Activity, ArrowUpRight, Clock, Ticket, Check, X } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/dashboard', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data.stats);
          setRecentActivity(data.recentActivity);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard stats', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading dashboard...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-500 mt-1">Monitor system health and user activity.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {user?.role === 'STAFF' ? (
          <>
            <StatCard 
              title="Active Passes" 
              value={stats?.activePasses || 0} 
              icon={Activity} 
              trend="Current" 
              trendUp={true}
              color="emerald"
            />
            <StatCard 
              title="Pending Requests" 
              value={stats?.pendingPasses || 0} 
              icon={Ticket} 
              trend="Action Needed" 
              trendUp={false}
              color="orange"
            />
            <StatCard 
              title="Rejected Passes" 
              value={stats?.rejectedPasses || 0} 
              icon={X} 
              trend="Total" 
              trendUp={false}
              color="red"
            />
            <StatCard 
              title="Completed Today" 
              value={stats?.completedPasses || 0} 
              icon={Check} 
              trend="Exited" 
              trendUp={true}
              color="blue"
            />
          </>
        ) : user?.role === 'SECURITY' ? (
          <>
            <StatCard 
              title="Active Passes" 
              value={stats?.activePasses || 0} 
              icon={Activity} 
              trend="Ready for Exit" 
              trendUp={true}
              color="emerald"
            />
            <StatCard 
              title="Completed Today" 
              value={stats?.completedPasses || 0} 
              icon={Check} 
              trend="Exited" 
              trendUp={true}
              color="blue"
            />
            <StatCard 
              title="Pending Requests" 
              value={stats?.pendingPasses || 0} 
              icon={Ticket} 
              trend="Awaiting Approval" 
              trendUp={false}
              color="orange"
            />
          </>
        ) : (
          <>
            <StatCard 
              title="Total Users" 
              value={stats?.totalUsers || 0} 
              icon={Users} 
              trend={`${stats?.totalStudents || 0} Students`} 
              trendUp={true}
              color="indigo"
            />
            <StatCard 
              title="Active Passes" 
              value={stats?.activePasses || 0} 
              icon={Activity} 
              trend="Current" 
              trendUp={true}
              color="emerald"
            />
            <StatCard 
              title="Pending Requests" 
              value={stats?.pendingPasses || 0} 
              icon={Ticket} 
              trend="Action Needed" 
              trendUp={false}
              color="orange"
            />
          </>
        )}
      </div>

      {/* Recent Activity Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Recent Activity</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">IP Address</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentActivity.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">No recent activity found.</td>
                </tr>
              ) : (
                recentActivity.map((log, i) => (
                  <tr key={i} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{log.email || 'Unknown'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">{log.ip_address || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`inline-flex items-center gap-1.5 ${log.status === 'Success' ? 'text-emerald-600' : 'text-red-600'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${log.status === 'Success' ? 'bg-emerald-600' : 'bg-red-600'}`}></span>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon: Icon, trend, trendUp, color }: any) {
  const colorClasses = {
    indigo: 'bg-indigo-50 text-indigo-600',
    red: 'bg-red-50 text-red-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    orange: 'bg-orange-50 text-orange-600',
    blue: 'bg-blue-50 text-blue-600',
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${(colorClasses as any)[color]}`}>
          <Icon size={24} />
        </div>
        <div className={`flex items-center gap-1 text-sm font-medium ${trendUp ? 'text-emerald-600' : 'text-gray-500'}`}>
          {trend}
        </div>
      </div>
      <h3 className="text-sm font-medium text-gray-500">{title}</h3>
      <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}
