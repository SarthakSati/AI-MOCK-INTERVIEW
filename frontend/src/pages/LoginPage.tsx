import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const role = await login(email, password);
    setLoading(false);

    if (role === 'candidate') {
      navigate('/dashboard');
    } else if (role === 'admin') {
      navigate('/admin');
    } else if (role === 'recruiter' || role === 'placement-officer') {
      navigate('/recruiter');
    } else if (role) {
      navigate('/dashboard');
    } else {
      setError('Invalid email or password combination. Please try again.');
    }
  };


  const fillCredentials = (userEmail: string) => {
    setEmail(userEmail);
    setPassword('SecureCandidate123!'); // matching seeder
  };

  return (
    <div className="min-h-screen bg-[#0a0b14] flex items-center justify-center relative overflow-hidden px-4">
      <div className="bg-orbs"></div>
      
      <div className="w-full max-w-md p-8 glass-panel rounded-3xl relative z-10 shadow-2xl">
        <div className="text-center mb-8">
          <span className="text-4xl">🔐</span>
          <h2 className="text-3xl font-bold tracking-wider mt-3 font-sans">Welcome Back</h2>
          <p className="text-sm text-slate-400 mt-1">Sign in to practice mock interviews</p>
        </div>

        {error && (
          <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-xs text-red-400 font-medium mb-6 text-center">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm text-slate-100 transition-all duration-150"
              placeholder="candidate@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm text-slate-100 transition-all duration-150"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 hover:scale-[1.01] active:scale-[0.99] transition-all duration-150 text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
            ) : 'Sign In ➔'}
          </button>
        </form>

        {/* MOCK ACCOUNTS LIST */}
        <div className="mt-8 pt-6 border-t border-slate-800 text-center">
          <p className="text-xs text-slate-400 mb-3 font-semibold uppercase tracking-widest">Demo Accounts (Click to Fill)</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              onClick={() => fillCredentials('candidate@example.com')}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-[10px] bg-slate-900/20 text-indigo-400 font-medium hover:border-indigo-500/45 transition-all"
            >
              Candidate
            </button>
            <button
              onClick={() => {
                setEmail('recruiter@example.com');
                setPassword('SecureHr123!');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-[10px] bg-slate-900/20 text-indigo-400 font-medium hover:border-indigo-500/45 transition-all"
            >
              Recruiter
            </button>
            <button
              onClick={() => {
                setEmail('admin@example.com');
                setPassword('SecureAdmin123!');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-[10px] bg-slate-900/20 text-indigo-400 font-medium hover:border-indigo-500/45 transition-all"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="text-center mt-6 text-xs text-slate-400">
          Don't have an account?{' '}
          <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-medium">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
