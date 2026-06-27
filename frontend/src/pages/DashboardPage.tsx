import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Report {
  _id: string;
  overallScore: number;
  technicalScore: number;
  hrScore: number;
  communicationScore: number;
  confidenceScore: number;
  placementReadinessScore: number;
  createdAt: string;
}

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await api.get('/reports');
        if (res.data.success) {
          setReports(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard reports:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const chartData = reports
    .map((r, i) => ({
      name: `Attempt ${reports.length - i}`,
      score: r.overallScore,
    }))
    .reverse();

  const latestReport = reports[0];
  const totalInterviews = reports.length;
  const averageScore = totalInterviews > 0
    ? Math.round(reports.reduce((s, r) => s + r.overallScore, 0) / totalInterviews)
    : 0;

  const readinessScore = latestReport ? latestReport.placementReadinessScore : 0;

  const calculateStreak = (reportsList: Report[]): number => {
    if (reportsList.length === 0) return 0;
    
    // Extract unique dates as YYYY-MM-DD
    const dates = Array.from(new Set(reportsList.map(r => {
      const d = new Date(r.createdAt);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }))).sort().reverse(); // Sort descending (newest first)

    if (dates.length === 0) return 0;

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    // If the latest report is not from today or yesterday, the active streak is broken (0)
    if (dates[0] !== todayStr && dates[0] !== yesterdayStr) {
      return 0;
    }

    let currentStreakValue = 1;
    for (let i = 0; i < dates.length - 1; i++) {
      const current = new Date(dates[i]);
      const next = new Date(dates[i + 1]);
      
      // Calculate difference in days
      const diffTime = Math.abs(current.getTime() - next.getTime());
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        currentStreakValue++;
      } else if (diffDays > 1) {
        break; // Streak broken
      }
    }
    return currentStreakValue;
  };


  const streak = calculateStreak(reports);

  return (
    <div className="space-y-8">
      {/* WELCOME BANNER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 p-6 glass-panel rounded-3xl relative overflow-hidden">
        <div>
          <h1 className="text-3xl font-bold font-sans">
            Welcome back, <span className="bg-clip-text text-transparent bg-grad-primary">{user?.name || 'Guest'}</span>!
          </h1>
          <p className="text-sm text-slate-400 mt-1">Review your mock metrics, ATS scores, and placement roadmaps.</p>
        </div>
        <button
          onClick={() => navigate('/interview/configure')}
          className="px-6 py-3 rounded-full bg-grad-primary hover:opacity-95 text-white font-semibold text-sm shadow-lg shadow-indigo-500/20 hover:scale-[1.01] transition-all"
        >
          🚀 Start New Mock Interview
        </button>
      </div>

      {/* METRICS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Interviews Taken</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{totalInterviews}</div>
          <div className="text-[10px] text-slate-500 mt-1">Total completed assessments</div>
        </div>

        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Average Score</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{averageScore}%</div>
          <div className="text-[10px] text-slate-500 mt-1">Aggregate overall performance</div>
        </div>

        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Placement Readiness</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">{readinessScore}%</div>
          <div className="text-[10px] text-slate-500 mt-1">Computed readiness estimation</div>
        </div>

        <div className="p-6 glass-panel rounded-2xl">
          <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Current Streak</div>
          <div className="text-3xl font-black mt-2 text-indigo-400">🔥 {streak} {streak === 1 ? 'Day' : 'Days'}</div>
          <div className="text-[10px] text-slate-500 mt-1">Practice consistency indicator</div>
        </div>
      </div>

      {/* GRAPHS AND RADAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LINE CHART */}
        <div className="lg:col-span-2 p-6 glass-panel rounded-3xl">
          <h3 className="text-lg font-bold mb-4 font-sans">Interview Score Trend</h3>
          <div className="h-64">
            {totalInterviews > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{ background: '#141528', borderColor: '#374151', borderRadius: '12px' }}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                  <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No attempt history available. Take an interview to generate trends.
              </div>
            )}
          </div>
        </div>

        {/* ROADMAP OVERVIEW */}
        <div className="p-6 glass-panel rounded-3xl flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold mb-2 font-sans">Placement Gauge</h3>
            <p className="text-xs text-slate-400 mb-6">Likely corporate recruitment category estimation.</p>
            
            <div className="flex flex-col items-center justify-center p-4">
              <div className="relative flex items-center justify-center h-32 w-32 rounded-full border-8 border-slate-800 border-t-indigo-500 animate-spin-slow">
                <span className="text-2xl font-bold text-slate-100">{readinessScore}%</span>
              </div>
              <div className="mt-4 text-center">
                <h4 className="text-sm font-semibold">
                  {readinessScore >= 80 ? 'Product-Based Tier 1 (FAANG)' : readinessScore >= 60 ? 'Enterprise Tier 2 (Wipro/TCS)' : 'Needs Prep Work'}
                </h4>
                <p className="text-[10px] text-slate-500 mt-1">Estimations based on ATS and interview evaluations.</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate('/roadmap')}
            className="w-full py-2.5 rounded-xl border border-indigo-500/30 text-indigo-400 hover:bg-indigo-600/10 text-xs font-semibold mt-4 transition-all"
          >
            🗺️ View Career Roadmap
          </button>
        </div>
      </div>

      {/* HISTORY TABLE */}
      <div className="p-6 glass-panel rounded-3xl">
        <h3 className="text-lg font-bold mb-4 font-sans">Interview History</h3>
        {loading ? (
          <p className="text-xs text-slate-500">Loading history logs...</p>
        ) : reports.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase font-semibold">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Role / Domain</th>
                  <th className="py-3 px-4 text-center">Technical</th>
                  <th className="py-3 px-4 text-center">HR</th>
                  <th className="py-3 px-4 text-center">Communication</th>
                  <th className="py-3 px-4 text-center">Overall</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {reports.map((report) => (
                  <tr key={report._id} className="hover:bg-slate-800/10 transition-all">
                    <td className="py-3.5 px-4 text-xs text-slate-400">
                      {new Date(report.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-200">Software Engineer</td>
                    <td className="py-3.5 px-4 text-center text-emerald-400 font-bold">{report.technicalScore}%</td>
                    <td className="py-3.5 px-4 text-center text-indigo-400 font-bold">{report.hrScore}%</td>
                    <td className="py-3.5 px-4 text-center text-cyan-400 font-bold">{report.communicationScore}%</td>
                    <td className="py-3.5 px-4 text-center bg-indigo-500/5 font-extrabold text-indigo-400">{report.overallScore}%</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => navigate(`/report/${report._id}`)}
                        className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-all"
                      >
                        View Report
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-10 text-xs text-slate-500 border border-dashed border-slate-800 rounded-2xl">
             No completed mock sessions. Start your first mock interview above.
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
