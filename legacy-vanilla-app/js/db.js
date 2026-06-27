// ============================================================
// db.js — MongoDB Atlas Data API Service Layer
// All database operations go through this module.
// Falls back to localStorage when Atlas is not configured.
// ============================================================

const DB = (() => {

  // ── Core request helper ─────────────────────────────────────
  async function request(action, body) {
    if (!MongoConfig.isConfigured) {
      throw new Error('MongoDB Atlas not configured. Using localStorage fallback.');
    }
    const url = `${MongoConfig.BASE_URL}/${action}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': MongoConfig.API_KEY,
      },
      body: JSON.stringify({
        dataSource: 'Cluster0',          // your Atlas cluster name
        database: MongoConfig.DATABASE,
        ...body,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Atlas API error ${res.status}: ${err}`);
    }
    return res.json();
  }

  // ── Connection test ─────────────────────────────────────────
  async function testConnection() {
    try {
      await request('find', {
        collection: MongoConfig.COLLECTIONS.USERS,
        filter: {}, limit: 1,
      });
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  // ── User operations ─────────────────────────────────────────
  async function saveUser(userData) {
    const doc = {
      ...userData,
      updatedAt: new Date().toISOString(),
    };
    try {
      const existing = await request('findOne', {
        collection: MongoConfig.COLLECTIONS.USERS,
        filter: { email: userData.email },
      });

      if (existing.document) {
        // Update existing user
        await request('updateOne', {
          collection: MongoConfig.COLLECTIONS.USERS,
          filter: { email: userData.email },
          update: { $set: doc },
        });
      } else {
        // Insert new user
        doc.createdAt = new Date().toISOString();
        await request('insertOne', {
          collection: MongoConfig.COLLECTIONS.USERS,
          document: doc,
        });
      }

      // Always mirror to localStorage as offline cache
      localStorage.setItem('aiprep_user', JSON.stringify(userData));
      return { success: true };
    } catch (e) {
      console.warn('Atlas save failed, using localStorage:', e.message);
      localStorage.setItem('aiprep_user', JSON.stringify(userData));
      return { success: false, fallback: true, error: e.message };
    }
  }

  async function getUser(email) {
    try {
      const res = await request('findOne', {
        collection: MongoConfig.COLLECTIONS.USERS,
        filter: { email },
      });
      return res.document || null;
    } catch (e) {
      // Fallback to localStorage
      return JSON.parse(localStorage.getItem('aiprep_user') || 'null');
    }
  }

  // ── Resume operations ───────────────────────────────────────
  async function saveResume(parsedData) {
    const doc = {
      candidateName: parsedData.name,
      email: parsedData.email,
      skills: parsedData.skills,
      experience: parsedData.experience,
      education: parsedData.education,
      projects: parsedData.projects,
      certifications: parsedData.certifications,
      uploadedAt: new Date().toISOString(),
    };
    try {
      await request('insertOne', {
        collection: MongoConfig.COLLECTIONS.RESUMES,
        document: doc,
      });
      return { success: true };
    } catch (e) {
      console.warn('Atlas resume save failed:', e.message);
      return { success: false, error: e.message };
    }
  }

  // ── Interview session operations ────────────────────────────
  async function saveSession(reportData) {
    const doc = {
      id:                reportData.id || Date.now(),
      sessionId:         reportData.id || Date.now(),
      candidateName:     reportData.candidateName,
      email:             reportData.email || App.state.user.email || 'guest@example.com',
      role:              reportData.role,
      roleId:            reportData.roleId,
      overallScore:      reportData.overallScore,
      technicalScore:    reportData.technicalScore,
      hrScore:           reportData.hrScore,
      aptitudeScore:     reportData.aptitudeScore || 0,
      communicationScore:reportData.communicationScore,
      confidenceScore:   reportData.confidenceScore,
      problemSolvingScore:reportData.problemSolvingScore || 80,
      duration:          reportData.duration,
      strengths:         reportData.strengths,
      weaknesses:        reportData.weaknesses,
      suggestions:       reportData.suggestions,
      date:              reportData.date,
      answers:           reportData.answers || {},
      cheatLogs:         reportData.cheatLogs || [],
      recordedClips:     reportData.recordedClips || {},
      integrityScore:    reportData.integrityScore || 100,
    };

    // Always mirror to user-specific localStorage key
    const emailKey = `aiprep_sessions_${doc.email}`;
    const userSessions = JSON.parse(localStorage.getItem(emailKey) || '[]');
    // Avoid duplicate insertions
    const existingIndex = userSessions.findIndex(s => String(s.id) === String(doc.id));
    if (existingIndex !== -1) {
      userSessions[existingIndex] = doc;
    } else {
      userSessions.unshift(doc);
    }
    localStorage.setItem(emailKey, JSON.stringify(userSessions));

    try {
      await request('insertOne', {
        collection: MongoConfig.COLLECTIONS.SESSIONS,
        document: doc,
      });
      return { success: true };
    } catch (e) {
      console.warn('Atlas session save failed, stored locally:', e.message);
      return { success: false, fallback: true, error: e.message };
    }
  }

  async function getSessions(email) {
    try {
      const res = await request('find', {
        collection: MongoConfig.COLLECTIONS.SESSIONS,
        filter: { email },
        sort: { date: -1 },
        limit: 20,
      });
      return res.documents || [];
    } catch (e) {
      // Fallback to locally stored sessions for this specific user
      const emailKey = `aiprep_sessions_${email}`;
      return JSON.parse(localStorage.getItem(emailKey) || '[]');
    }
  }

  async function getAllSessions() {
    try {
      const res = await request('find', {
        collection: MongoConfig.COLLECTIONS.SESSIONS,
        filter: {},
        sort: { date: -1 },
        limit: 50,
      });
      return res.documents || [];
    } catch (e) {
      // Compile sessions from all users
      const all = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith('aiprep_sessions_')) {
          try {
            const list = JSON.parse(localStorage.getItem(key) || '[]');
            all.push(...list);
          } catch (err) {}
        }
      }
      if (all.length === 0) {
        const user = JSON.parse(localStorage.getItem('aiprep_user') || '{}');
        return user.sessions || [];
      }
      all.sort((a, b) => new Date(b.date) - new Date(a.date));
      return all;
    }
  }

  async function deleteSession(id) {
    // Delete locally
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith('aiprep_sessions_')) {
        try {
          const list = JSON.parse(localStorage.getItem(key) || '[]');
          const filtered = list.filter(s => String(s.id || s.sessionId) !== String(id));
          if (filtered.length !== list.length) {
            localStorage.setItem(key, JSON.stringify(filtered));
          }
        } catch (err) {}
      }
    }
    
    // Also delete from aiprep_user if present
    try {
      const user = JSON.parse(localStorage.getItem('aiprep_user') || '{}');
      if (user.sessions) {
        user.sessions = user.sessions.filter(s => String(s.id || s.sessionId) !== String(id));
        localStorage.setItem('aiprep_user', JSON.stringify(user));
      }
    } catch (err) {}

    // Delete from Atlas
    if (MongoConfig.isConfigured) {
      try {
        await request('deleteOne', {
          collection: MongoConfig.COLLECTIONS.SESSIONS,
          filter: { id: Number(id) }
        });
      } catch (e) {
        console.warn('Atlas delete failed:', e.message);
      }
    }
    return { success: true };
  }

  // ── Authentication Operations ──────────────────────────────
  async function registerUser(name, email, password, role = 'candidate') {
    try {
      const accounts = JSON.parse(localStorage.getItem('aiprep_accounts') || '[]');
      const cleanEmail = email.trim().toLowerCase();
      if (accounts.some(acc => acc.email.trim().toLowerCase() === cleanEmail)) {
        return { success: false, error: 'An account with this email already exists.' };
      }
      accounts.push({ name, email: cleanEmail, password, role, createdAt: new Date().toISOString() });
      localStorage.setItem('aiprep_accounts', JSON.stringify(accounts));
      addLog(`User registration successful: ${cleanEmail} (${role})`);
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  async function loginUser(email, password) {
    try {
      const accounts = JSON.parse(localStorage.getItem('aiprep_accounts') || '[]');
      const cleanEmail = email.trim().toLowerCase();

      // Seed default accounts if they are missing
      const defaults = [
        { name: 'Guest Candidate', email: 'candidate@example.com', password: 'password', role: 'candidate' },
        { name: 'Expert Recruiter', email: 'recruiter@example.com', password: 'password', role: 'recruiter' },
        { name: 'Admin Root', email: 'admin@example.com', password: 'password', role: 'admin' }
      ];
      let updated = false;
      defaults.forEach(def => {
        if (!accounts.some(acc => acc.email.trim().toLowerCase() === def.email)) {
          accounts.push(def);
          updated = true;
        }
      });
      if (updated) {
        localStorage.setItem('aiprep_accounts', JSON.stringify(accounts));
      }

      // Find user strictly matching email (case-insensitive) and password (case-sensitive)
      const user = accounts.find(acc => acc.email.trim().toLowerCase() === cleanEmail && String(acc.password) === String(password));
      if (!user) {
        addLog(`Failed login attempt for: ${email}`);
        return { success: false, error: 'Invalid email or password.' };
      }
      // Generate simulated JWT
      const token = `simulated-jwt-header.${btoa(JSON.stringify({ email: user.email, role: user.role, name: user.name }))}.signature`;
      localStorage.setItem('aiprep_token', token);
      addLog(`Successful login: ${cleanEmail} (${user.role})`);
      return { success: true, user: { name: user.name, email: user.email, role: user.role, token } };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  // ── Question Bank CRUD ─────────────────────────────────────
  function getCustomQuestions() {
    return JSON.parse(localStorage.getItem('aiprep_custom_questions') || '[]');
  }

  function saveCustomQuestion(q) {
    const list = getCustomQuestions();
    if (q.id) {
      const idx = list.findIndex(item => item.id === q.id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...q, updatedAt: new Date().toISOString() };
      } else {
        list.push(q);
      }
    } else {
      q.id = 'custom-' + Date.now();
      q.createdAt = new Date().toISOString();
      list.push(q);
    }
    localStorage.setItem('aiprep_custom_questions', JSON.stringify(list));
    addLog(`Question saved: ${q.text.substring(0, 30)}... [Track: ${q.roleId}]`);
    return { success: true, question: q };
  }

  function deleteCustomQuestion(id) {
    const list = getCustomQuestions();
    const filtered = list.filter(item => item.id !== id);
    localStorage.setItem('aiprep_custom_questions', JSON.stringify(filtered));
    addLog(`Question deleted: ID ${id}`);
    return { success: true };
  }

  // ── Logging System ──────────────────────────────────────────
  function addLog(msg) {
    const logs = JSON.parse(localStorage.getItem('aiprep_logs') || '[]');
    const timestamp = new Date().toLocaleTimeString();
    const logItem = `[${timestamp}] ${msg}`;
    logs.push(logItem);
    if (logs.length > 100) logs.shift(); // Keep last 100 logs
    localStorage.setItem('aiprep_logs', JSON.stringify(logs));

    // Dynamic terminal append if element exists
    const term = document.getElementById('admin-logs-terminal');
    if (term) {
      term.innerHTML = logs.join('<br>');
      term.scrollTop = term.scrollHeight;
    }
  }

  function getLogs() {
    return JSON.parse(localStorage.getItem('aiprep_logs') || '[]');
  }

  // ── Recruiter Jobs & Candidate Reviews ─────────────────────
  function getJobPostings() {
    return JSON.parse(localStorage.getItem('aiprep_job_postings') || '[]');
  }

  function saveJobPosting(job) {
    const list = getJobPostings();
    job.id = 'job-' + Date.now();
    job.createdAt = new Date().toISOString();
    list.push(job);
    localStorage.setItem('aiprep_job_postings', JSON.stringify(list));
    addLog(`Posted new SDE vacancy: ${job.title} (Skills: ${job.skills.join(', ')})`);
    return { success: true, job };
  }

  function getCandidateReview(cId) {
    const reviews = JSON.parse(localStorage.getItem('aiprep_recruiter_reviews') || '{}');
    return reviews[cId] || '';
  }

  function saveCandidateReview(cId, notes) {
    const reviews = JSON.parse(localStorage.getItem('aiprep_recruiter_reviews') || '{}');
    reviews[cId] = notes;
    localStorage.setItem('aiprep_recruiter_reviews', JSON.stringify(reviews));
    addLog(`Updated recruiter assessment feedback notes for candidate ID: ${cId}`);
    return { success: true };
  }

  // ── Status indicator ────────────────────────────────────────
  function getStatus() {
    if (!MongoConfig.isConfigured) return 'local';
    return 'atlas';
  }

  return {
    testConnection,
    saveUser,
    getUser,
    saveResume,
    saveSession,
    getSessions,
    getAllSessions,
    getStatus,
    registerUser,
    loginUser,
    getCustomQuestions,
    saveCustomQuestion,
    deleteCustomQuestion,
    addLog,
    getLogs,
    getJobPostings,
    saveJobPosting,
    getCandidateReview,
    saveCandidateReview,
    deleteSession
  };
})();
