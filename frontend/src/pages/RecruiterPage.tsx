import React, { useState, useEffect } from 'react';
import api from '../services/api';

interface TopCandidate {
  id: string;
  name: string;
  email: string;
  overallScore: number;
  technicalScore: number;
  hrScore: number;
  date: string;
}

const RecruiterPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterQuery, setFilterQuery] = useState('');

  const loadRecruiterData = async () => {
    try {
      const statsRes = await api.get('/dashboard/recruiter/stats');
      if (statsRes.data.success) {
        setStats(statsRes.data.data);
      }
      
      const reportsRes = await api.get('/reports');
      if (reportsRes.data.success) {
        setReports(reportsRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load recruiter data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecruiterData();
  }, []);

  const filteredReports = reports.filter(r => {
    const term = filterQuery.toLowerCase();
    return (
      r.user?.name?.toLowerCase().includes(term) ||
      r.user?.email?.toLowerCase().includes(term) ||
      r.placementReadinessScore?.toString().includes(term)
    );
  });

  if (loading) {
    return <div className="text-slate-400 text-xs text-center py-12">Loading recruiter telemetry...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="glass-panel p-6 rounded-3xl">
        <h1 className="text-3xl font-bold font-sans">👥 Recruiter & Placement Dashboard</h1>
        <p className="text-sm text-slate-400 mt-1">Review campus applicants, query specific skill scores, and evaluate placement readiness.</p>
      </div>

      {/* METRIC CARD OVERVIEW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Candidates Tracked</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{stats?.totalCandidates || 0}</div>
        </div>
        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Mock Averages</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{stats?.avgScore || 0}%</div>
        </div>
        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Branch Profiles</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">
            {stats?.branchStats ? Object.keys(stats.branchStats).length : 0}
          </div>
        </div>
      </div>

      {/* BRANCH CORE ANALYTICS */}
      <div className="p-6 glass-panel rounded-3xl">
        <h3 className="text-lg font-bold mb-4 font-sans">Branch-Wise Mock Score Averages</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stats?.branchStats && Object.keys(stats.branchStats).map(branch => {
            const b = stats.branchStats[branch];
            return (
              <div key={branch} className="p-4 bg-slate-900/30 border border-slate-800 rounded-2xl flex justify-between items-center">
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{branch}</h4>
                  <span className="text-[10px] text-slate-500">{b.count} candidate{b.count !== 1 ? 's' : ''}</span>
                </div>
                <div className="text-xl font-bold text-indigo-400">{b.avgScore}%</div>
              </div>
            );
          })}
          {(!stats?.branchStats || Object.keys(stats.branchStats).length === 0) && (
            <div className="text-xs text-slate-500 italic py-4">No branch registrations logged.</div>
          )}
        </div>
      </div>

      {/* CANDIDATES COMPARISON TABLE */}
      <div className="p-6 glass-panel rounded-3xl space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h3 className="text-lg font-bold font-sans">Candidate Comparisons</h3>
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="px-4 py-2 bg-slate-900 border border-slate-700/60 rounded-xl text-xs focus:outline-none focus:border-indigo-500/50 w-full md:w-64"
            placeholder="Search candidates or readiness..."
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase font-semibold">
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4 text-center">Technical</th>
                <th className="py-3 px-4 text-center">HR/Behavior</th>
                <th className="py-3 px-4 text-center">Comm</th>
                <th className="py-3 px-4 text-center">Integrity</th>
                <th className="py-3 px-4 text-center">Readiness</th>
                <th className="py-3 px-4 text-center">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {filteredReports.map((r) => (
                <tr key={r._id} className="hover:bg-slate-800/10 transition-all">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-200">{r.user?.name || 'Standard Candidate'}</div>
                    <div className="text-[10px] text-slate-500">{r.user?.email}</div>
                  </td>
                  <td className="py-3.5 px-4 text-center text-emerald-400 font-bold">{r.technicalScore}%</td>
                  <td className="py-3.5 px-4 text-center text-indigo-400 font-bold">{r.hrScore}%</td>
                  <td className="py-3.5 px-4 text-center text-cyan-400 font-bold">{r.communicationScore}%</td>
                  <td className="py-3.5 px-4 text-center text-amber-400 font-semibold">{r.integrityScore}%</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {r.placementReadinessScore}%
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-extrabold text-slate-200 bg-slate-900/20">{r.overallScore}%</td>
                </tr>
              ))}
              {filteredReports.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-xs text-slate-500 italic">No candidates matched the filter options.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RecruiterPage;
