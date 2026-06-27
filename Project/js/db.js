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
      candidateName:     reportData.candidateName,
      email:             App.state.parsedData?.email || '',
      role:              reportData.role,
      roleId:            reportData.roleId,
      overallScore:      reportData.overallScore,
      technicalScore:    reportData.technicalScore,
      hrScore:           reportData.hrScore,
      aptitudeScore:     reportData.aptitudeScore || 0,
      communicationScore:reportData.communicationScore,
      confidenceScore:   reportData.confidenceScore,
      duration:          reportData.duration,
      strengths:         reportData.strengths,
      weaknesses:        reportData.weaknesses,
      suggestions:       reportData.suggestions,
      date:              reportData.date,
      sessionId:         reportData.id || Date.now(),
    };
    try {
      await request('insertOne', {
        collection: MongoConfig.COLLECTIONS.SESSIONS,
        document: doc,
      });
      return { success: true };
    } catch (e) {
      console.warn('Atlas session save failed, stored locally:', e.message);
      return { success: false, error: e.message };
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
      // Fallback to locally stored sessions
      const user = JSON.parse(localStorage.getItem('aiprep_user') || '{}');
      return user.sessions || [];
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
      const user = JSON.parse(localStorage.getItem('aiprep_user') || '{}');
      return user.sessions || [];
    }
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
  };
})();
