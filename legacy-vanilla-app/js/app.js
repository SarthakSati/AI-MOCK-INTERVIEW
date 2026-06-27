// ============================================================
// app.js — Router, State Management, Global Utilities
// ============================================================

const App = (() => {
  // ── Storage versioning: bump this to wipe stale cached data ──
  const STORAGE_VERSION = 'v2';
  if (localStorage.getItem('aiprep_version') !== STORAGE_VERSION) {
    // Clear old cached user name/initials but keep sessions history
    const old = JSON.parse(localStorage.getItem('aiprep_user') || 'null');
    const cleanUser = { name: '', initials: '', sessions: old ? (old.sessions || []) : [] };
    localStorage.setItem('aiprep_user', JSON.stringify(cleanUser));
    localStorage.setItem('aiprep_version', STORAGE_VERSION);
  }

  // ── State ──
  const state = {
    currentPage: 'landing',
    user: (() => {
      const stored = JSON.parse(localStorage.getItem('aiprep_user') || 'null');
      const token = localStorage.getItem('aiprep_token') || '';
      let role = 'candidate';
      let name = '';
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          role = payload.role || 'candidate';
          name = payload.name || '';
        } catch (e) {}
      }
      return { name, initials: name ? name.split(' ').map(n=>n[0]).join('').toUpperCase() : 'GU', role, token, sessions: stored ? (stored.sessions || []) : [] };
    })(),
    resume: null,
    parsedData: null,
    selectedRole: null,
    interviewData: null,
    reportData: null,
    customization: {
      expLevel: 'Fresher',
      companyTrack: 'Standard',
      personality: 'Friendly',
      language: 'English',
      roundType: 'standard',
      voiceMode: true
    }
  };

  // ── Pages ──
  const pages = ['landing','upload','matching','interview','report','dashboard','auth','recruiter','admin','discussion'];

  function getAccountRole() {
    const token = state.user.token || localStorage.getItem('aiprep_token') || '';
    if (!token) return 'guest';
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.role || 'candidate';
    } catch (e) {
      return 'candidate';
    }
  }

  function navigate(page, data = {}) {
    // Permission check for Recruiter & Admin pages based on true token credentials
    const authRole = getAccountRole();
    if (authRole !== 'guest') {
      if (page === 'recruiter' && authRole === 'candidate') {
        toast('❌ Access Denied: Insufficient Permissions.', 'error');
        if (state.currentPage !== 'dashboard') {
          navigate('dashboard');
        }
        return;
      }
      if (page === 'admin' && authRole !== 'admin') {
        toast('❌ Access Denied: Insufficient Permissions.', 'error');
        if (state.currentPage !== 'dashboard') {
          navigate('dashboard');
        }
        return;
      }
    }

    pages.forEach(p => {
      const el = document.getElementById(`page-${p}`);
      if (el) el.classList.add('hidden');
    });
    const target = document.getElementById(`page-${page}`);
    if (target) {
      target.classList.remove('hidden');
      target.classList.add('animate-in');
      setTimeout(() => target.classList.remove('animate-in'), 600);
    }
    state.currentPage = page;
    Object.assign(state, data);
    updateNavLinks(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Trigger page-specific init
    if (page === 'matching' && state.parsedData) MatchingPage.render();
    if (page === 'interview' && state.selectedRole) InterviewPage.init();
    if (page === 'report' && state.reportData) ReportPage.render();
    if (page === 'dashboard') DashboardPage.render();
    if (page === 'recruiter') RecruiterPage.render();
    if (page === 'admin') AdminPage.render();
    if (page === 'discussion') GroupDiscussionPage.init();
  }

  function updateNavLinks(page) {
    document.querySelectorAll('.nav-link').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
    
    // Hide/show recruiter/admin links based on active role permissions
    const recLink = document.getElementById('nav-recruiter');
    const admLink = document.getElementById('nav-admin');
    if (recLink) recLink.classList.toggle('hidden', state.user.role === 'candidate');
    if (admLink) admLink.classList.toggle('hidden', state.user.role !== 'admin');

    // Update custom dropdown options visibility based on true account permissions
    const optCandidate = document.getElementById('rbac-opt-candidate');
    const optRecruiter = document.getElementById('rbac-opt-recruiter');
    const optAdmin = document.getElementById('rbac-opt-admin');
    const authRole = getAccountRole();

    if (optCandidate) optCandidate.style.display = 'flex';
    if (optRecruiter) {
      optRecruiter.style.display = (authRole === 'guest' || authRole === 'recruiter' || authRole === 'admin') ? 'flex' : 'none';
    }
    if (optAdmin) {
      optAdmin.style.display = (authRole === 'guest' || authRole === 'admin') ? 'flex' : 'none';
    }

    const userEl = document.getElementById('nav-user-name');
    const initEl = document.getElementById('nav-user-initials');
    const name = state.user.token ? (state.parsedData?.name || state.user.name || '') : '';
    if (userEl) userEl.textContent = name || 'Guest User';
    if (initEl) initEl.textContent = name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2) : 'GU';

    // Toggle logout button visibility
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.style.display = state.user.token ? 'inline-flex' : 'none';
    }
  }

  // ── Toast Notifications ──
  function toast(msg, type = 'info') {
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const container = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
    container.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(120%)'; t.style.transition = 'all 0.4s ease'; setTimeout(() => t.remove(), 400); }, 3500);
  }

  // ── Auth Page Controllers ──
  let isSignUpMode = false;
  function toggleAuthMode() {
    isSignUpMode = !isSignUpMode;
    document.getElementById('auth-title').innerHTML = isSignUpMode ? '📝 Create <span class="gradient-text">Account</span>' : '🔐 Enterprise <span class="gradient-text">Sign In</span>';
    document.getElementById('auth-subtitle').textContent = isSignUpMode ? 'Register a new profile and configure your role permissions.' : 'Access your personalized candidate prep logs or recruiter dashboard.';
    document.getElementById('auth-submit-btn').textContent = isSignUpMode ? 'Create Account' : 'Sign In';
    document.getElementById('auth-toggle-text').textContent = isSignUpMode ? 'Already have an account?' : "Don't have an account?";
    document.getElementById('auth-toggle-btn').textContent = isSignUpMode ? 'Sign In' : 'Create Account';
    document.getElementById('auth-role-group').style.display = isSignUpMode ? 'block' : 'none';
    
    const hint = document.getElementById('auth-password-hint');
    if (hint) {
      hint.style.display = isSignUpMode ? 'block' : 'none';
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value.trim();
    const role = document.getElementById('auth-role').value;
    
    if (isSignUpMode) {
      const passwordErr = validatePasswordStrength(password);
      if (passwordErr) {
        toast('⚠️ ' + passwordErr, 'error');
        return;
      }
      // Mock signup name from email prefix
      const name = email.split('@')[0].replace(/[-_.]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const res = await DB.registerUser(name, email, password, role);
      if (res.success) {
        toast('🚀 Account created! Please sign in.', 'success');
        toggleAuthMode();
      } else {
        toast('❌ Registration failed: ' + res.error, 'error');
      }
    } else {
      const res = await DB.loginUser(email, password);
      if (res.success) {
        state.user.name = res.user.name;
        state.user.email = res.user.email;
        state.user.role = res.user.role;
        state.user.token = res.user.token;
        state.user.initials = res.user.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);
        
        // Fetch real history for this logged-in user
        const sess = await DB.getSessions(email);
        state.user.sessions = sess || [];
        saveUser();
        
        toast(`👋 Welcome back, ${res.user.name}!`, 'success');
        switchRole(res.user.role);
      } else {
        toast('❌ Error: ' + res.error, 'error');
      }
    }
  }

  function switchRole(role) {
    const authRole = getAccountRole();
    if (authRole !== 'guest') {
      if (role === 'recruiter' && authRole === 'candidate') {
        toast('❌ Access Denied: Insufficient Permissions.', 'error');
        return;
      }
      if (role === 'admin' && authRole !== 'admin') {
        toast('❌ Access Denied: Insufficient Permissions.', 'error');
        return;
      }
    }

    state.user.role = role;
    
    // Update custom dropdown trigger label & icon
    const icons = { candidate: '🎓', recruiter: '👥', admin: '⚙️' };
    const labels = { candidate: 'Candidate', recruiter: 'Recruiter', admin: 'Admin' };
    
    const iconEl = document.getElementById('rbac-active-icon');
    const labelEl = document.getElementById('rbac-active-label');
    if (iconEl) iconEl.textContent = icons[role] || '🎓';
    if (labelEl) labelEl.textContent = labels[role] || 'Candidate';
    
    const roleLabel = document.getElementById('nav-user-role-label');
    if (roleLabel) roleLabel.textContent = role.charAt(0).toUpperCase() + role.slice(1);
    
    updateNavLinks(state.currentPage);
    
    // Close dropdown
    const dropdown = document.getElementById('rbac-dropdown');
    if (dropdown) dropdown.classList.remove('open');
    
    if (role === 'candidate') {
      navigate('dashboard');
    } else if (role === 'recruiter') {
      navigate('recruiter');
    } else if (role === 'admin') {
      navigate('admin');
    }
    DB.addLog(`Switched view context to role: ${role}`);
  }

  function toggleRbacDropdown(e) {
    if (e) e.stopPropagation();
    const dropdown = document.getElementById('rbac-dropdown');
    if (dropdown) dropdown.classList.toggle('open');
  }

  // Close dropdown if clicked outside
  window.addEventListener('click', (e) => {
    const dropdown = document.getElementById('rbac-dropdown');
    if (dropdown && !dropdown.contains(e.target)) {
      dropdown.classList.remove('open');
    }
  });

  // ── Utility ──
  function formatDate(d) {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function randomBetween(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
  function saveUser() { localStorage.setItem('aiprep_user', JSON.stringify(state.user)); }

  // ── Theme management ──
  let activeTheme = localStorage.getItem('aiprep_theme') || 'dark';
  if (activeTheme === 'light') {
    document.body.classList.add('light-theme');
  }

  function toggleTheme() {
    activeTheme = activeTheme === 'dark' ? 'light' : 'dark';
    if (activeTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
    localStorage.setItem('aiprep_theme', activeTheme);
    
    // Update Monaco theme dynamically if active
    if (typeof monaco !== 'undefined' && monacoEditor) {
      monaco.editor.setTheme(activeTheme === 'light' ? 'vs' : 'vs-dark');
    }
    
    toast(`🌓 Switched to ${activeTheme} theme!`, 'success');
  }

  // ── Logout ──
  function logout() {
    localStorage.removeItem('aiprep_token');
    state.user = { name: '', initials: 'GU', role: 'candidate', token: '', sessions: [] };
    saveUser();
    toast('🔒 Signed out successfully.', 'success');
    switchRole('candidate');
  }

  function handleUserNav() {
    if (state.user.token) {
      if (state.user.role === 'recruiter') {
        navigate('recruiter');
      } else if (state.user.role === 'admin') {
        navigate('admin');
      } else {
        navigate('dashboard');
      }
    } else {
      navigate('auth');
    }
  }

  function validatePasswordStrength(password) {
    if (password.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    if (!/[A-Z]/.test(password)) {
      return "Password must contain at least one uppercase letter.";
    }
    if (!/[a-z]/.test(password)) {
      return "Password must contain at least one lowercase letter.";
    }
    if (!/\d/.test(password)) {
      return "Password must contain at least one number.";
    }
    if (!/[@$!%*?&#_]/.test(password)) {
      return "Password must contain at least one special character (@$!%*?&#_).";
    }
    return null;
  }

  return { state, navigate, toast, formatDate, randomBetween, sleep, saveUser, toggleAuthMode, handleAuthSubmit, switchRole, toggleTheme, logout, toggleRbacDropdown, handleUserNav };
  })();


// ============================================================
// data.js — Questions, Roles, Skills Bank
// ============================================================
const Data = (() => {
  const roles = {
    'data-analyst': {
      id: 'data-analyst', title: 'Data Analyst', icon: '📊',
      color: '#06b6d4', gradient: 'linear-gradient(135deg,#06b6d4,#6366f1)',
      desc: 'Transform raw data into actionable business insights.',
      skills: ['SQL','Python','Excel','Tableau','Power BI','Statistics','Data Visualization','ETL','R','Machine Learning'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'da-t1', text:'Explain the difference between INNER JOIN, LEFT JOIN, RIGHT JOIN, and FULL OUTER JOIN. When would you use each?', type:'Conceptual', hint:'Think about result set size and NULL handling.' },
            { id:'da-t2', text:'You have a sales dataset with 10 million rows. How would you optimize a slow SQL query that\'s taking 45 seconds to run?', type:'Problem Solving', hint:'Consider indexing, query structure, and partitioning.' },
            { id:'da-t3', text:'Describe how you would handle missing data in a dataset. What are the different strategies and when would you use each?', type:'Technical', hint:'Mean/median imputation, forward fill, deletion, or model-based.' },
            { id:'da-t4', text:'Explain the difference between supervised and unsupervised machine learning with examples relevant to data analysis.', type:'Conceptual', hint:'Classification vs clustering use cases.' },
            { id:'da-t5', text:'How would you design a dashboard to track e-commerce KPIs? What metrics would you include and why?', type:'Design', hint:'Think about conversion rate, AOV, customer retention, funnel.' },
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'da-h1', text:'Tell me about a time you discovered a critical error in your data analysis after it had been presented to stakeholders. How did you handle it?', type:'Behavioral', hint:'Use the STAR method: Situation, Task, Action, Result.' },
            { id:'da-h2', text:'Describe a situation where you had to explain complex data findings to a non-technical audience. What approach did you take?', type:'Behavioral', hint:'Mention tools used, simplification techniques, and outcome.' },
            { id:'da-h3', text:'How do you prioritize when you have multiple data requests from different stakeholders with competing deadlines?', type:'Situational', hint:'Talk about communication, prioritization frameworks, and negotiation.' },
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'da-a1', text:'A company\'s revenue grew from $2.4M to $3.6M over 3 years. What is the Compound Annual Growth Rate (CAGR)?', type:'Quantitative', hint:'CAGR = (End/Start)^(1/years) - 1' },
            { id:'da-a2', text:'If 60% of customers who viewed a product page made a purchase, and the site had 5,000 views, how many purchases were made? If the average order value was $45, what was total revenue?', type:'Quantitative', hint:'Calculate conversions first, then multiply by AOV.' },
            { id:'da-a3', text:'In a normal distribution, 68% of data falls within 1 standard deviation. If the mean is 100 and SD is 15, what range contains 95% of the data?', type:'Statistical', hint:'Remember the empirical rule: 68-95-99.7' },
          ]
        }
      }
    },

    'web-developer': {
      id: 'web-developer', title: 'Web Developer', icon: '🌐',
      color: '#8b5cf6', gradient: 'linear-gradient(135deg,#8b5cf6,#6366f1)',
      desc: 'Build responsive, performant, and beautiful web applications.',
      skills: ['HTML','CSS','JavaScript','React','Node.js','REST APIs','Git','SQL','TypeScript','MongoDB'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'wd-t1', text:'Explain the concept of event delegation in JavaScript. How does it improve performance and how would you implement it?', type:'Conceptual', hint:'Think about event bubbling and dynamic content.' },
            { id:'wd-t2', text:'What is the Virtual DOM in React? How does React\'s reconciliation algorithm work and why is it efficient?', type:'Technical', hint:'Compare diffing algorithm to direct DOM manipulation.' },
            { id:'wd-t3', text:'You\'re building a high-traffic web app. Describe your approach to frontend performance optimization.', type:'Problem Solving', hint:'Code splitting, lazy loading, caching, CDN, image optimization.' },
            { id:'wd-t4', text:'Explain CORS. How would you configure it on a Node.js/Express backend and what security implications does it have?', type:'Technical', hint:'Origin policies, preflight requests, headers.' },
            { id:'wd-t5', text:'Design the data model and API endpoints for a social media feed feature with likes, comments, and infinite scroll.', type:'Design', hint:'Think about pagination cursor, denormalization, and real-time updates.' },
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'wd-h1', text:'Describe a technically challenging project you\'ve worked on. What made it challenging and how did you overcome the obstacles?', type:'Behavioral', hint:'Show problem-solving process, not just the outcome.' },
            { id:'wd-h2', text:'Tell me about a time you had a disagreement with a team member about a technical approach. How was it resolved?', type:'Behavioral', hint:'Focus on collaboration and constructive resolution.' },
            { id:'wd-h3', text:'How do you stay up-to-date with the rapidly evolving JavaScript ecosystem? Give an example of a new technology you recently adopted.', type:'Situational', hint:'Mention specific resources, communities, and learning approach.' },
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'wd-a1', text:'What is the time complexity of: a nested loop searching a 2D array of n×n, a binary search, and bubble sort? Explain Big O notation.', type:'Algorithmic', hint:'O(n²), O(log n), O(n²) — explain what they mean practically.' },
            { id:'wd-a2', text:'A web page loads in 4.2 seconds. After optimization, it loads in 1.8 seconds. What is the percentage improvement? Why does this matter for user retention?', type:'Quantitative', hint:'Percentage change = (old-new)/old × 100. Think about bounce rates.' },
            { id:'wd-a3', text:'You need to implement a caching strategy. Cache hits take 10ms, misses take 500ms. If your hit rate is 80%, what\'s the average response time?', type:'Technical', hint:'Weighted average: 0.8×10 + 0.2×500.' },
          ]
        }
      }
    },

    'software-engineer': {
      id: 'software-engineer', title: 'Software Engineer', icon: '⚙️',
      color: '#f59e0b', gradient: 'linear-gradient(135deg,#f59e0b,#f43f5e)',
      desc: 'Design and build scalable, robust software systems.',
      skills: ['Java','Python','C++','Data Structures','Algorithms','System Design','OOP','Git','SQL','Cloud'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'se-t1', text:'Implement a function to find the longest substring without repeating characters. Analyze its time and space complexity.', type:'Coding', hint:'Sliding window approach with a HashSet — O(n) time.' },
            { id:'se-t2', text:'Design a URL shortening service like bit.ly. What are the key components, database schema, and how would you handle 100M URLs?', type:'System Design', hint:'Hashing, base62 encoding, database sharding, CDN for redirects.' },
            { id:'se-t3', text:'Explain SOLID principles with real-world examples. How do they improve software maintainability?', type:'Conceptual', hint:'Single Responsibility, Open/Closed, Liskov, Interface Segregation, Dependency Inversion.' },
            { id:'se-t4', text:'You have a production server experiencing memory leaks. Describe your debugging process step-by-step.', type:'Problem Solving', hint:'Profilers, heap dumps, GC logs, monitoring tools, systematic elimination.' },
            { id:'se-t5', text:'Compare microservices vs monolithic architecture. When would you choose one over the other and what are the migration strategies?', type:'Architecture', hint:'Consider team size, scaling needs, operational complexity.' },
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'se-h1', text:'Tell me about the most complex system you\'ve designed or worked on. What were the key architectural decisions and trade-offs?', type:'Behavioral', hint:'Show architectural thinking and decision-making process.' },
            { id:'se-h2', text:'Describe a time when you had to meet a very tight deadline. How did you manage the pressure while maintaining code quality?', type:'Behavioral', hint:'Prioritization, communication with stakeholders, technical debt trade-offs.' },
            { id:'se-h3', text:'How do you approach code reviews, both as a reviewer and as the person being reviewed? What makes a good code review?', type:'Situational', hint:'Constructive feedback culture, what to look for in reviews.' },
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'se-a1', text:'Given an array [3, 1, 4, 1, 5, 9, 2, 6], find the two numbers that sum to 10 using the most efficient algorithm. What is its complexity?', type:'Algorithmic', hint:'HashMap approach: O(n) time, O(n) space.' },
            { id:'se-a2', text:'A distributed system processes 1000 requests/second. Each request takes 50ms. How many concurrent workers do you need? What happens if latency spikes to 200ms?', type:'Systems', hint:'Little\'s Law: N = λ × W (throughput × latency).' },
            { id:'se-a3', text:'You\'re doing code review and find a nested loop of O(n³) processing 10,000 items. It takes 2 minutes now. If optimized to O(n log n), estimate the new time.', type:'Quantitative', hint:'Compare n³ vs n·log(n) for n=10,000 — massive difference.' },
          ]
        }
      }
    },

    'data-scientist': {
      id: 'data-scientist', title: 'Data Scientist', icon: '🧠',
      color: '#ec4899', gradient: 'linear-gradient(135deg,#ec4899,#8b5cf6)',
      desc: 'Build predictive models and extract value from complex datasets.',
      skills: ['Python','Machine Learning','Deep Learning','SQL','TensorFlow','PyTorch','NLP','Statistics','Data Modeling'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'ds-t1', text:'Explain the bias-variance tradeoff. How do you detect if a model is overfitting, and what techniques would you use to prevent it?', type:'Conceptual', hint:'Mention regularization, cross-validation, and pruning.' },
            { id:'ds-t2', text:'Describe how Gradient Boosting works. How does it differ from Random Forest?', type:'Technical', hint:'Sequential vs parallel ensemble methods.' },
            { id:'ds-t3', text:'How would you approach a dataset with highly imbalanced classes for a fraud detection model?', type:'Problem Solving', hint:'SMOTE, class weights, precision-recall metrics.' }
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'ds-h1', text:'Tell me about a time your model failed in production. How did you handle it?', type:'Behavioral', hint:'Focus on accountability and learning.' }
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'ds-a1', text:'You have a 10x10 grid. You can only move right and down. How many unique paths from top-left to bottom-right?', type:'Algorithmic', hint:'Combinatorics: C(18,9).' }
          ]
        }
      }
    },

    'devops-engineer': {
      id: 'devops-engineer', title: 'DevOps Engineer', icon: '🚀',
      color: '#10b981', gradient: 'linear-gradient(135deg,#10b981,#3b82f6)',
      desc: 'Streamline development pipelines and manage infrastructure.',
      skills: ['Linux','Docker','Kubernetes','CI/CD','AWS','Terraform','Ansible','Bash','Git'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'dv-t1', text:'Explain the difference between Docker and Kubernetes. When would you use each?', type:'Conceptual', hint:'Containerization vs Orchestration.' },
            { id:'dv-t2', text:'Walk me through a typical CI/CD pipeline. What stages and tools would you include?', type:'Technical', hint:'Build, Test, Deploy using Jenkins/GitLab CI.' },
            { id:'dv-t3', text:'How do you achieve zero-downtime deployments?', type:'Problem Solving', hint:'Blue-green deployments or rolling updates.' }
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'dv-h1', text:'Describe a situation where a production deployment caused an outage. How did you resolve it?', type:'Behavioral', hint:'Incident management and post-mortems.' }
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'dv-a1', text:'A server fills 10GB of logs per day. You have 500GB storage. If a cleanup script removes 5GB every night, how many days until the disk is full?', type:'Quantitative', hint:'Net growth is 5GB/day.' }
          ]
        }
      }
    },

    'cloud-architect': {
      id: 'cloud-architect', title: 'Cloud Architect', icon: '☁️',
      color: '#0ea5e9', gradient: 'linear-gradient(135deg,#0ea5e9,#2563eb)',
      desc: 'Design highly available, scalable cloud architectures.',
      skills: ['AWS','Azure','GCP','System Design','Serverless','Networking','Security','Kubernetes'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'ca-t1', text:'Design a highly available web architecture in AWS for an e-commerce site.', type:'System Design', hint:'VPC, ALB, Auto Scaling, Multi-AZ RDS.' },
            { id:'ca-t2', text:'What is Serverless computing? What are the cold start issues and how do you mitigate them?', type:'Conceptual', hint:'Lambda concurrency and provisioned capacity.' },
            { id:'ca-t3', text:'How do you securely manage secrets and credentials in the cloud?', type:'Security', hint:'AWS Secrets Manager, KMS, IAM Roles.' }
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'ca-h1', text:'Tell me about a time you had to convince stakeholders to migrate to a new cloud architecture.', type:'Behavioral', hint:'Cost-benefit analysis and technical persuasion.' }
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'ca-a1', text:'If instance A costs $0.10/hr and instance B costs $0.05/hr but takes twice as long, which is cheaper for a 10-hour task?', type:'Quantitative', hint:'They cost exactly the same.' }
          ]
        }
      }
    },

    'cybersecurity-analyst': {
      id: 'cybersecurity-analyst', title: 'Cybersecurity Analyst', icon: '🛡️',
      color: '#ef4444', gradient: 'linear-gradient(135deg,#ef4444,#b91c1c)',
      desc: 'Protect networks and systems from security threats.',
      skills: ['Penetration Testing','Network Security','Cryptography','SIEM','Incident Response','OWASP','Python','Linux'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'cs-t1', text:'Explain the difference between Cross-Site Scripting (XSS) and Cross-Site Request Forgery (CSRF).', type:'Conceptual', hint:'Code injection vs unauthorized action.' },
            { id:'cs-t2', text:'Walk me through your incident response process if a server is breached.', type:'Technical', hint:'Preparation, Identification, Containment, Eradication, Recovery.' },
            { id:'cs-t3', text:'What is the difference between symmetric and asymmetric encryption? Give examples of both.', type:'Cryptography', hint:'AES vs RSA, shared key vs public/private pair.' }
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'cs-h1', text:'How do you handle a situation where a developer refuses to fix a security vulnerability because it delays the release?', type:'Behavioral', hint:'Risk assessment and communication.' }
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'cs-a1', text:'A hacker can try 1000 passwords a second. A password is 4 digits. How long maximum to crack it?', type:'Quantitative', hint:'10,000 combinations / 1000 = 10 seconds.' }
          ]
        }
      }
    },

    'mobile-developer': {
      id: 'mobile-developer', title: 'Mobile Developer', icon: '📱',
      color: '#84cc16', gradient: 'linear-gradient(135deg,#84cc16,#22c55e)',
      desc: 'Build native and cross-platform mobile applications.',
      skills: ['Swift','Kotlin','React Native','Flutter','iOS','Android','REST API','SQLite'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'md-t1', text:'Explain the lifecycle of an Android Activity or iOS UIViewController.', type:'Conceptual', hint:'onCreate/onStart/onResume vs viewDidLoad/viewWillAppear.' },
            { id:'md-t2', text:'How do you manage state in a React Native or Flutter application?', type:'Technical', hint:'Redux, Context API, Provider, or Bloc.' },
            { id:'md-t3', text:'What strategies do you use to prevent memory leaks in mobile apps?', type:'Problem Solving', hint:'Weak references, avoiding retain cycles, clearing observers.' }
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'md-h1', text:'Tell me about a time your app was rejected from the App Store/Play Store. What did you do?', type:'Behavioral', hint:'Compliance, quick fixes, communication with review team.' }
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'md-a1', text:'If an app drains 2% battery every 5 minutes, how long until a full battery dies?', type:'Quantitative', hint:'2% in 5 min -> 100% in 250 mins (4 hours 10 mins).' }
          ]
        }
      }
    },

    'ui-ux-designer': {
      id: 'ui-ux-designer', title: 'UI/UX Designer', icon: '🎨',
      color: '#f97316', gradient: 'linear-gradient(135deg,#f97316,#eab308)',
      desc: 'Design beautiful and intuitive user interfaces and experiences.',
      skills: ['Figma','Adobe XD','Wireframing','Prototyping','User Research','HTML','CSS'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'ux-t1', text:'What is the difference between UI and UX? How do they complement each other?', type:'Conceptual', hint:'Visuals vs Journey/Functionality.' },
            { id:'ux-t2', text:'Walk me through your design process from ideation to final handoff.', type:'Technical', hint:'Research, Wireframe, Prototype, Testing, Handoff.' },
            { id:'ux-t3', text:'How do you ensure your designs are accessible (WCAG compliant)?', type:'Problem Solving', hint:'Color contrast, font sizes, alt text, keyboard navigation.' }
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'ux-h1', text:'Describe a time you received harsh feedback on a design. How did you iterate?', type:'Behavioral', hint:'Ego detachment and user-centric iteration.' }
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'ux-a1', text:'A button has a 40px height. To maintain a 1.618 golden ratio, what should its width be?', type:'Quantitative', hint:'40 * 1.618 = 64.72px.' }
          ]
        }
      }
    },

    'qa-engineer': {
      id: 'qa-engineer', title: 'QA Engineer', icon: '🧪',
      color: '#a855f7', gradient: 'linear-gradient(135deg,#a855f7,#db2777)',
      desc: 'Ensure software quality through automated and manual testing.',
      skills: ['Selenium','Cypress','Jest','JUnit','API Testing','Postman','Agile','Python','Java'],
      rounds: {
        technical: {
          name: 'Technical', icon: '💻', color: 'cyan',
          questions: [
            { id:'qa-t1', text:'What is the difference between Unit Testing, Integration Testing, and End-to-End Testing?', type:'Conceptual', hint:'Scope and isolation levels.' },
            { id:'qa-t2', text:'How do you handle flaky automated tests in a CI/CD pipeline?', type:'Technical', hint:'Isolation, retry logic, identifying race conditions.' },
            { id:'qa-t3', text:'Write a test plan for a login page. What edge cases would you test?', type:'Problem Solving', hint:'Empty fields, SQL injection, invalid formats, rate limiting.' }
          ]
        },
        hr: {
          name: 'HR/Behavioral', icon: '🤝', color: 'violet',
          questions: [
            { id:'qa-h1', text:'How do you report a critical bug to a developer who insists "it works on my machine"?', type:'Behavioral', hint:'Providing clear reproduction steps and environments.' }
          ]
        },
        aptitude: {
          name: 'Aptitude', icon: '🧮', color: 'emerald',
          questions: [
            { id:'qa-a1', text:'You need to test an input that accepts numbers 1 to 100. Using Boundary Value Analysis, what numbers do you test?', type:'Quantitative', hint:'0, 1, 2, 99, 100, 101.' }
          ]
        }
      }
    }
  };

  const skillKeywords = {
    'SQL': ['sql','mysql','postgresql','sqlite','database','query','join','select'],
    'Python': ['python','pandas','numpy','scikit','sklearn','matplotlib','seaborn','django','flask'],
    'JavaScript': ['javascript','js','node','react','vue','angular','typescript','jquery','express'],
    'Java': ['java','spring','maven','gradle','hibernate','jvm'],
    'Machine Learning': ['machine learning','ml','deep learning','neural','tensorflow','pytorch','ai','nlp'],
    'Data Visualization': ['tableau','power bi','d3','matplotlib','seaborn','visualization','dashboard'],
    'HTML': ['html','html5'],
    'CSS': ['css','css3','sass','scss','tailwind','bootstrap','flexbox','grid'],
    'React': ['react','reactjs','redux','hooks','jsx'],
    'Node.js': ['node','nodejs','express','npm'],
    'MongoDB': ['mongodb','mongoose','nosql'],
    'Git': ['git','github','gitlab','version control'],
    'Cloud': ['aws','azure','gcp','cloud','docker','kubernetes','devops','ci/cd'],
    'Excel': ['excel','spreadsheet','pivot','vlookup'],
    'Statistics': ['statistics','regression','hypothesis','probability','distribution','bayesian'],
    'C++': ['c++','cpp'],
    'System Design': ['system design','architecture','scalability','microservices','distributed'],
    'REST APIs': ['rest','api','restful','http','json','endpoint','swagger'],
    'TypeScript': ['typescript','ts'],
  };

  const sampleResumes = [
    { name: 'Alex Chen', experience: '2 Years', education: 'B.Tech Computer Science', email: 'alex@example.com',
      rawSkills: ['python','sql','machine learning','tableau','pandas','numpy','statistics','excel','data visualization','matplotlib'],
      projects: ['Sales forecasting model (Python, scikit-learn)','Interactive KPI dashboard (Tableau)','ETL pipeline automation'],
      certifications: ['Google Data Analytics Professional','SQL Advanced - HackerRank']
    },
    { name: 'Priya Sharma', experience: '3 Years', education: 'B.E. Information Technology', email: 'priya@example.com',
      rawSkills: ['javascript','react','node.js','html','css','mongodb','git','rest api','typescript','express'],
      projects: ['E-commerce platform (React + Node)','Real-time chat app (Socket.io)','Portfolio website'],
      certifications: ['AWS Cloud Practitioner','Meta Front-End Developer']
    },
    { name: 'Rajan Kumar', experience: '4 Years', education: 'M.Tech Software Engineering', email: 'rajan@example.com',
      rawSkills: ['java','python','system design','data structures','algorithms','c++','git','sql','docker','spring boot'],
      projects: ['Distributed cache system','Microservices migration','Algorithm optimization library'],
      certifications: ['Oracle Java SE 11','LeetCode Top 100']
    }
  ];

  return { roles, skillKeywords, sampleResumes };
})();
