import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Check, X, Clock, MapPin, Calendar, LogOut } from 'lucide-react';
import clsx from 'clsx';
import { useAuthStore } from '../../store/authStore';

interface Pass {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  student_id: string;
  reason: string;
  destination: string;
  start_time: string;
  end_time: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'COMPLETED';
  created_at: string;
  approved_by_name?: string;
}

export default function PassManagement() {
  const { user } = useAuthStore();
  const [passes, setPasses] = useState<Pass[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  useEffect(() => {
    fetchPasses();
  }, [filterStatus]);

  const fetchPasses = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const url = filterStatus === 'ALL' ? '/api/passes' : `/api/passes?status=${filterStatus}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPasses(data);
      }
    } catch (error) {
      console.error('Failed to fetch passes', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async (id: number, status: 'APPROVED' | 'REJECTED' | 'COMPLETED') => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/passes/${id}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      if (!res.ok) throw new Error('Failed to update status');

      await fetchPasses();
    } catch (error) {
      console.error(error);
      alert('Failed to update pass status');
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pass Management</h1>
          <p className="text-gray-500 mt-1">Review and manage student out-pass requests.</p>
        </div>
        
        <div className="flex gap-2">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={clsx(
                "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                filterStatus === status 
                  ? "bg-indigo-600 text-white" 
                  : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
              )}
            >
              {status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Destination & Reason</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Timing</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Handled By</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Loading passes...</td>
                </tr>
              ) : passes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">No passes found.</td>
                </tr>
              ) : (
                passes.map((pass) => (
                  <tr key={pass.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-medium text-xs">
                          {(pass.full_name || pass.email)[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{pass.full_name || 'Unknown'}</div>
                          <div className="text-xs text-gray-500">{pass.student_id || pass.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-sm font-medium text-gray-900">
                          <MapPin size={14} className="text-gray-400" />
                          {pass.destination}
                        </div>
                        <div className="text-xs text-gray-500">{pass.reason}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1 text-sm text-gray-600">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={14} className="text-gray-400" />
                          {new Date(pass.start_time).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <Clock size={14} className="text-gray-400" />
                          {new Date(pass.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(pass.end_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={clsx(
                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
                        pass.status === 'APPROVED' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                        pass.status === 'REJECTED' ? "bg-red-50 text-red-700 border-red-100" :
                        pass.status === 'PENDING' ? "bg-yellow-50 text-yellow-700 border-yellow-100" :
                        pass.status === 'COMPLETED' ? "bg-blue-50 text-blue-700 border-blue-100" :
                        "bg-gray-50 text-gray-700 border-gray-100"
                      )}>
                        {pass.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {pass.approved_by_name || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {pass.status === 'PENDING' && (user?.role === 'ADMIN' || user?.role === 'STAFF') && (
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => handleUpdateStatus(pass.id, 'APPROVED')}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Approve"
                          >
                            <Check size={18} />
                          </button>
                          <button 
                            onClick={() => handleUpdateStatus(pass.id, 'REJECTED')}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Reject"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      )}
                      {pass.status === 'APPROVED' && user?.role === 'SECURITY' && (
                        <button 
                          onClick={() => handleUpdateStatus(pass.id, 'COMPLETED')}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors text-xs font-medium ml-auto"
                          title="Mark as Done"
                        >
                          <LogOut size={14} />
                          Mark as Done
                        </button>
                      )}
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
