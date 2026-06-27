# AI Mock Interview Prep & Placement Readiness Platform

An advanced, production-ready full-stack platform where candidates can upload resumes, get ATS score assessments, practice dynamically generated adaptive mock interviews, complete coding rounds, track Streaks/XP, and view career roadmaps. It also provides recruiters and placement officers with analytical dashboards to track student performance and compile comparison matrices.

---

## 🚀 Key Modules & Features

1. **Authentication & Authorization**: Secure JWT-based auth with bcrypt password hashing, session protectors, and role-based permissions (`candidate`, `recruiter`, `placement-officer`, `admin`).
2. **Resume ATS Analyzer**: Upload PDF resumes, extract content, score key compatibility metrics, highlight missing keywords, and generate AI-improved summaries.
3. **Adaptive AI Interview Engine**: Starts session at a base level and adjusts subsequent question difficulties dynamically based on candidate score cards (score >= 75 increases difficulty, score < 55 decreases difficulty).
4. **Proctored response Capture**: Audio/video recording uploads with relative fallbacks, Speech-to-Text transcribing (browser Web Speech APIs), and tab-switch warning detectors.
5. **Monaco Coding Sandbox**: Integrated code editor supporting JavaScript compile runs inside a secure backend child-process sandbox, with secondary options for Judge0 API calls.
6. **Career Roadmaps & Practice Planners**: Automatic milestone generators detailing course recommendations, timelines, and weekly preparation checklists.
7. **Recruiter & Placement Dashboards**: Filter candidates by branch, check college/branch average comparisons, and export performance reports.
8. **Admin Panel**: CRUD questions, review system audit logs, and toggle user active states.

---

## 🛠️ Technology Stack

* **Frontend**: React.js, TypeScript, Tailwind CSS, React Router DOM, Axios, Monaco Editor (`@monaco-editor/react`), Recharts, Framer Motion
* **Backend**: Node.js, Express.js, MongoDB Atlas (Mongoose), JWT, Bcrypt, Multer, Cloudinary, Nodemailer, Helmet, Express Rate Limit
* **AI Engine**: Groq Completions (`llama-3.3-70b-versatile`) / Gemini models

---

## 📁 Project Folder Structure

```
Project/
├── backend/
│   ├── src/
│   │   ├── config/          # Database configuration client
│   │   ├── database/        # Seed data script
│   │   ├── middleware/      # Auth & Upload boundaries
│   │   ├── models/          # Mongoose database models
│   │   ├── routes/          # Express API route endpoints
│   │   ├── controllers/     # API logic handlers
│   │   ├── services/        # AI prompts & Cloudinary upload layers
│   │   └── modules/         # Sandboxed compiler runner
│   ├── uploads/             # Disk uploads fallback directory
│   ├── server.js            # Express server configuration
│   └── .env.example         # Environmental keys template
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── routes/          # Navigation guards
│   │   ├── layouts/         # Dashboard layout templates
│   │   ├── components/      # Common components
│   │   ├── context/         # Auth contexts
│   │   ├── services/        # Axios API instances
│   │   └── pages/           # Pages (Landing, Auth, Dashboards, Monaco, Report)
│   ├── index.html
│   ├── tailwind.config.js
│   └── tsconfig.json
│
└── legacy-vanilla-app/      # Original HTML/CSS/JS backup directory
```

---

## 🛰️ Database Schemas (MongoDB Mongoose)

* **User**: Authentication details and role parameters.
* **CandidateProfile**: College details, branches, year of study, and skills arrays.
* **Resume**: File name, Cloudinary/local upload links, and extracted text.
* **ATSReport**: Score, matched skills list, missing keywords, and suggestions.
* **InterviewTemplate**: Targets, round types, difficulty, and questions limit.
* **Question**: Problem text, rubrics, difficulty levels, and topic tags.
* **InterviewSession**: Telemetry parameters, completed indicators, overall scores.
* **Response**: Links question answers to proctored audio/video media paths.
* **Evaluation**: Detailed correctness breakdown and follow-up question nodes.
* **FeedbackReport**: Aggregated final scores, strengths, and placement readiness index.
* **PracticePlan**: Weekly study tasks generated from weaknesses.
* **Roadmap**: Study resource roadmaps and project scope maps.
* **CodingSubmission**: Candidate solutions, compiler statuses, and AI diagnostics.
* **Notification**: In-app notifications and achievements logs.
* **AuditLog**: Admin ledger tracking critical system actions.
* **AnalyticsEvent**: Tracks logins, resume uploads, and interview completions.

---

## 🚀 Setup & Execution

### 1. Database & Config Setup
Create `.env` inside `backend/` mirroring `backend/.env.example`.
Update `MONGODB_URI` with your MongoDB connection string and `GROQ_API_KEY`.

### 2. Seed Database
Inside the `backend/` folder, seed the starting data:
```bash
npm run seed
```
Default accounts seeded:
* **Admin**: `admin@example.com` / `SecureAdmin123!`
* **Recruiter**: `recruiter@example.com` / `SecureHr123!`
* **Officer**: `officer@example.com` / `SecureOfficer123!`
* **Candidate**: `candidate@example.com` / `SecureCandidate123!`

### 3. Run Backend
```bash
# Production Mode
npm start

# Development Mode (Nodemon)
npm run dev
```

### 4. Run Frontend
Inside the `frontend/` folder, install dependencies and launch Vite:
```bash
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.
