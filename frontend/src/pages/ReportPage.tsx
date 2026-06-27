import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ReportDetails {
  _id: string;
  overallScore: number;
  technicalScore: number;
  hrScore: number;
  communicationScore: number;
  confidenceScore: number;
  problemSolvingScore: number;
  integrityScore: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  createdAt: string;
}

const ReportPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<ReportDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!reportId || reportId === 'undefined') {
      navigate('/dashboard');
      return;
    }
    const fetchReport = async () => {
      try {
        const res = await api.get(`/reports/${reportId}`);
        if (res.data.success) {
          setReport(res.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch report:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [reportId, navigate]);

  if (loading) {
    return <div className="text-slate-400 text-xs text-center py-12">Generating performance report...</div>;
  }

  if (!report) {
    return (
      <div className="text-center py-12 glass-panel rounded-3xl">
        <p className="text-sm text-slate-500">Report details not found.</p>
        <button onClick={() => navigate('/dashboard')} className="mt-4 px-6 py-2 bg-indigo-600 rounded-xl text-xs font-semibold">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const chartData = [
    { name: 'Technical', score: report.technicalScore },
    { name: 'HR/Behavioral', score: report.hrScore },
    { name: 'Communication', score: report.communicationScore },
    { name: 'Confidence', score: report.confidenceScore },
    { name: 'Problem Solving', score: report.problemSolvingScore },
    { name: 'Integrity', score: report.integrityScore }
  ];

  return (
    <div className="space-y-8">
      {/* HEADER SUMMARY */}
      <div className="p-6 glass-panel rounded-3xl flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <span className="text-xs uppercase tracking-widest font-bold px-2 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 rounded-md">
            Candidate Assessment Report
          </span>
          <h1 className="text-3xl font-bold font-sans mt-3">Mock Evaluation Summary</h1>
          <p className="text-xs text-slate-500 mt-1">Generated on {new Date(report.createdAt).toLocaleDateString()}</p>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-center">
            <span className="text-[10px] uppercase text-slate-400 tracking-wider">Overall Grade</span>
            <div className="text-4xl font-black text-indigo-400 mt-1">{report.overallScore >= 80 ? 'A' : report.overallScore >= 60 ? 'B' : 'C'}</div>
          </div>
          <div className="text-center bg-indigo-500/5 px-6 py-3 rounded-2xl border border-indigo-500/10">
            <span className="text-[10px] uppercase text-slate-400 tracking-wider">Overall Score</span>
            <div className="text-4xl font-black text-indigo-400 mt-1">{report.overallScore}%</div>
          </div>
        </div>
      </div>

      {/* METRICS RADAR/BAR CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 p-6 glass-panel rounded-3xl">
          <h3 className="text-sm font-bold uppercase tracking-wider mb-4">Competency Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{ background: '#141528', borderColor: '#374151', borderRadius: '12px' }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Bar dataKey="score" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={35} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* STUDY RECOMMENDATION BOX */}
        <div className="p-6 glass-panel rounded-3xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider mb-4">Next Steps</h3>
            <p className="text-xs leading-relaxed text-slate-400">
              Your overall competency rating indicates moderate placement alignment. We have populated a customized 4-week study planner based on your identified weaknesses.
            </p>
          </div>
          <div className="space-y-3 mt-8">
            <button
              onClick={() => navigate('/practice')}
              className="w-full py-2.5 bg-grad-primary hover:opacity-95 text-white font-semibold text-xs rounded-xl shadow transition-all"
            >
              🎯 Open Practice Plan
            </button>
            <button
              onClick={() => navigate('/roadmap')}
              className="w-full py-2.5 border border-slate-700 hover:bg-slate-800/40 text-slate-300 font-semibold text-xs rounded-xl transition-all"
            >
              🗺️ Open Career Roadmap
            </button>
          </div>
        </div>
      </div>

      {/* STRENGTHS AND WEAKNESSES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 glass-panel rounded-2xl border-l-4 border-emerald-500/40">
          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">Key Strengths</h4>
          <ul className="list-disc pl-5 text-xs text-slate-400 space-y-1.5">
            {report.strengths.map((s, idx) => <li key={idx}>{s}</li>)}
            {report.strengths.length === 0 && <li>Core syntax comprehension</li>}
          </ul>
        </div>
        
        <div className="p-6 glass-panel rounded-2xl border-l-4 border-rose-500/40">
          <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 mb-3">Identified Weaknesses</h4>
          <ul className="list-disc pl-5 text-xs text-slate-400 space-y-1.5">
            {report.weaknesses.map((w, idx) => <li key={idx}>{w}</li>)}
            {report.weaknesses.length === 0 && <li>Edge-case boundary error checks</li>}
          </ul>
        </div>

        <div className="p-6 glass-panel rounded-2xl border-l-4 border-cyan-500/40">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-3">Missing Points</h4>
          <ul className="list-disc pl-5 text-xs text-slate-400 space-y-1.5">
            {report.suggestions.map((s, idx) => <li key={idx}>{s}</li>)}
            {report.suggestions.length === 0 && <li>Optimization bounds for nested loops</li>}
          </ul>
        </div>
      </div>

      {/* BUTTON TO RETURN */}
      <div className="flex justify-center">
        <button
          onClick={() => navigate('/dashboard')}
          className="px-8 py-3 rounded-full border border-slate-700 bg-slate-900/10 backdrop-blur hover:bg-slate-800/40 text-slate-300 text-sm font-semibold transition-all"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
};

export default ReportPage;
