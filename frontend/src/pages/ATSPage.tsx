import React, { useState } from 'react';
import api from '../services/api';

interface ATSReport {
  atsScore: number;
  roleMatchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  improvedSummary: string;
}

const ATSPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ATSReport | null>(null);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      if (selected.type !== 'application/pdf') {
        setError('Only PDF resumes are allowed!');
        return;
      }
      setFile(selected);
      setError('');
    }
  };

  const handleUploadAndAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF resume file.');
      return;
    }

    setLoading(true);
    setError('');
    setReport(null);

    try {
      // 1. Upload PDF file
      const formData = new FormData();
      formData.append('resume', file);
      
      const uploadRes = await api.post('/resume/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (!uploadRes.data.success) {
        throw new Error(uploadRes.data.message);
      }

      // 2. Analyze on backend (the backend parses PDF and retrieves the text internally)
      const analyzeRes = await api.post('/resume/analyze', {
        targetRole
      });

      if (analyzeRes.data.success) {
        setReport(analyzeRes.data.data);
      } else {
        throw new Error(analyzeRes.data.message);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err.message || 'An error occurred during resume analysis.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel p-6 rounded-3xl">
        <h1 className="text-3xl font-bold font-sans">📄 Resume ATS Scanner</h1>
        <p className="text-sm text-slate-400 mt-1">Upload your resume PDF and analyze compliance against target roles.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-xs text-red-400 font-medium text-center">
          ⚠️ {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: UPLOADER */}
        <div className="lg:col-span-1 p-6 glass-panel rounded-3xl h-fit">
          <h3 className="text-lg font-bold mb-4 font-sans">Upload Center</h3>
          
          <form onSubmit={handleUploadAndAnalyze} className="space-y-5">
            <div>
              <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Target Role</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
              >
                <option value="Software Engineer">Software Engineer</option>
                <option value="Web Developer">Web Developer</option>
                <option value="Full Stack Developer">Full Stack Developer</option>
                <option value="Frontend Developer">Frontend Developer</option>
                <option value="Backend Developer">Backend Developer</option>
                <option value="DevOps Engineer">DevOps Engineer</option>
                <option value="Mobile App Developer">Mobile App Developer</option>
                <option value="Data Analyst">Data Analyst</option>
                <option value="Data Scientist">Data Scientist</option>
                <option value="Machine Learning Engineer">Machine Learning Engineer</option>
                <option value="Cloud Architect">Cloud Architect</option>
                <option value="Product Manager">Product Manager</option>
                <option value="QA Engineer / SDET">QA Engineer / SDET</option>
                <option value="Cybersecurity Analyst">Cybersecurity Analyst</option>
                <option value="UI/UX Designer">UI/UX Designer</option>
                <option value="Database Administrator (DBA)">Database Administrator (DBA)</option>
                <option value="Systems Administrator">Systems Administrator</option>
                <option value="Network Engineer">Network Engineer</option>
                <option value="Embedded Systems Engineer">Embedded Systems/IoT Engineer</option>
                <option value="Blockchain Developer">Blockchain Developer</option>
                <option value="Game Developer">Game Developer</option>
                <option value="Business Analyst">Business Analyst</option>
                <option value="Technical Writer">Technical Writer</option>
              </select>
            </div>

            <div className="border border-dashed border-slate-700 hover:border-indigo-500/50 rounded-2xl p-6 text-center cursor-pointer transition-all relative">
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <span className="text-4xl block mb-2">📁</span>
              <span className="text-xs font-semibold text-slate-300">
                {file ? file.name : 'Choose PDF Resume'}
              </span>
              <p className="text-[10px] text-slate-500 mt-1">Accepts only PDF up to 5MB</p>
            </div>

            <button
              type="submit"
              disabled={loading || !file}
              className="w-full py-3 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 hover:scale-[1.01] transition-all text-sm flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
              ) : 'Scan & Analyze ATS ➔'}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: SCORING & DETAILS */}
        <div className="lg:col-span-2 space-y-6">
          {report ? (
            <div className="space-y-6 animate-in">
              {/* HEAD SCORE CARD */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 glass-panel rounded-3xl">
                <div className="flex flex-col items-center justify-center p-4 border-r border-slate-800/60">
                  <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">ATS Score</div>
                  <div className="text-5xl font-black mt-2 bg-clip-text text-transparent bg-grad-primary">{report.atsScore}%</div>
                  <div className="text-[10px] text-slate-500 mt-1">Keyword match rating</div>
                </div>
                <div className="flex flex-col items-center justify-center p-4">
                  <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Role Compatibility</div>
                  <div className="text-5xl font-black mt-2 text-cyan-400">{report.roleMatchScore}%</div>
                  <div className="text-[10px] text-slate-500 mt-1">Role requirements compliance</div>
                </div>
              </div>

              {/* IMPROVED SUMMARY */}
              <div className="p-6 glass-panel rounded-3xl">
                <h4 className="text-sm font-bold uppercase tracking-wider text-indigo-400 mb-2">AI-Improved Resume Summary</h4>
                <p className="text-sm leading-relaxed text-slate-300 italic">"{report.improvedSummary}"</p>
              </div>

              {/* SKILLS MATCH MATRIX */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 glass-panel rounded-3xl">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-emerald-400 mb-4">Matched Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {report.matchedSkills.map(s => (
                      <span key={s} className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950/20 text-emerald-400 border border-emerald-500/20">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="p-6 glass-panel rounded-3xl">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-rose-400 mb-4">Missing Keywords</h4>
                  <div className="flex flex-wrap gap-2">
                    {report.missingSkills.map(s => (
                      <span key={s} className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-950/20 text-rose-400 border border-rose-500/20">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* STRENGTHS & WEAKNESSES */}
              <div className="p-6 glass-panel rounded-3xl space-y-4">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-2">Strengths</h4>
                  <ul className="list-disc pl-5 text-sm text-slate-400 space-y-1">
                    {report.strengths.map((str, idx) => <li key={idx}>{str}</li>)}
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-2">Weaknesses</h4>
                  <ul className="list-disc pl-5 text-sm text-slate-400 space-y-1">
                    {report.weaknesses.map((w, idx) => <li key={idx}>{w}</li>)}
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-2">Suggestions</h4>
                  <ul className="list-disc pl-5 text-sm text-slate-400 space-y-1">
                    {report.suggestions.map((s, idx) => <li key={idx}>{s}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-64 glass-panel rounded-3xl flex items-center justify-center text-xs text-slate-500 italic text-center p-8 border border-dashed border-slate-800">
              Select a target role, upload a PDF resume, and click Scan to display complete compliance assessments.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ATSPage;
