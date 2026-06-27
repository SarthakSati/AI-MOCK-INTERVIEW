// ============================================================
// config.js — MongoDB Atlas + Groq API Configuration
// PASTE YOUR CREDENTIALS BELOW
// ============================================================

// ── Groq API ────────────────────────────────────────────────
// Get your free key at: https://console.groq.com/keys
const GroqConfig = {
  API_KEY: '',
  MODEL: 'llama-3.3-70b-versatile',   // fast & powerful
  BASE_URL: 'https://api.groq.com/openai/v1/chat/completions',
  get isConfigured() {
    return this.API_KEY.length > 20;
  }
};

const MongoConfig = {
  // ── Get these from: Atlas → App Services → Your App ────────
  APP_ID: 'YOUR_APP_ID_HERE',           // e.g. "aiprep-abcde"

  // ── Get from: App Services → Authentication → API Keys ─────
  API_KEY: 'YOUR_API_KEY_HERE',         // e.g. "xxxxxxxxxxxxxx"

  // ── Your Atlas cluster details ──────────────────────────────
  DATABASE: 'aiprep_db',                // your database name

  // Collections
  COLLECTIONS: {
    USERS: 'users',
    SESSIONS: 'interview_sessions',
    RESUMES: 'resumes',
  },

  // Data API base URL (Atlas App Services endpoint)
  get BASE_URL() {
    return `https://ap-southeast-1.aws.data.mongodb-api.com/app/${this.APP_ID}/endpoint/data/v1/action`;
  },

  // Check if credentials are configured
  get isConfigured() {
    return this.APP_ID !== 'YOUR_APP_ID_HERE' && this.API_KEY !== 'YOUR_API_KEY_HERE';
  }
};
