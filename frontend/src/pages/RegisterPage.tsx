import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('candidate');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const validatePassword = (pwd: string) => {
    if (pwd.length < 8) return 'Password must be at least 8 characters long.';
    if (!/[A-Z]/.test(pwd)) return 'Password must contain at least one uppercase letter.';
    if (!/[a-z]/.test(pwd)) return 'Password must contain at least one lowercase letter.';
    if (!/\d/.test(pwd)) return 'Password must contain at least one number.';
    if (!/[@$!%*?&#_]/.test(pwd)) return 'Password must contain at least one special character (@$!%*?&#_).';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    // Validate password
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setError(pwdErr);
      setLoading(false);
      return;
    }

    const res = await register(name, email, password, role);
    setLoading(false);

    if (res.success) {
      setSuccess('Account created successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } else {
      setError(res.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0b14] flex items-center justify-center relative overflow-hidden px-4">
      <div className="bg-orbs"></div>
      
      <div className="w-full max-w-md p-8 glass-panel rounded-3xl relative z-10 shadow-2xl">
        <div className="text-center mb-6">
          <span className="text-4xl">📝</span>
          <h2 className="text-3xl font-bold tracking-wider mt-3 font-sans">Create Account</h2>
          <p className="text-sm text-slate-400 mt-1">Configure your mock profile context</p>
        </div>

        {error && (
          <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-xs text-red-400 font-medium mb-5 text-center">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="p-3 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-xs text-emerald-400 font-medium mb-5 text-center">
            ✅ {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm text-slate-100 transition-all duration-150"
              placeholder="John Doe"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm text-slate-100 transition-all duration-150"
              placeholder="john@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm text-slate-100 transition-all duration-150"
              placeholder="••••••••"
              required
            />
            <span className="text-[10px] text-slate-500 block mt-1">Min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char</span>
          </div>

          <div>
            <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Select Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm text-slate-100 transition-all duration-150"
            >
              <option value="candidate">Candidate (Student)</option>
              <option value="recruiter">Recruiter</option>
              <option value="placement-officer">Placement Officer</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 hover:scale-[1.01] transition-all duration-150 text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
            ) : 'Create Account ➔'}
          </button>
        </form>

        <div className="text-center mt-6 text-xs text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
