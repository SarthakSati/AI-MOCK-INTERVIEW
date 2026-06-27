import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface AuditLog {
  _id: string;
  action: string;
  details: string;
  createdAt: string;
  user?: {
    email: string;
  };
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  college: string;
  branch: string;
  profileCompletion: number;
}

const AdminPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadAdminData = async () => {
    try {
      const statsRes = await api.get('/dashboard/admin/stats');
      if (statsRes.data.success) {
        setStats(statsRes.data.data);
      }
      
      const usersRes = await api.get('/dashboard/users');
      if (usersRes.data.success) {
        setUsers(usersRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleDeactivate = async (userId: string) => {
    try {
      const res = await api.put(`/dashboard/users/${userId}/deactivate`);
      if (res.data.success) {
        setMessage(res.data.message);
        loadAdminData();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('Failed to alter user status:', err);
    }
  };

  if (loading) {
    return <div className="text-slate-400 text-xs text-center py-12">Loading admin data...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="glass-panel p-6 rounded-3xl">
        <h1 className="text-3xl font-bold font-sans">⚙️ Admin Console</h1>
        <p className="text-sm text-slate-400 mt-1">Supervise user registrations, audit access logs, and monitor platform telemetries.</p>
      </div>

      {message && (
        <div className="p-3 bg-indigo-950/20 border border-indigo-500/30 rounded-xl text-xs text-indigo-400 font-medium text-center">
          ✅ {message}
        </div>
      )}

      {/* ADMIN STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Registrations</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{stats?.totalUsers || 0}</div>
        </div>
        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Mock Sessions Run</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{stats?.totalInterviews || 0}</div>
        </div>
        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Global Average Score</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{stats?.avgScore || 0}%</div>
        </div>
        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Audit Log Items</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{stats?.totalEvents || 0}</div>
        </div>
      </div>

      {/* USER MANAGEMENT */}
      <div className="p-6 glass-panel rounded-3xl">
        <h3 className="text-lg font-bold mb-4 font-sans">User Management</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase font-semibold">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Completion</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/10 transition-all">
                  <td className="py-3.5 px-4 font-semibold text-slate-200">{u.name}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-400">{u.email}</td>
                  <td className="py-3.5 px-4 capitalize text-xs text-slate-300">{u.role}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-400">{u.branch}</td>
                  <td className="py-3.5 px-4 text-center text-xs font-bold text-indigo-400">{u.profileCompletion}%</td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      u.status === 'active' ? 'bg-emerald-950/20 text-emerald-400' : 'bg-red-950/20 text-red-400'
                    }`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => handleDeactivate(u.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                          u.status === 'active' 
                            ? 'border border-rose-500/20 text-rose-400 hover:bg-rose-500/10'
                            : 'border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/10'
                        }`}
                      >
                        {u.status === 'active' ? 'Deactivate' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* AUDIT LOGS */}
      <div className="p-6 glass-panel rounded-3xl">
        <h3 className="text-lg font-bold mb-4 font-sans">Audit Ledger</h3>
        <div className="bg-black/25 rounded-2xl border border-slate-850 p-4 font-mono text-xs text-slate-400 max-h-60 overflow-y-auto space-y-2">
          {stats?.auditLogs && stats.auditLogs.map((log: AuditLog) => (
            <div key={log._id} className="flex justify-between border-b border-slate-800/40 pb-1.5">
              <span>
                <span className="text-indigo-400">[{new Date(log.createdAt).toLocaleTimeString()}]</span>{' '}
                <span className="text-slate-300 font-bold uppercase">{log.action}:</span> {log.details}
              </span>
              <span className="text-slate-500">{log.user?.email || 'System'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
