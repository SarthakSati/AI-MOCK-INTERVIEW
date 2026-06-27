import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#0a0b14] text-slate-100 flex flex-col justify-between relative overflow-hidden">
      <div className="bg-orbs"></div>

      {/* HEADER */}
      <header className="h-20 border-b border-dark-border px-10 flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🧠</span>
          <span className="text-xl font-bold tracking-wider bg-clip-text text-transparent bg-grad-primary">AI Interview Prep</span>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition-all duration-200"
            >
              Go to Dashboard
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate('/login')}
                className="px-6 py-2.5 rounded-full hover:bg-slate-800/40 text-slate-300 font-semibold text-sm transition-all duration-200"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-6 py-2.5 rounded-full bg-grad-primary hover:opacity-90 font-semibold text-sm text-white shadow-lg shadow-indigo-500/20 transition-all duration-200"
              >
                Start Free
              </button>
            </>
          )}
        </div>
      </header>

      {/* HERO SECTION */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 max-w-5xl mx-auto py-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/5 text-xs text-indigo-400 font-medium mb-6 animate-pulse">
          <span className="h-2 w-2 rounded-full bg-indigo-400"></span>
          AI-Powered Placement Interview Platform
        </div>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6 leading-tight">
          Ace Your Next Interview with <br />
          <span className="bg-clip-text text-transparent bg-grad-primary">Real-Time AI Evaluations</span>
        </h1>
        <p className="text-lg text-slate-400 max-w-2xl mb-10 leading-relaxed">
          Upload your resume, get scanned against real ATS benchmarks, practice dynamically generated coding/behavioral questions, and receive detailed scoring rubrics.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-16">
          <button
            onClick={() => navigate(user ? '/dashboard' : '/register')}
            className="px-8 py-4 rounded-full bg-grad-primary hover:opacity-95 text-white font-bold shadow-xl shadow-indigo-600/35 hover:scale-105 transition-all duration-200"
          >
            🚀 Try AI Mock Interview
          </button>
          <button
            onClick={() => navigate('/login')}
            className="px-8 py-4 rounded-full border border-slate-700 bg-slate-900/10 backdrop-blur hover:bg-slate-800/40 text-slate-300 font-bold transition-all duration-200"
          >
            View Dashboard Demo
          </button>
        </div>

        {/* STATS GRID */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 w-full max-w-4xl border border-dark-border bg-dark-card/40 p-8 rounded-3xl backdrop-blur-md">
          <div>
            <div className="text-3xl font-extrabold bg-clip-text text-transparent bg-grad-primary">82%</div>
            <div className="text-xs text-slate-400 uppercase tracking-widest mt-1">Average ATS Score</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold bg-clip-text text-transparent bg-grad-primary">7+</div>
            <div className="text-xs text-slate-400 uppercase tracking-widest mt-1">Company Tracks</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold bg-clip-text text-transparent bg-grad-primary">Monaco</div>
            <div className="text-xs text-slate-400 uppercase tracking-widest mt-1">Coding Compiler</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold bg-clip-text text-transparent bg-grad-primary">AI</div>
            <div className="text-xs text-slate-400 uppercase tracking-widest mt-1">Adaptive Engine</div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="h-16 border-t border-dark-border px-10 flex items-center justify-between text-xs text-slate-500">
        <div>© 2026 AI Interview Prep. All rights reserved.</div>
        <div className="flex gap-6">
          <span className="hover:text-slate-300 cursor-pointer">Security Policy</span>
          <span className="hover:text-slate-300 cursor-pointer">API Docs</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
