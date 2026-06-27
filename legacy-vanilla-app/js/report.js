// ============================================================
// report.js — Feedback Report & Dashboard Pages
// ============================================================

const ReportPage = (() => {
  function render() {
    const r = App.state.reportData;
    if (!r) return;

    // Header
    document.getElementById('report-candidate').textContent = r.candidateName;
    document.getElementById('report-role').textContent = `${r.roleIcon} ${r.role}`;
    document.getElementById('report-date').textContent = App.formatDate(r.date);
    document.getElementById('report-duration').textContent = `${r.duration} min`;
    document.getElementById('report-overall-score').textContent = r.overallScore;
    document.getElementById('report-grade').textContent = getGrade(r.overallScore);

    // Metrics
    document.getElementById('metric-technical').textContent = r.technicalScore + '%';
    document.getElementById('metric-hr').textContent = r.hrScore + '%';
    document.getElementById('metric-communication').textContent = r.communicationScore + '%';
    document.getElementById('metric-confidence').textContent = r.confidenceScore + '%';

    // Color code metrics
    ['technical','hr','communication','confidence'].forEach(key => {
      const el = document.getElementById(`metric-${key}`);
      const val = r[key + 'Score'];
      if (el) el.style.color = val >= 80 ? 'var(--emerald)' : val >= 60 ? 'var(--amber)' : 'var(--rose)';
    });

    // Strengths
    const strEl = document.getElementById('strengths-list');
    strEl.innerHTML = r.strengths.map(s => `
      <div class="strength-item">
        <span class="feedback-dot feedback-dot-green"></span>
        <span class="feedback-text">${s}</span>
      </div>`).join('');

    // Weaknesses
    const wkEl = document.getElementById('weaknesses-list');
    wkEl.innerHTML = r.weaknesses.map(w => `
      <div class="weakness-item">
        <span class="feedback-dot feedback-dot-red"></span>
        <span class="feedback-text">${w}</span>
      </div>`).join('');

    // Suggestions
    const sugEl = document.getElementById('suggestions-list');
    sugEl.innerHTML = r.suggestions.map((s, i) => `
      <div class="gap-item">
        <span style="font-size:18px;width:28px">${['📌','📚','🎤','🏗️','🌐'][i % 5]}</span>
        <span style="font-size:14px;line-height:1.6">${s}</span>
      </div>`).join('');

    // Radar chart (skill breakdown)
    const radarEl = document.getElementById('radar-chart');
    const metrics = [
      { name: 'Technical Knowledge', score: typeof r.technicalScore === 'number' ? r.technicalScore : 0 },
      { name: 'HR / Behavioral', score: typeof r.hrScore === 'number' ? r.hrScore : 0 },
      { name: 'Communication', score: typeof r.communicationScore === 'number' ? r.communicationScore : 0 },
      { name: 'Confidence', score: typeof r.confidenceScore === 'number' ? r.confidenceScore : 0 },
      { name: 'Aptitude', score: typeof r.aptitudeScore === 'number' ? r.aptitudeScore : 0 },
      { name: 'Problem Solving', score: typeof r.problemSolvingScore === 'number' ? r.problemSolvingScore : 0 },
    ];
    radarEl.innerHTML = metrics.map(m => `
      <div class="radar-item">
        <div class="radar-name">
          <span>${m.name}</span>
          <span class="radar-score" style="color:${m.score>=80?'var(--emerald)':m.score>=60?'var(--amber)':'var(--rose)'}">${m.score}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${m.score}%;background:${m.score>=80?'var(--grad-success)':m.score>=60?'linear-gradient(135deg,#f59e0b,#f97316)':'var(--grad-danger)'}"></div>
        </div>
      </div>`).join('');

    // Animate score ring
    animateScore(r.overallScore);

    // ── Voice Clips Playback ────────────────────────────────
    renderAudioClips(r);

    // ── Interactive study roadmap ──────────────────────────
    renderRoadmap(r);

    // ── Anti-Cheating Integrity Logs ────────────────────────
    renderIntegrityLogs(r);

    // ── Recruiter Notes ─────────────────────────────────────
    const notesSec = document.getElementById('report-recruiter-notes-section');
    const notesEl = document.getElementById('report-recruiter-notes');
    if (notesSec && notesEl) {
      const notes = DB.getCandidateReview(r.sessionId || r.id);
      if (notes) {
        notesSec.classList.remove('hidden');
        notesEl.textContent = notes;
      } else {
        notesSec.classList.add('hidden');
      }
    }

    // ── Q&A Breakdown ───────────────────────────────────────
    renderQABreakdown(r);
  }

  function renderAudioClips(r) {
    const audioList = document.getElementById('report-audio-list');
    const clips = r.recordedClips || {};
    const clipKeys = Object.keys(clips);
    
    if (clipKeys.length === 0) {
      audioList.innerHTML = `<p style="color:var(--text-muted);font-style:italic;font-size:13px">No spoken answers recorded for this session. (Typed answers submitted)</p>`;
    } else {
      audioList.innerHTML = clipKeys.map(qId => {
        const item = r.answers[qId];
        const qText = item ? item.questionText : 'Interview Question';
        return `
          <div class="card card-sm" style="display:flex; flex-direction:column; gap:8px; border:1px solid rgba(255,255,255,0.04)">
            <div style="font-weight:600; font-size:13px; color:var(--text-secondary)">Question: "${qText.substring(0, 100)}..."</div>
            <audio controls src="${clips[qId]}" style="width:100%; max-width:400px; height:36px; margin-top:4px"></audio>
          </div>`;
      }).join('');
    }
  }

  function renderRoadmap(r) {
    const roadmapList = document.getElementById('roadmap-tasks-list');
    
    // Map tasks dynamically based on weaknesses
    const tasks = [];
    if (r.weaknesses.length > 0) {
      r.weaknesses.forEach((w, idx) => {
        tasks.push(`Review core materials for: "${w}"`);
        tasks.push(`Resolve 3 practice exercises targeting: "${w.split(' ')[0]}"`);
      });
    } else {
      tasks.push('Complete advanced algorithmic exercises on LeetCode');
      tasks.push('Practice full system scalability layouts');
    }
    tasks.push('Contribute a small patch to an open source library');
    tasks.push('Perform another simulated speech track to optimize WPM speed');

    // Load checked states
    const storageKey = `aiprep_roadmap_checked_${r.date}`;
    const checkedStates = JSON.parse(localStorage.getItem(storageKey) || '{}');

    roadmapList.innerHTML = tasks.map((t, idx) => {
      const isChecked = checkedStates[idx] ? 'checked' : '';
      const checkedText = checkedStates[idx] ? '<span style="color:var(--emerald); font-weight:700; font-size:11px">✓ Passed</span>' : '';
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.02); border:1px solid var(--border); padding:8px 12px; border-radius:var(--radius-sm); font-size:13px;">
          <div style="display:flex; align-items:flex-start; gap:10px; color:var(--text-secondary)">
            <input type="checkbox" style="margin-top:4px; cursor:pointer" id="roadmap-check-${idx}" data-index="${idx}" ${isChecked} onchange="ReportPage.toggleRoadmapCheck(this, '${r.date}')">
            <span style="line-height:1.4">${t}</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px">
            ${checkedText}
            <button class="btn btn-outline btn-sm" style="padding:2px 8px; font-size:11px" onclick="ReportPage.launchQuiz(${idx}, '${t.replace(/'/g, "\\'")}', '${r.date}')">📝 Take Quiz</button>
          </div>
        </div>`;
    }).join('');
  }

  function toggleRoadmapCheck(checkbox, reportDate) {
    const storageKey = `aiprep_roadmap_checked_${reportDate}`;
    const checkedStates = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const idx = checkbox.dataset.index;
    checkedStates[idx] = checkbox.checked;
    localStorage.setItem(storageKey, JSON.stringify(checkedStates));
    
    DB.addLog(`Updated roadmap study task state: Task #${idx} - ${checkbox.checked ? 'COMPLETED' : 'INCOMPLETE'}`);
  }

  function renderIntegrityLogs(r) {
    const scoreEl = document.getElementById('report-integrity-score');
    const statusEl = document.getElementById('report-integrity-status');
    const logEl = document.getElementById('report-cheat-logs');

    const score = typeof r.integrityScore === 'number' ? r.integrityScore : 100;
    scoreEl.textContent = score + '%';
    
    if (score >= 90) {
      scoreEl.className = 'text-emerald';
      statusEl.textContent = 'Highly Secure';
      statusEl.className = 'badge badge-emerald';
      logEl.classList.add('hidden');
    } else if (score >= 75) {
      scoreEl.className = 'text-amber';
      statusEl.textContent = 'Minor Flags';
      statusEl.className = 'badge badge-amber';
      logEl.classList.add('hidden');
    } else {
      scoreEl.className = 'text-rose';
      statusEl.textContent = 'Flagged Session';
      statusEl.className = 'badge badge-rose';
      logEl.classList.remove('hidden');
    }

    if (r.cheatLogs && r.cheatLogs.length > 0) {
      logEl.innerHTML = `<strong style="display:block;margin-bottom:8px">⚠️ Integrity Compliance Alert Audit Logs:</strong>` + 
        r.cheatLogs.map(log => `<div>${log}</div>`).join('');
    } else {
      logEl.innerHTML = '';
    }
  }

  function animateScore(target) {
    const el = document.getElementById('report-overall-score');
    if (!el) return;
    let current = 0;
    const step = target / 60;
    const interval = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = Math.round(current);
      if (current >= target) clearInterval(interval);
    }, 16);
  }

  function getGrade(score) {
    if (score >= 90) return 'A+';
    if (score >= 80) return 'A';
    if (score >= 70) return 'B+';
    if (score >= 60) return 'B';
    if (score >= 50) return 'C';
    return 'D';
  }

  function downloadReport() {
    const r = App.state.reportData;
    if (!r) return;

    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(99, 102, 241);
      doc.text('AI INTERVIEW ASSESSMENT REPORT', 14, 24);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated by AIPrep Platform on ${new Date().toLocaleDateString()}`, 14, 30);

      // Horizontal line
      doc.setDrawColor(226, 232, 240);
      doc.line(14, 34, 196, 34);

      // Metadata section
      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('CANDIDATE DETAILS', 14, 44);

      // Retrieve target job vacancy name
      let jobStr = 'Standard Profile (Generic AI Best Fit)';
      if (r.customization && r.customization.targetJobId) {
        const job = DB.getJobPostings().find(j => j.id === r.customization.targetJobId);
        if (job) jobStr = `${job.title} (Vacancy Target)`;
      }

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Candidate Name: ${r.candidateName}`, 14, 52);
      doc.text(`Target Role Track: ${r.role}`, 14, 58);
      doc.text(`Applied Target Job: ${jobStr}`, 14, 64);
      doc.text(`Interview Date: ${App.formatDate(r.date)}`, 14, 70);
      doc.text(`Test Duration: ${r.duration} minutes`, 14, 76);

      // Score panel box
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(120, 40, 76, 36, 3, 3, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('OVERALL RATING', 126, 48);
      doc.setFontSize(26);
      doc.setTextColor(99, 102, 241);
      doc.text(`${r.overallScore}/100`, 126, 60);
      doc.setFontSize(12);
      doc.setTextColor(100, 116, 139);
      doc.text(`Grade: ${getGrade(r.overallScore)}`, 126, 68);

      // Section: Scores
      doc.setTextColor(15, 23, 42);
      doc.setFont('Helvetica', 'bold');
      doc.text('ASSESSMENT MATRIX BREAKDOWN', 14, 88);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Technical Knowledge Rating: ${r.technicalScore}%`, 14, 96);
      doc.text(`Behavioral / HR Culture Fit: ${r.hrScore}%`, 14, 102);
      doc.text(`Communication Flow Score: ${r.communicationScore}%`, 14, 108);
      doc.text(`Anti-Cheating Integrity Score: ${r.integrityScore}%`, 14, 114);

      // Section: Feedback
      doc.setFont('Helvetica', 'bold');
      doc.text('CORE STRENGTHS', 14, 126);
      doc.setFont('Helvetica', 'normal');
      let y = 134;
      r.strengths.forEach(s => {
        doc.text(`• ${s}`, 16, y);
        y += 6;
      });

      y += 4;
      doc.setFont('Helvetica', 'bold');
      doc.text('AREAS TO DEVELOP', 14, y);
      doc.setFont('Helvetica', 'normal');
      y += 8;
      r.weaknesses.forEach(w => {
        doc.text(`• ${w}`, 16, y);
        y += 6;
      });

      y += 4;
      doc.setFont('Helvetica', 'bold');
      doc.text('AI STUDY TASK RECOMMENDATIONS', 14, y);
      doc.setFont('Helvetica', 'normal');
      y += 8;
      r.suggestions.forEach(s => {
        doc.text(`• ${s}`, 16, y);
        y += 6;
      });

      // Recruiter Assessment Notes PDF export
      const recNotes = DB.getCandidateReview(r.sessionId || r.id);
      if (recNotes) {
        y += 4;
        doc.setFont('Helvetica', 'bold');
        doc.text('RECRUITER FEEDBACK NOTES', 14, y);
        doc.setFont('Helvetica', 'normal');
        y += 8;
        const splitNotes = doc.splitTextToSize(recNotes, 180);
        doc.text(splitNotes, 16, y);
        y += (splitNotes.length * 6);
      }

      doc.save(`ai_interview_report_${r.roleId}_${Date.now()}.pdf`);
      App.toast('PDF assessment report generated successfully!', 'success');
      DB.addLog(`Downloaded report PDF for session: ${r.roleId}`);
    } catch (err) {
      console.warn('PDF Generation error:', err.message);
      // Fallback text download
      downloadReportText(r);
    }
  }

  function downloadReportText(r) {
    const content = `
AI INTERVIEW ASSESSMENT REPORT
================================
Candidate: ${r.candidateName}
Role Applied: ${r.role}
Date: ${App.formatDate(r.date)}
Overall Score: ${r.overallScore}/100 (Grade: ${getGrade(r.overallScore)})
Integrity Compliance Score: ${r.integrityScore}%
-----------------
Technical: ${r.technicalScore}%
HR / Behavioral: ${r.hrScore}%
Communication: ${r.communicationScore}%
Confidence: ${r.confidenceScore}%
    `.trim();
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `interview_report_${Date.now()}.txt`;
    a.click(); URL.revokeObjectURL(url);
    App.toast('Fallback TXT report generated.', 'success');
  }

  function copyShareableLink() {
    const r = App.state.reportData;
    if (!r) return;

    const mockLink = `https://aiprep.io/share/report_${r.roleId}_${Date.now().toString().substring(6)}`;
    navigator.clipboard.writeText(mockLink)
      .then(() => {
        App.toast('🔗 Shareable link copied to clipboard!', 'success');
        DB.addLog(`Generated public share link: ${mockLink}`);
      })
      .catch(() => {
        App.toast('Could not copy link to clipboard.', 'error');
      });
  }

  const QuizQuestions = {
    sql: [
      { q: "Which SQL join returns all rows from the left table and matched rows from the right table?", options: ["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL OUTER JOIN"], answer: 0 },
      { q: "What is the purpose of the GROUP BY clause?", options: ["To sort results", "To filter rows", "To group rows into summary rows", "To join multiple tables"], answer: 2 },
      { q: "Which SQL constraint ensures all values in a column are different?", options: ["NOT NULL", "UNIQUE", "PRIMARY KEY", "FOREIGN KEY"], answer: 1 }
    ],
    react: [
      { q: "What hook would you use to perform side effects in a functional component?", options: ["useState", "useEffect", "useContext", "useReducer"], answer: 1 },
      { q: "What is the virtual DOM in React?", options: ["A direct copy of the HTML DOM", "An in-memory representation of the real DOM", "A CSS styling framework", "A separate server-side rendering tool"], answer: 1 },
      { q: "How do you pass data down to a child component?", options: ["Via State", "Via Context", "Via Props", "Via Refs"], answer: 2 }
    ],
    algorithms: [
      { q: "What is the worst-case time complexity of Quick Sort?", options: ["O(n log n)", "O(n)", "O(n^2)", "O(log n)"], answer: 2 },
      { q: "Which data structure operates on a Last In First Out (LIFO) basis?", options: ["Queue", "Stack", "Heap", "Binary Tree"], answer: 1 },
      { q: "What is the space complexity of a recursive binary search?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 1 }
    ],
    general: [
      { q: "What does HTML stand for?", options: ["Hyper Text Markup Language", "High Tech Multi Language", "Hyper Tabular Mail Link", "None of the above"], answer: 0 },
      { q: "Which HTTP status code represents 'Not Found'?", options: ["200", "404", "500", "403"], answer: 1 },
      { q: "Which programming language is known as the language of the web?", options: ["Python", "Java", "JavaScript", "C++"], answer: 2 }
    ]
  };

  let activeQuizTaskId = null;
  let activeQuizReportDate = null;

  function launchQuiz(taskIdx, taskText, reportDate) {
    activeQuizTaskId = taskIdx;
    activeQuizReportDate = reportDate;
    
    // Choose category based on task text
    let cat = 'general';
    const textLower = taskText.toLowerCase();
    if (textLower.includes('sql') || textLower.includes('join') || textLower.includes('database')) cat = 'sql';
    else if (textLower.includes('react') || textLower.includes('web') || textLower.includes('component')) cat = 'react';
    else if (textLower.includes('algorithm') || textLower.includes('structure') || textLower.includes('complexity')) cat = 'algorithms';

    const questions = QuizQuestions[cat];
    const container = document.getElementById('quiz-questions-container');
    
    container.innerHTML = questions.map((q, qIdx) => `
      <div style="background:rgba(255,255,255,0.02); border:1px solid var(--border); padding:12px; border-radius:var(--radius-sm); margin-bottom:12px">
        <div style="font-weight:600; font-size:13px; color:var(--text-secondary); margin-bottom:8px">${qIdx + 1}. ${q.q}</div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          ${q.options.map((opt, optIdx) => `
            <label style="font-size:12px; cursor:pointer; display:flex; align-items:center; gap:6px; color:var(--text-muted)">
              <input type="radio" name="quiz-q-${qIdx}" value="${optIdx}">
              <span>${opt}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');
    
    container.dataset.category = cat;
    document.getElementById('roadmap-quiz-modal').classList.remove('hidden');
  }

  function submitQuiz() {
    const container = document.getElementById('quiz-questions-container');
    const cat = container.dataset.category;
    const questions = QuizQuestions[cat];
    let score = 0;
    
    for (let qIdx = 0; qIdx < questions.length; qIdx++) {
      const selected = document.querySelector(`input[name="quiz-q-${qIdx}"]:checked`);
      if (selected && Number(selected.value) === questions[qIdx].answer) {
        score++;
      }
    }
    
    if (score === 3) {
      App.toast("🎉 Quiz passed with 3/3 score! Roadmap task completed.", "success");
      
      const checkbox = document.getElementById(`roadmap-check-${activeQuizTaskId}`);
      if (checkbox) {
        checkbox.checked = true;
        toggleRoadmapCheck(checkbox, activeQuizReportDate);
      }
      
      closeQuizModal();
      render();
    } else {
      App.toast(`Incorrect answers. Score: ${score}/3. Try again!`, "error");
    }
  }

  function closeQuizModal() {
    document.getElementById('roadmap-quiz-modal').classList.add('hidden');
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function renderQABreakdown(r) {
    const qaList = document.getElementById('report-qa-list');
    if (!qaList) return;
    const answers = r.answers || {};
    const keys = Object.keys(answers);
    if (keys.length === 0) {
      qaList.innerHTML = `<p style="color:var(--text-muted);font-style:italic;font-size:13px">No question breakdowns recorded. (Ensure round was completed before finishing)</p>`;
      return;
    }
    qaList.innerHTML = keys.map(qId => {
      const item = answers[qId];
      const scoreColor = item.score >= 80 ? 'var(--emerald)' : item.score >= 60 ? 'var(--amber)' : 'var(--rose)';
      return `
        <div class="card card-sm" style="border:1px solid var(--border); background:rgba(255,255,255,0.01); padding:16px; border-radius:var(--radius-md)">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:8px">
            <div style="font-weight:700; font-size:14px; color:var(--text-primary); flex:1">Q: ${item.questionText}</div>
            <div style="font-weight:700; color:${scoreColor}; font-size:14px; padding:2px 8px; border-radius:4px; background:rgba(255,255,255,0.03)">${item.score}/100</div>
          </div>
          <div style="font-size:13px; color:var(--text-secondary); background:rgba(0,0,0,0.15); padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border); font-family:monospace; white-space:pre-wrap; margin-top:6px">${escapeHtml(item.answer)}</div>
        </div>`;
    }).join('');
  }

  function retakeInterview() {
    App.navigate('upload');
  }

  return { render, downloadReport, retakeInterview, toggleRoadmapCheck, copyShareableLink, launchQuiz, submitQuiz, closeQuizModal };
})();


// ============================================================
// dashboard.js — User Dashboard & Analytics
// ============================================================

const DashboardPage = (() => {
  let trendChart = null;

  function render() {
    const sessions = App.state.user.sessions || [];
    const isLoggedIn = !!App.state.user.token;
    const name = isLoggedIn ? (App.state.parsedData?.name || App.state.user.name || '') : '';
    const firstName = name ? name.split(' ')[0] : 'Guest';

    document.getElementById('dash-username').textContent = firstName;

    // Stats
    document.getElementById('dash-total-sessions').textContent = sessions.length;
    const avgScore = sessions.length
      ? Math.round(sessions.reduce((s, r) => s + r.overallScore, 0) / sessions.length)
      : 0;
    document.getElementById('dash-avg-score').textContent = avgScore ? avgScore + '%' : '--';
    const bestScore = sessions.length ? Math.max(...sessions.map(r => r.overallScore)) : 0;
    document.getElementById('dash-best-score').textContent = bestScore ? bestScore + '%' : '--';
    document.getElementById('dash-roles-tried').textContent = new Set(sessions.map(r => r.roleId)).size;

    // History and Trend Chart display based on sessions availability, not just firstName
    const trendCard = document.getElementById('candidate-analytics-card');
    const histEl = document.getElementById('session-history');

    if (sessions.length > 0) {
      if (trendCard) trendCard.classList.remove('hidden');
      
      histEl.innerHTML = sessions.slice(0, 8).map(s => {
        const role = Data.roles[s.roleId];
        const icon = role ? role.icon : '🎯';
        const gradient = role ? role.gradient : 'var(--grad-primary)';
        const scoreColor = s.overallScore >= 80 ? 'var(--emerald)' : s.overallScore >= 60 ? 'var(--amber)' : 'var(--rose)';
        return `
          <div class="history-item" onclick="DashboardPage.viewReport('${s.id}')">
            <div class="history-role" style="background:${gradient}20;border:1px solid ${gradient}40">${icon}</div>
            <div class="history-info">
              <div class="history-name">${s.role}</div>
              <div class="history-date">📅 ${App.formatDate(s.date)} &nbsp;·&nbsp; ⏱ ${s.duration || 0} min</div>
            </div>
            <div class="history-score" style="color:${scoreColor}">${s.overallScore}%</div>
          </div>`;
      }).join('');

      renderTrendChart(sessions);
    } else {
      if (trendCard) trendCard.classList.add('hidden');
      
      // If no sessions, show action prompt based on resume status
      const hasParsedResume = !!App.state.parsedData;
      if (!hasParsedResume) {
        histEl.innerHTML = `
          <div style="text-align:center;padding:40px;color:var(--text-muted)">
            <div style="font-size:48px;margin-bottom:12px">📄</div>
            <p style="margin-bottom:16px">Upload your resume to personalize the dashboard and get role matches.</p>
            <button class="btn btn-primary" onclick="App.navigate('upload')">Upload Resume</button>
          </div>`;
      } else {
        histEl.innerHTML = `
          <div style="text-align:center;padding:40px;color:var(--text-muted)">
            <div style="font-size:48px;margin-bottom:12px">🎯</div>
            <p style="margin-bottom:16px">Resume parsed successfully! Pick an interview track below to start your first session.</p>
            <button class="btn btn-primary" onclick="App.navigate('matching')">View Recommended Tracks</button>
          </div>`;
      }
    }

    renderResources();
    renderRoleProgress(sessions);
  }

  function renderTrendChart(sessions) {
    const ctx = document.getElementById('candidate-trend-chart').getContext('2d');
    if (trendChart) trendChart.destroy();

    if (sessions.length === 0) return;

    // Sort chronologically (oldest first)
    const reversed = [...sessions].reverse();
    const labels = reversed.map(s => App.formatDate(s.date));
    const data = reversed.map(s => s.overallScore);

    trendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Overall Score Improvement',
          data: data,
          borderColor: '#6366f1',
          borderWidth: 3,
          backgroundColor: 'rgba(99,102,241,0.08)',
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#6366f1',
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748b', font: { size: 9 } }
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#64748b', font: { size: 10 } },
            suggestedMin: 40,
            suggestedMax: 100
          }
        }
      }
    });
  }

  function renderResources() {
    const resources = [
      { icon: '💡', name: 'SQL for Data Analysts', type: 'Video Course', url: 'https://www.kaggle.com/learn/intro-to-sql' },
      { icon: '⚛️', name: 'React Complete Guide', type: 'Documentation', url: 'https://react.dev/learn' },
      { icon: '🏗️', name: 'System Design Primer', type: 'GitHub Resource', url: 'https://github.com/donnemartin/system-design-primer' },
      { icon: '🧮', name: 'LeetCode Top 150', type: 'Practice Problems', url: 'https://leetcode.com/studyplan/top-interview-150/' },
      { icon: '📊', name: 'Data Analytics Portfolio', type: 'Project Ideas', url: 'https://www.kaggle.com/datasets' },
      { icon: '🎤', name: 'STAR Method Guide', type: 'Interview Tips', url: 'https://www.indeed.com/career-advice/interviewing/how-to-use-the-star-interview-response-technique' },
    ];

    const el = document.getElementById('resource-list');
    el.innerHTML = resources.map(r => `
      <div class="resource-item" onclick="window.open('${r.url}','_blank')">
        <div class="resource-icon">${r.icon}</div>
        <div class="resource-info">
          <div class="resource-name">${r.name}</div>
          <div class="resource-type">${r.type}</div>
        </div>
        <span class="resource-arr">→</span>
      </div>`).join('');
  }

  function renderRoleProgress(sessions) {
    const el = document.getElementById('role-progress-list');
    const roles = Object.values(Data.roles);

    el.innerHTML = roles.map(role => {
      const roleSessions = sessions.filter(s => s.roleId === role.id);
      const avg = roleSessions.length
        ? Math.round(roleSessions.reduce((s, r) => s + r.overallScore, 0) / roleSessions.length)
        : 0;
      const attempts = roleSessions.length;
      return `
        <div style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:20px">${role.icon}</span>
              <div>
                <div style="font-size:14px;font-weight:600">${role.title}</div>
                <div style="font-size:11px;color:var(--text-muted)">${attempts} attempt${attempts!==1?'s':''}</div>
              </div>
            </div>
            <span style="font-weight:700;color:${avg>=80?'var(--emerald)':avg>=60?'var(--amber)':'var(--text-muted)'}">${avg ? avg+'%' : 'Not attempted'}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${avg}%;background:${role.gradient}"></div>
          </div>
        </div>`;
    }).join('');
  }

  function viewReport(id) {
    const session = (App.state.user.sessions || []).find(s => String(s.id) === String(id));
    if (session) {
      App.state.reportData = session;
      App.navigate('report');
    }
  }

  function startNew() {
    App.navigate('upload');
  }

  return { render, viewReport, startNew };
})();
