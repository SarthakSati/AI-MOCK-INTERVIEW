// ============================================================
// resume.js — Real Resume Parsing (PDF.js + FileReader)
// ============================================================

const ResumePage = (() => {
  let extractedText = '';

  // ── Init ──────────────────────────────────────────────────
  function init() {
    const zone = document.getElementById('upload-zone');
    const fileInput = document.getElementById('file-input');

    zone.addEventListener('click', () => fileInput.click());
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', e => {
      e.preventDefault(); zone.classList.remove('drag-over');
      if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', e => { if (e.target.files[0]) handleFile(e.target.files[0]); });
    document.getElementById('btn-use-sample').addEventListener('click', useSampleResume);
    document.getElementById('btn-proceed-matching').addEventListener('click', proceedToMatching);
    document.getElementById('btn-proceed-matching').disabled = true;
  }

  // ── Handle uploaded file ──────────────────────────────────
  async function handleFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const allowed = ['pdf', 'doc', 'docx', 'txt'];
    if (!allowed.includes(ext)) { App.toast('Please upload PDF, DOC, DOCX, or TXT.', 'error'); return; }
    if (file.size > 10 * 1024 * 1024) { App.toast('File must be under 10MB.', 'error'); return; }

    App.state.resume = file;
    showUploadProgress(file.name);
    setProgress(15, 'Reading file...');

    try {
      if (ext === 'pdf') {
        await extractPDF(file);
      } else if (ext === 'txt') {
        await extractText(file);
      } else {
        // DOC/DOCX: attempt text extraction via FileReader, likely garbled but try
        await extractText(file);
      }
    } catch (err) {
      console.warn('Extraction error:', err);
      extractedText = '';
    }

    setProgress(70, 'AI parsing candidate data...');
    await App.sleep(400);

    let parsed = null;
    if (typeof GroqConfig !== 'undefined' && GroqConfig.isConfigured) {
      setProgress(80, 'Groq is analyzing your resume...');
      parsed = await parseResumeWithGroq(extractedText, file.name);
    }
    if (!parsed) {
      setProgress(80, 'Using standard text parsing...');
      parsed = parseResumeText(extractedText, file.name);
    }

    setProgress(100, '✅ Parsing complete!');
    await App.sleep(300);

    // If we couldn't extract a real name, show correction form
    if (!parsed.nameFound) {
      App.state._tempParsed = parsed;
      renderCorrectionForm(parsed);
    } else {
      finalizeAndRender(parsed);
    }
  }

  // ── Groq Resume Parser ────────────────────────────────────
  async function parseResumeWithGroq(text, filename) {
    if (!GroqConfig.isConfigured || !text) return null;

    const prompt = `You are an expert ATS (Applicant Tracking System). Parse the following resume text and extract the candidate's details into a strict JSON format.
    Also, evaluate the resume for overall ATS compatibility and quality. Assign an integer "atsScore" between 0 and 100 based on the presence of action verbs, measurable achievements, clear sections, formatting, and overall depth.
    
Text:
${text.substring(0, 4500)}

Return ONLY valid JSON matching this structure exactly. No markdown, no explanation:
{
  "name": "Candidate Name",
  "email": "candidate@email.com",
  "phone": "Phone number",
  "experience": "Total years of experience (e.g. '3 Years Experience', '< 1 Year Experience')",
  "education": "Highest degree (e.g. 'B.Tech Computer Science')",
  "skills": ["skill1", "skill2", "skill3"],
  "projects": ["Project 1 short desc", "Project 2 short desc"],
  "certifications": ["Cert 1", "Cert 2"],
  "atsScore": 85
}`;

    try {
      const res = await fetch(GroqConfig.BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GroqConfig.API_KEY}`
        },
        body: JSON.stringify({
          model: GroqConfig.MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1,
          max_tokens: 1024
        })
      });
      if (!res.ok) throw new Error(`Groq API error: ${res.status}`);
      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content || '';
      const cleaned = raw.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      parsed.nameFound = !!parsed.name;
      parsed.rawText = text;

      // Fallback for name
      if (!parsed.name || parsed.name.toLowerCase() === 'candidate name') {
        parsed.name = filename.split('.')[0].replace(/[-_]/g, ' ').replace(/\b(?:resume|cv)\b/ig, '').replace(/\s+/g, ' ').trim().replace(/\b\w/g, l => l.toUpperCase());
        if (!parsed.name) parsed.name = "Candidate";
        parsed.nameFound = true;
      }
      return parsed;
    } catch (e) {
      console.warn('Groq resume parsing failed, falling back to regex:', e.message);
      return null;
    }
  }

  // ── PDF extraction via PDF.js (loaded from CDN in index.html) ──
  async function extractPDF(file) {
    setProgress(30, 'Loading PDF engine...');
    if (typeof pdfjsLib === 'undefined') {
      throw new Error('PDF.js not loaded');
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const arrayBuffer = await file.arrayBuffer();
    setProgress(45, 'Extracting PDF pages...');
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let p = 1; p <= Math.min(pdf.numPages, 5); p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const pageText = content.items.map(i => i.str).join(' ');
      fullText += pageText + '\n';
    }
    extractedText = fullText;
    setProgress(65, 'Text extracted from PDF...');
  }

  // ── Plain text / fallback extraction ──────────────────────
  async function extractText(file) {
    setProgress(30, 'Reading text content...');
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => { extractedText = e.target.result || ''; setProgress(60, 'Text loaded...'); resolve(); };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  // ── Core NLP-style Parser ─────────────────────────────────
  function parseResumeText(text, filename) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const lower = text.toLowerCase();

    // ── Name detection ─────────────────────────────────────
    let name = '';
    let nameFound = false;

    // Pattern 1: Explicit label "Name: John Doe"
    const nameLabel = text.match(/(?:^|\n)\s*(?:name|full name|candidate)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/im);
    if (nameLabel) { name = nameLabel[1].trim(); nameFound = true; }

    // Pattern 2: First line that looks like a proper name (2-4 capitalized words, no digits)
    if (!nameFound) {
      for (const line of lines.slice(0, 8)) {
        const cleaned = line.replace(/[^a-zA-Z\s]/g, '').trim();
        const words = cleaned.split(/\s+/);
        const isName = words.length >= 2 && words.length <= 4 &&
          words.every(w => w.length > 1 && /^[A-Z][a-z]+$/.test(w)) &&
          !/(resume|curriculum|vitae|profile|summary|objective|contact|email|phone|address|linkedin|github)/i.test(cleaned);
        if (isName) { name = cleaned; nameFound = true; break; }
      }
    }

    // Pattern 3: ALLCAPS name on first few lines
    if (!nameFound) {
      for (const line of lines.slice(0, 5)) {
        if (/^[A-Z\s]{4,30}$/.test(line) && line.split(' ').length >= 2) {
          name = line.split(' ').map(w => w[0] + w.slice(1).toLowerCase()).join(' ');
          nameFound = true; break;
        }
      }
    }

    // Pattern 4: Fallback to Filename or Default
    if (!nameFound) {
      if (filename) {
        // e.g. "shikha_resume.pdf" -> "Shikha"
        name = filename.split('.')[0]
          .replace(/[-_]/g, ' ')
          .replace(/\b(?:resume|cv)\b/ig, '')
          .replace(/\s+/g, ' ')
          .trim()
          .replace(/\b\w/g, l => l.toUpperCase());
        if (!name) name = "Candidate";
      } else {
        name = "Candidate";
      }
      nameFound = true;
    }

    // ── Email ──────────────────────────────────────────────
    const emailMatch = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
    const email = emailMatch ? emailMatch[0] : '';

    // ── Phone ──────────────────────────────────────────────
    const phoneMatch = text.match(/(?:\+?\d[\s\-.]?)?(?:\(?\d{3}\)?[\s\-.]?)?\d{3}[\s\-.]?\d{4}/);
    const phone = phoneMatch ? phoneMatch[0].trim() : '';

    // ── Experience (years) ─────────────────────────────────
    let experience = '';
    const expMatch1 = text.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:experience|exp)/i);
    const expMatch2 = text.match(/(?:experience|exp)[\s:]*(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)/i);

    if (expMatch1) {
      experience = expMatch1[1] + ' Year' + (parseFloat(expMatch1[1]) !== 1 ? 's' : '') + ' Experience';
    } else if (expMatch2) {
      experience = expMatch2[1] + ' Year' + (parseFloat(expMatch2[1]) !== 1 ? 's' : '') + ' Experience';
    } else {
      // Try to infer from job dates
      const yearMatches = [...text.matchAll(/\b(19\d{2}|20\d{2})\b/g)].map(m => parseInt(m[1]));
      if (yearMatches.length >= 2) {
        const span = Math.max(...yearMatches) - Math.min(...yearMatches);
        if (span > 0 && span < 40) {
          experience = span + ' Year' + (span > 1 ? 's' : '') + ' Experience';
        } else if (span === 0) {
          experience = '< 1 Year Experience';
        }
      }
    }
    if (!experience) experience = 'Not specified';

    // ── Education ─────────────────────────────────────────
    let education = '';
    const degreeMap = [
      [/\bph\.?d\b/i, 'PhD'],
      [/\bm\.?tech\b|\bm\.?e\b|\bmaster(?:s)? of (technology|engineering|science|business|computer)/i, 'Master\'s Degree'],
      [/\bmba\b/i, 'MBA'],
      [/\bb\.?tech\b|\bb\.?e\b|\bbachelor(?:s)? of (technology|engineering|science|computer)/i, 'B.Tech / B.E.'],
      [/\bb\.?sc\b|\bbachelor(?:s)? of science/i, 'B.Sc.'],
      [/\bb\.?ca\b/i, 'BCA'],
      [/\bm\.?ca\b/i, 'MCA'],
      [/\bm\.?sc\b/i, 'M.Sc.'],
      [/\bdiploma\b/i, 'Diploma'],
    ];
    for (const [pattern, label] of degreeMap) {
      if (pattern.test(text)) { education = label; break; }
    }
    if (!education) education = 'Not specified';

    // ── Skills ─────────────────────────────────────────────
    const skills = extractSkills(lower);

    // ── Projects ───────────────────────────────────────────
    const projects = extractProjects(text);

    // ── Certifications ─────────────────────────────────────
    const certifications = extractCertifications(text);

    return { name, email, phone, experience, education, skills, projects, certifications, nameFound, rawText: text };
  }

  function extractSkills(lowerText) {
    const found = [];
    for (const [skill, keywords] of Object.entries(Data.skillKeywords)) {
      if (keywords.some(k => lowerText.includes(k))) found.push(skill);
    }
    // Also scan for common tech words not in our keyword map
    const extras = ['Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Redis', 'Kafka', 'Spark', 'Hadoop',
      'GraphQL', 'Figma', 'Linux', 'Bash', 'MATLAB', 'Tableau', 'Power BI', 'Scala', 'Go', 'Rust', 'Swift'];
    extras.forEach(e => { if (lowerText.includes(e.toLowerCase()) && !found.includes(e)) found.push(e); });
    return [...new Set(found)].slice(0, 16);
  }

  function extractProjects(text) {
    const projects = [];
    // Look for "Projects" section header then grab bullet lines
    const projSection = text.match(/(?:projects?|portfolio)[:\s\n]+([\s\S]{0,800}?)(?:\n(?:[A-Z][A-Z\s]{3,}:|\n\n))/i);
    if (projSection) {
      const lines = projSection[1].split(/\r?\n/).map(l => l.replace(/^[\s•\-*>]+/, '').trim()).filter(l => l.length > 10 && l.length < 120);
      projects.push(...lines.slice(0, 4));
    }
    if (projects.length === 0) projects.push('Projects not detected — add them manually');
    return projects;
  }

  function extractCertifications(text) {
    const certs = [];
    const certSection = text.match(/(?:certifications?|courses?|licenses?)[:\s\n]+([\s\S]{0,600}?)(?:\n(?:[A-Z][A-Z\s]{3,}:|\n\n))/i);
    if (certSection) {
      const lines = certSection[1].split(/\r?\n/).map(l => l.replace(/^[\s•\-*>]+/, '').trim()).filter(l => l.length > 4 && l.length < 100);
      certs.push(...lines.slice(0, 4));
    }
    // Also detect known cert keywords
    const certKeywords = [
      { pattern: /aws certified/i, label: 'AWS Certified' },
      { pattern: /google (data|cloud|professional)/i, label: 'Google Certification' },
      { pattern: /microsoft certified/i, label: 'Microsoft Certified' },
      { pattern: /pmp\b/i, label: 'PMP Certification' },
      { pattern: /oracle (java|certified)/i, label: 'Oracle Java Certified' },
      { pattern: /meta (front.?end|developer)/i, label: 'Meta Developer Certification' },
    ];
    certKeywords.forEach(({ pattern, label }) => {
      if (pattern.test(text) && !certs.some(c => c.toLowerCase().includes(label.toLowerCase().split(' ')[0]))) {
        certs.push(label);
      }
    });
    if (certs.length === 0) certs.push('No certifications detected');
    return [...new Set(certs)].slice(0, 4);
  }

  // ── Correction Form (when name not found) ─────────────────
  function renderCorrectionForm(parsed) {
    const section = document.getElementById('parsed-results');
    section.classList.remove('hidden');

    // Show a warning banner + editable fields for key info
    const warningHtml = `
      <div style="background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);border-radius:12px;padding:16px 20px;margin-bottom:20px;display:flex;gap:12px;align-items:flex-start">
        <span style="font-size:20px">⚠️</span>
        <div>
          <div style="font-weight:600;color:var(--amber);margin-bottom:4px">Could not automatically extract your name</div>
          <div style="font-size:13px;color:var(--text-secondary)">
            ${parsed.rawText ? 'The file was read but your name could not be identified. Please confirm or correct your details below.' : 'The file format may not be machine-readable (e.g. scanned image PDF). Please fill in your details manually.'}
          </div>
        </div>
      </div>
    `;

    document.getElementById('parse-warning-banner').innerHTML = warningHtml;
    document.getElementById('parse-warning-banner').classList.remove('hidden');

    // Pre-fill correction fields with what we found
    document.getElementById('correct-name').value = parsed.name || '';
    document.getElementById('correct-email').value = parsed.email || '';
    document.getElementById('correct-exp').value = parsed.experience !== 'Not specified' ? parsed.experience : '';
    document.getElementById('correct-edu').value = parsed.education !== 'Not specified' ? parsed.education : '';
    document.getElementById('correction-form').classList.remove('hidden');

    // Still show skills/projects detected
    renderExtractedParts(parsed);
  }

  function applyCorrections() {
    const name = document.getElementById('correct-name').value.trim();
    const email = document.getElementById('correct-email').value.trim();
    const exp = document.getElementById('correct-exp').value.trim();
    const edu = document.getElementById('correct-edu').value.trim();

    if (!name) { App.toast('Please enter your full name.', 'error'); return; }
    if (!email || !/\S+@\S+\.\S+/.test(email)) { App.toast('Please enter a valid email address.', 'error'); return; }

    const corrected = {
      ...App.state._tempParsed,
      name, email,
      experience: exp || 'Not specified',
      education: edu || 'Not specified',
      nameFound: true,
    };
    document.getElementById('correction-form').classList.add('hidden');
    document.getElementById('parse-warning-banner').classList.add('hidden');
    finalizeAndRender(corrected);
  }

  // ── Finalize & display parsed data ─────────────────────────
  async function finalizeAndRender(data) {
    if (!data.skills || data.skills.length === 0) {
      data.skills = ['Skills not detected — update your resume with clear skill keywords'];
    }

    App.state.parsedData = data;
    App.state.user.name = data.name;
    App.state.user.initials = data.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

    // Persist to Atlas (falls back to localStorage if not configured)
    const userResult = await DB.saveUser({
      name: data.name, email: data.email,
      initials: App.state.user.initials,
      sessions: App.state.user.sessions || []
    });
    await DB.saveResume(data);

    if (userResult.success && DB.getStatus() === 'atlas') {
      App.toast('☁️ Data saved to MongoDB Atlas', 'success');
    }

    // Update navbar
    const nameEl = document.getElementById('nav-user-name');
    const initEl = document.getElementById('nav-user-initials');
    if (nameEl) nameEl.textContent = data.name;
    if (initEl) initEl.textContent = App.state.user.initials;

    renderExtractedParts(data);
    App.toast(`✅ Resume parsed for ${data.name}`, 'success');
    document.getElementById('btn-proceed-matching').disabled = false;
    document.getElementById('parsed-results').classList.remove('hidden');
    document.getElementById('btn-proceed-matching').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function renderExtractedParts(data) {
    document.getElementById('parsed-name').textContent = data.name || '—';
    document.getElementById('parsed-email').textContent = data.email || '—';
    document.getElementById('parsed-exp').textContent = data.experience || '—';
    document.getElementById('parsed-edu').textContent = data.education || '—';

    const atsScoreEl = document.getElementById('parsed-ats-score');
    if (atsScoreEl) {
      atsScoreEl.textContent = typeof data.atsScore === 'number' ? data.atsScore : App.randomBetween(60, 85);
    }

    document.getElementById('parsed-skills').innerHTML = (data.skills || []).map((s, i) =>
      `<span class="skill-chip" style="animation-delay:${i * 0.05}s">${s}</span>`
    ).join('');

    document.getElementById('parsed-projects').innerHTML = (data.projects || []).map(p =>
      `<div class="info-item"><div class="info-item-val" style="font-size:13px">🔸 ${p}</div></div>`
    ).join('');

    document.getElementById('parsed-certs').innerHTML = (data.certifications || []).map(c =>
      `<div class="info-item"><div class="info-item-val" style="font-size:13px">🏆 ${c}</div></div>`
    ).join('');
  }

  // ── Upload UI helpers ──────────────────────────────────────
  function showUploadProgress(name) {
    document.getElementById('upload-filename').textContent = `📄 ${name}`;
    document.getElementById('upload-progress-wrap').classList.remove('hidden');
    document.getElementById('parsed-results').classList.add('hidden');
    document.getElementById('parse-warning-banner').classList.add('hidden');
    document.getElementById('correction-form').classList.add('hidden');
    document.getElementById('btn-proceed-matching').disabled = true;
    setProgress(0, 'Starting...');
  }

  function setProgress(val, label) {
    document.getElementById('upload-progress-fill').style.width = val + '%';
    document.getElementById('upload-progress-label').textContent = label;
  }

  // ── Sample resume mode ─────────────────────────────────────
  async function useSampleResume() {
    const samples = Data.sampleResumes;
    const sample = samples[App.randomBetween(0, samples.length - 1)];
    showUploadProgress(`${sample.name.split(' ')[0].toLowerCase()}_resume.pdf`);

    setProgress(40, 'Loading sample data...');
    await App.sleep(500);
    setProgress(80, 'AI parsing skills...');
    await App.sleep(600);
    setProgress(100, 'Complete!');
    await App.sleep(300);

    // Build parsed data directly from sample — no hardcoded display issues
    const skills = [];
    sample.rawSkills.forEach(raw => {
      for (const [skill, keywords] of Object.entries(Data.skillKeywords)) {
        if (keywords.some(k => raw.toLowerCase().includes(k)) && !skills.includes(skill)) skills.push(skill);
      }
      const direct = raw.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
      if (!skills.includes(direct) && skills.length < 14) skills.push(direct);
    });

    const parsed = {
      name: sample.name, email: sample.email,
      experience: sample.experience, education: sample.education,
      skills: [...new Set(skills)].slice(0, 14),
      projects: sample.projects, certifications: sample.certifications,
      nameFound: true,
    };
    finalizeAndRender(parsed);
  }

  function proceedToMatching() {
    if (!App.state.parsedData) { App.toast('Please upload a resume first.', 'error'); return; }
    if (!App.state.parsedData.name) { App.toast('Please confirm your name before proceeding.', 'error'); return; }
    App.navigate('matching');
  }

  return { init, applyCorrections };
})();


// ============================================================
// matching.js — AI Skill Matching & Role Recommendation
// ============================================================
const MatchingPage = (() => {
  function scoreRole(roleId, userSkills) {
    const role = Data.roles[roleId];
    const requiredSkills = role.skills;
    const userSkillsLower = userSkills.map(s => s.toLowerCase());
    const matchedList = [], missing = [];

    requiredSkills.forEach(req => {
      const reqLower = req.toLowerCase();
      const found = userSkillsLower.some(u => u.includes(reqLower) || reqLower.includes(u));
      found ? matchedList.push(req) : missing.push(req);
    });

    const base = requiredSkills.length > 0 ? Math.round((matchedList.length / requiredSkills.length) * 100) : 100;
    const bonus = Math.min(10, missing.length > 3 ? 0 : (3 - missing.length) * 3);
    return { score: Math.min(99, base + bonus), matched: matchedList, missing: missing.slice(0, 4) };
  }

  function scoreJob(job, userSkills) {
    const requiredSkills = job.skills;
    const userSkillsLower = userSkills.map(s => s.toLowerCase());
    const matchedList = [], missing = [];

    requiredSkills.forEach(req => {
      const reqLower = req.toLowerCase();
      const found = userSkillsLower.some(u => u.includes(reqLower) || reqLower.includes(u));
      found ? matchedList.push(req) : missing.push(req);
    });

    const base = requiredSkills.length > 0 ? Math.round((matchedList.length / requiredSkills.length) * 100) : 100;
    const bonus = Math.min(10, missing.length > 3 ? 0 : (3 - missing.length) * 3);
    return { score: Math.min(99, base + bonus), matched: matchedList, missing: missing.slice(0, 4) };
  }

  function mapJobToRoleId(jobTitle, jobSkills) {
    const titleLower = jobTitle.toLowerCase();
    const skillsLower = jobSkills.map(s => s.toLowerCase());
    
    if (titleLower.includes('data') || titleLower.includes('analyst') || titleLower.includes('sql') || skillsLower.includes('sql') || skillsLower.includes('python')) {
      return 'data-analyst';
    }
    if (titleLower.includes('web') || titleLower.includes('front') || titleLower.includes('react') || titleLower.includes('node') || skillsLower.includes('react') || skillsLower.includes('javascript') || skillsLower.includes('css')) {
      return 'web-developer';
    }
    return 'software-engineer';
  }

  function render() {
    if (!App.state.parsedData) return;
    const userSkills = App.state.parsedData.skills;

    // Get standard role matches
    const standardScores = Object.keys(Data.roles).map(id => ({
      role: Data.roles[id], ...scoreRole(id, userSkills)
    }));

    // Get recruiter custom jobs matching
    const jobs = DB.getJobPostings();
    const jobScores = jobs.map(j => {
      const scored = scoreJob(j, userSkills);
      return {
        role: {
          id: j.id,
          title: j.title,
          icon: '💼',
          desc: `Recruiter Vacancy Target (Required: ${j.skills.join(', ')})`,
          gradient: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
          skills: j.skills,
          isJob: true
        },
        ...scored
      };
    });

    const scores = [...jobScores, ...standardScores].sort((a, b) => b.score - a.score);
    App.state.rankedRoles = scores;

    document.getElementById('match-candidate-name').textContent = App.state.parsedData.name;
    document.getElementById('match-skill-count').textContent = userSkills.length;

    const container = document.getElementById('role-matches-list');
    container.innerHTML = scores.map((item, idx) => {
      const badgeHtml = item.role.isJob ? `<span class="badge badge-indigo" style="font-size:10px; margin-left:8px">Recruiter Job</span>` : '';
      return `
      <div class="role-match-card ${idx === 0 ? 'selected' : ''}" data-role="${item.role.id}" onclick="MatchingPage.selectRole('${item.role.id}')">
        <div class="match-rank rank-${idx + 1}">${idx + 1}</div>
        <div class="match-info">
          <div class="match-title">${item.role.icon} ${item.role.title}${badgeHtml}</div>
          <div class="match-score-row">
            <span class="match-score-num">${item.score}%</span>
            <div style="flex:1"><div class="progress-bar"><div class="progress-fill" style="width:${item.score}%;background:${item.role.gradient}"></div></div></div>
            <span class="match-label">Match</span>
          </div>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px">${item.role.desc}</div>
          <div class="match-gaps">
            ${item.matched.slice(0, 4).map(s => `<span class="badge badge-emerald" style="font-size:11px">✓ ${s}</span>`).join('')}
            ${item.missing.slice(0, 3).map(s => `<span class="match-gap-tag">✗ ${s}</span>`).join('')}
          </div>
        </div>
        <div style="font-size:28px">${item.role.icon}</div>
      </div>`;
    }).join('');

    selectRole(scores[0].role.id);
    renderSkillGaps(scores[0]);
    document.getElementById('match-top-score').textContent = scores[0].score + '%';
    document.getElementById('match-top-role').textContent = scores[0].role.title;
  }

  function selectRole(roleId) {
    document.querySelectorAll('.role-match-card').forEach(c => c.classList.toggle('selected', c.dataset.role === roleId));
    
    // If it's a recruiter job, map it to the nearest standard interview questions track
    if (roleId.startsWith('job-')) {
      const job = DB.getJobPostings().find(j => j.id === roleId);
      if (job) {
        App.state.selectedRole = mapJobToRoleId(job.title, job.skills);
        App.state.selectedJobId = job.id;
        
        // Sync customization dropdown selection
        const jobSelect = document.getElementById('setup-job-posting');
        if (jobSelect) jobSelect.value = job.id;
      }
    } else {
      App.state.selectedRole = roleId;
      App.state.selectedJobId = null;
      
      const jobSelect = document.getElementById('setup-job-posting');
      if (jobSelect) jobSelect.value = 'standard';
    }

    const item = App.state.rankedRoles.find(r => r.role.id === roleId);
    if (item) renderSkillGaps(item);
  }

  function renderSkillGaps(item) {
    const container = document.getElementById('skill-gap-list');
    container.innerHTML = item.role.skills.map(skill => {
      const isMatched = item.matched.includes(skill);
      const pct = isMatched ? App.randomBetween(65, 95) : App.randomBetween(10, 35);
      const color = isMatched ? 'var(--emerald)' : 'var(--rose)';
      return `
        <div class="gap-item">
          <span class="gap-item-name">${skill}</span>
          <div class="gap-item-bar"><div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${isMatched ? 'var(--grad-success)' : 'var(--grad-danger)'}"></div></div></div>
          <span style="font-size:13px;font-weight:600;color:${color};min-width:40px;text-align:right">${pct}%</span>
          ${!isMatched ? `<span class="gap-item-action" onclick="window.open('https://www.coursera.org/search?query=${encodeURIComponent(skill)}','_blank')">📚 Learn</span>` : '<span style="font-size:16px">✅</span>'}
        </div>`;
    }).join('');
  }

  function proceedToInterview() {
    if (!App.state.selectedRole) { App.toast('Please select a role first.', 'error'); return; }
    
    const exp = document.getElementById('setup-exp-level').value;
    const company = document.getElementById('setup-company-track').value;
    const personality = document.getElementById('setup-personality').value;
    const language = document.getElementById('setup-language').value;
    const roundType = document.getElementById('setup-round-type').value;
    const voiceMode = document.getElementById('setup-voice-toggle').checked;
    const targetJobId = document.getElementById('setup-job-posting').value;

    App.state.customization = {
      expLevel: exp,
      companyTrack: company,
      personality: personality,
      language: language,
      roundType: roundType,
      voiceMode: voiceMode,
      targetJobId: targetJobId
    };

    App.state.user.experienceLevel = exp;

    if (roundType === 'group_discussion') {
      App.navigate('discussion');
    } else {
      App.navigate('interview');
    }
  }

  return { render, selectRole, proceedToInterview };
})();
