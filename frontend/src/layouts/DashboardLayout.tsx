import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AIChatbot from '../components/AIChatbot';

const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleProfileClick = () => {
    if (user.role === 'candidate') {
      navigate('/profile');
    } else if (user.role === 'recruiter' || user.role === 'placement-officer') {
      navigate('/recruiter');
    } else if (user.role === 'admin') {
      navigate('/admin');
    }
  };

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: '📊', roles: ['candidate'] },
    { name: 'My Profile', path: '/profile', icon: '👤', roles: ['candidate'] },
    { name: 'Resume ATS', path: '/ats', icon: '📄', roles: ['candidate'] },
    { name: 'Coding Simulator', path: '/coding', icon: '💻', roles: ['candidate'] },
    { name: 'Practice Plan', path: '/practice', icon: '🎯', roles: ['candidate'] },
    { name: 'Roadmap', path: '/roadmap', icon: '🗺️', roles: ['candidate'] },
    { name: 'Recruiter Panel', path: '/recruiter', icon: '👥', roles: ['recruiter', 'placement-officer', 'admin'] },
    { name: 'Admin Console', path: '/admin', icon: '⚙️', roles: ['admin'] }
  ];

  const filteredLinks = navLinks.filter(link => link.roles.includes(user.role));

  return (
    <div className="flex h-screen bg-[#0a0b14] text-slate-100 overflow-hidden">
      <div className="bg-orbs"></div>
      
      {/* SIDEBAR */}
      <aside className="w-64 glass-panel border-r border-dark-border flex flex-col justify-between">
        <div className="p-6">
          <div className="flex items-center gap-3 cursor-pointer mb-8" onClick={() => navigate('/')}>
            <span className="text-2xl">🧠</span>
            <span className="text-xl font-bold tracking-wider font-sans bg-clip-text text-transparent bg-grad-primary">AI Interview</span>
          </div>
          
          <nav className="space-y-1">
            {filteredLinks.map(link => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-150 ${
                    isActive
                      ? 'bg-indigo-600/20 border-l-4 border-indigo-500 text-white font-semibold'
                      : 'text-slate-400 hover:bg-slate-800/40 hover:text-white'
                  }`}
                >
                  <span className="text-lg">{link.icon}</span>
                  <span className="text-sm">{link.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* PROFILE FOOTER */}
        <div className="p-6 border-t border-dark-border flex flex-col gap-4">
          <div 
            className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
            onClick={handleProfileClick}
          >
            <div className="h-10 w-10 rounded-full bg-grad-primary flex items-center justify-center font-bold text-white uppercase text-sm">
              {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div>
              <h4 className="text-sm font-semibold truncate max-w-[140px]">{user.name}</h4>
              <p className="text-xs text-slate-400 capitalize">{user.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-700/60 hover:bg-rose-950/20 hover:border-rose-500/30 hover:text-rose-400 text-sm font-medium transition-all duration-150"
          >
            Sign Out ➔
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 border-b border-dark-border px-8 flex items-center justify-end gap-6 bg-slate-900/10 backdrop-blur-md flex-shrink-0">
          {user.role === 'candidate' && profile && (
            <div className="flex items-center gap-2 text-xs border border-slate-800 bg-[#0f1020]/40 px-3 py-1.5 rounded-full">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <span className="text-slate-400">Profile Completion:</span>
              <span className="font-semibold text-emerald-400">{profile.profileCompletion}%</span>
            </div>
          )}
          <div className="text-sm font-medium text-slate-400">
            Current session: <span className="text-slate-100 font-semibold">{user.role.toUpperCase()} mode</span>
          </div>
        </header>

        <div className="flex-1 p-8 overflow-y-auto">
          {children}
        </div>
      </main>

      {/* AI CHATBOT COACH */}
      {user.role === 'candidate' && <AIChatbot />}
    </div>
  );
};

export default DashboardLayout;
