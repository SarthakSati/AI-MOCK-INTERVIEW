// ============================================================
// recruiter.js — Recruiter Panel, Job Board & Reviews
// ============================================================

const RecruiterPage = (() => {
  let comparisonChart = null;
  let distributionChart = null;

  async function getCandidates() {
    let list = await DB.getAllSessions();
    
    // Seed default candidates if empty to make the dashboard look enterprise-grade
    if (list.length === 0) {
      list = [
        {
          id: 101,
          candidateName: 'Rohit Sharma',
          email: 'rohit@example.com',
          role: 'Software Engineer',
          roleId: 'software-engineer',
          overallScore: 84,
          technicalScore: 88,
          hrScore: 80,
          aptitudeScore: 78,
          communicationScore: 82,
          confidenceScore: 89,
          integrityScore: 95,
          duration: 35,
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          strengths: ['Algorithms optimization library', 'Strong Java OOP understanding', 'Fast problem solver'],
          weaknesses: ['Needs more database internals research', 'Could improve microservices scaling details']
        },
        {
          id: 102,
          candidateName: 'Shikha Patel',
          email: 'shikha@example.com',
          role: 'Web Developer',
          roleId: 'web-developer',
          overallScore: 72,
          technicalScore: 70,
          hrScore: 78,
          aptitudeScore: 65,
          communicationScore: 85,
          confidenceScore: 75,
          integrityScore: 90,
          duration: 28,
          date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
          strengths: ['Clean React code structuring', 'Polite behavioral presentation', 'Good CSS understanding'],
          weaknesses: ['Lacks TypeScript depth', 'Testing frameworks details could improve']
        },
        {
          id: 103,
          candidateName: 'Kabir Verma',
          email: 'kabir@example.com',
          role: 'Data Analyst',
          roleId: 'data-analyst',
          overallScore: 58,
          technicalScore: 50,
          hrScore: 60,
          aptitudeScore: 72,
          communicationScore: 65,
          confidenceScore: 50,
          integrityScore: 68,
          duration: 40,
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          strengths: ['SQL complex joins logic', 'Strong statistics background'],
          weaknesses: ['Tab switched 6 times during test', 'Suspicious copying and pasting', 'Lacked confidence']
        }
      ];
      // Save seed data to localStorage so it persists
      const user = JSON.parse(localStorage.getItem('aiprep_user') || '{}');
      user.sessions = list;
      localStorage.setItem('aiprep_user', JSON.stringify(user));
    }

    // Populate integrityScore if missing
    list.forEach(c => {
      if (typeof c.integrityScore === 'undefined') {
        c.integrityScore = c.overallScore > 65 ? App.randomBetween(85, 98) : App.randomBetween(55, 74);
      }
    });

    return list;
  }

  async function render() {
    const list = await getCandidates();

    // Render Stats
    document.getElementById('rec-total-candidates').textContent = list.length;
    const avgScore = Math.round(list.reduce((s, c) => s + c.overallScore, 0) / list.length);
    document.getElementById('rec-avg-score').textContent = avgScore + '%';
    const avgInt = Math.round(list.reduce((s, c) => s + c.integrityScore, 0) / list.length);
    const intEl = document.getElementById('rec-integrity-avg');
    intEl.textContent = avgInt + '%';
    intEl.style.color = avgInt >= 75 ? 'var(--emerald)' : 'var(--rose)';
    const maxScore = Math.max(...list.map(c => c.overallScore));
    document.getElementById('rec-highest-score').textContent = maxScore + '%';

    // Render Candidate Rows
    const tbody = document.getElementById('rec-candidate-rows');
    tbody.innerHTML = list.map(c => {
      const scoreColor = c.overallScore >= 80 ? 'var(--emerald)' : c.overallScore >= 60 ? 'var(--amber)' : 'var(--rose)';
      const intColor = c.integrityScore >= 75 ? 'var(--emerald)' : 'var(--rose)';
      const cheatWarning = c.integrityScore < 75 ? ' ⚠️ flag' : '';
      return `
        <tr>
          <td style="font-weight:600; padding:12px 8px;">${c.candidateName}</td>
          <td style="padding:12px 8px; color:var(--text-secondary)">${c.role}</td>
          <td style="text-align:center; padding:12px 8px; font-weight:700; color:${scoreColor}">${c.overallScore}%</td>
          <td style="text-align:center; padding:12px 8px; font-weight:700; color:${intColor}">${c.integrityScore}%${cheatWarning}</td>
          <td style="padding:12px 8px; color:var(--text-muted); font-size:12px">${App.formatDate(c.date)}</td>
          <td style="text-align:right; padding:12px 8px;">
            <button class="btn btn-ghost btn-sm" onclick="RecruiterPage.viewReport('${c.id}')" style="padding:4px 10px; font-size:11px">Report</button>
            <button class="btn btn-danger btn-sm" onclick="RecruiterPage.deleteSession('${c.id}')" style="padding:4px 10px; font-size:11px; margin-left:4px">Delete</button>
          </td>
        </tr>`;
    }).join('');

    // Setup Comparison and notes selects
    populateCompareDropdowns(list);

    // Render Distribution Chart
    renderDistributionChart(list);

    // Render Job Postings
    renderJobs();
  }

  function populateCompareDropdowns(list) {
    const selA = document.getElementById('compare-a');
    const selB = document.getElementById('compare-b');
    const selNotes = document.getElementById('rec-notes-candidate');
    
    const options = `<option value="">-- Choose Candidate --</option>` + list.map(c => 
      `<option value="${c.id}">${c.candidateName} (${c.overallScore}%)</option>`
    ).join('');

    selA.innerHTML = options;
    selB.innerHTML = options;
    selNotes.innerHTML = options;

    document.getElementById('comparison-details-area').classList.add('hidden');
    document.getElementById('comparison-placeholder').classList.remove('hidden');
    document.getElementById('rec-notes-text').value = '';
  }

  async function updateComparison() {
    const idA = document.getElementById('compare-a').value;
    const idB = document.getElementById('compare-b').value;
    
    if (!idA || !idB) {
      document.getElementById('comparison-details-area').classList.add('hidden');
      document.getElementById('comparison-placeholder').classList.remove('hidden');
      return;
    }

    if (idA === idB) {
      App.toast('Please select two different candidates to compare.', 'info');
      return;
    }

    const list = await getCandidates();
    const candA = list.find(c => String(c.id) === String(idA));
    const candB = list.find(c => String(c.id) === String(idB));

    if (!candA || !candB) return;

    document.getElementById('comparison-placeholder').classList.add('hidden');
    document.getElementById('comparison-details-area').classList.remove('hidden');

    document.getElementById('comp-label-a').textContent = `${candA.candidateName} (Score: ${candA.overallScore}%)`;
    document.getElementById('comp-label-b').textContent = `${candB.candidateName} (Score: ${candB.overallScore}%)`;

    // Render Strengths
    document.getElementById('comp-strengths-a').innerHTML = (candA.strengths || ['No strengths logged']).map(s => `<li>${s}</li>`).join('');
    document.getElementById('comp-strengths-b').innerHTML = (candB.strengths || ['No strengths logged']).map(s => `<li>${s}</li>`).join('');

    // Render Radar Chart
    renderComparisonRadar(candA, candB);
  }

  function renderComparisonRadar(candA, candB) {
    const ctx = document.getElementById('comparison-radar-chart').getContext('2d');
    if (comparisonChart) comparisonChart.destroy();

    const labels = ['Technical', 'Behavioral', 'Communication', 'Confidence', 'Aptitude', 'Problem Solving'];
    const dataA = [
      candA.technicalScore || 0,
      candA.hrScore || 0,
      candA.communicationScore !== undefined ? candA.communicationScore : 0,
      candA.confidenceScore !== undefined ? candA.confidenceScore : 0,
      candA.aptitudeScore !== undefined ? candA.aptitudeScore : 0,
      candA.problemSolvingScore !== undefined ? candA.problemSolvingScore : 0
    ];
    const dataB = [
      candB.technicalScore || 0,
      candB.hrScore || 0,
      candB.communicationScore !== undefined ? candB.communicationScore : 0,
      candB.confidenceScore !== undefined ? candB.confidenceScore : 0,
      candB.aptitudeScore !== undefined ? candB.aptitudeScore : 0,
      candB.problemSolvingScore !== undefined ? candB.problemSolvingScore : 0
    ];

    comparisonChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: labels,
        datasets: [
          {
            label: candA.candidateName,
            data: dataA,
            backgroundColor: 'rgba(99, 102, 241, 0.2)',
            borderColor: '#6366f1',
            pointBackgroundColor: '#6366f1',
            borderWidth: 2
          },
          {
            label: candB.candidateName,
            data: dataB,
            backgroundColor: 'rgba(6, 182, 212, 0.2)',
            borderColor: '#06b6d4',
            pointBackgroundColor: '#06b6d4',
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          r: {
            grid: { color: 'rgba(255,255,255,0.08)' },
            angleLines: { color: 'rgba(255,255,255,0.08)' },
            pointLabels: { color: '#94a3b8', font: { size: 10 } },
            ticks: { display: false },
            suggestedMin: 30,
            suggestedMax: 100
          }
        }
      }
    });
  }

  function renderDistributionChart(list) {
    const ctx = document.getElementById('score-dist-chart').getContext('2d');
    if (distributionChart) distributionChart.destroy();

    const bins = ['50-59', '60-69', '70-79', '80-89', '90-100'];
    const counts = [0, 0, 0, 0, 0];

    list.forEach(c => {
      const s = c.overallScore;
      if (s >= 90) counts[4]++;
      else if (s >= 80) counts[3]++;
      else if (s >= 70) counts[2]++;
      else if (s >= 60) counts[1]++;
      else counts[0]++;
    });

    distributionChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: bins,
        datasets: [{
          label: 'Candidate Count',
          data: counts,
          backgroundColor: '#8b5cf6',
          borderRadius: 4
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
            ticks: { color: '#64748b' }
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#64748b', stepSize: 1 }
          }
        }
      }
    });
  }

  // ── Candidate Review Assessment Notes ──────────────────────
  function loadCandidateReview() {
    const cId = document.getElementById('rec-notes-candidate').value;
    if (!cId) {
      document.getElementById('rec-notes-text').value = '';
      return;
    }
    const notes = DB.getCandidateReview(cId);
    document.getElementById('rec-notes-text').value = notes;
  }

  function saveCandidateReview() {
    const cId = document.getElementById('rec-notes-candidate').value;
    const notes = document.getElementById('rec-notes-text').value.trim();
    
    if (!cId) {
      App.toast('Please select a candidate first.', 'error');
      return;
    }

    DB.saveCandidateReview(cId, notes);
    App.toast('Assessment notes saved successfully.', 'success');
  }

  async function sendInviteEmail() {
    const cId = document.getElementById('rec-notes-candidate').value;
    if (!cId) {
      App.toast('Please select a candidate profile first.', 'error');
      return;
    }

    const list = await getCandidates();
    const c = list.find(item => String(item.id) === String(cId));
    if (!c) return;

    // Show log box
    const logBox = document.getElementById('rec-email-log-box');
    const log = document.getElementById('rec-email-log');
    logBox.classList.remove('hidden');

    const timestamp = new Date().toLocaleTimeString();
    log.innerHTML = `
      [${timestamp}] Initiating retake invite for: ${c.email}...<br>
      [${timestamp}] Constructing customized roadmap assessment...<br>
      [${timestamp}] Simulated mail server responded: 250 Queue OK.<br>
      [${timestamp}] <span style="color:var(--emerald)">SUCCESS: Assessment invite sent.</span>`;
    
    DB.addLog(`Dispatched simulated retake invitation to candidate email: ${c.email}`);
    App.toast(`Invite email sent to ${c.candidateName}!`, 'success');
  }

  // ── Job Postings Manager CRUD ──────────────────────────────
  function renderJobs() {
    let list = DB.getJobPostings();
    
    // Seed default postings if empty
    if (list.length === 0) {
      DB.saveJobPosting({ title: 'Senior React Developer', skills: ['React', 'TypeScript', 'CSS', 'JavaScript'] });
      DB.saveJobPosting({ title: 'Data Engineer (SQL/ML)', skills: ['SQL', 'Python', 'ETL', 'Machine Learning'] });
      list = DB.getJobPostings();
    }

    // Render dropdown in matching page customization
    const matchJobSelect = document.getElementById('setup-job-posting');
    if (matchJobSelect) {
      matchJobSelect.innerHTML = `<option value="standard">Standard Profile (Generic AI Best Fit)</option>` + 
        list.map(j => `<option value="${j.id}">${j.title} (${j.skills.join(', ')})</option>`).join('');
    }

    // Render list in recruiter panel
    const listEl = document.getElementById('rec-jobs-list');
    if (listEl) {
      listEl.innerHTML = list.map(j => `
        <div style="background:rgba(255,255,255,0.02); border:1px solid var(--border); padding:8px 12px; border-radius:var(--radius-sm); display:flex; justify-content:space-between; align-items:center;">
          <div>
            <strong>${j.title}</strong>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">Skills: ${j.skills.join(', ')}</div>
          </div>
          <span style="font-size:10px; color:var(--indigo-light)">Active Vacancy</span>
        </div>`).join('');
    }
  }

  function handleJobSubmit() {
    const title = document.getElementById('job-title').value.trim();
    const skillsText = document.getElementById('job-skills').value.trim();

    if (!title || !skillsText) {
      App.toast('Please provide a Job Title and required skills.', 'error');
      return;
    }

    const skills = skillsText.split(',').map(s => s.trim()).filter(Boolean);
    DB.saveJobPosting({ title, skills });
    
    // Clear inputs
    document.getElementById('job-title').value = '';
    document.getElementById('job-skills').value = '';

    App.toast(`Mock job posted: ${title}`, 'success');
    renderJobs();
  }

  async function viewReport(id) {
    const list = await getCandidates();
    const report = list.find(s => String(s.id) === String(id));
    if (report) {
      App.state.reportData = report;
      App.navigate('report');
    }
  }

  async function deleteSession(id) {
    if (confirm('Are you sure you want to delete this candidate evaluation record?')) {
      await DB.deleteSession(id);
      App.toast('Candidate deleted successfully.', 'success');
      render();
    }
  }

  async function exportAnalytics() {
    const list = await getCandidates();
    let csv = 'Candidate Name,Email,Target Role,Overall Score,Technical,HR,Communication,Confidence,Integrity,Date\n';
    list.forEach(c => {
      csv += `"${c.candidateName}","${c.email}","${c.role}",${c.overallScore}%,${c.technicalScore || 0}%,${c.hrScore || 0}%,${c.communicationScore || 0}%,${c.confidenceScore || 0}%,${c.integrityScore || 0}%,"${new Date(c.date).toLocaleDateString()}"\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recruiter_analytics_export_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    App.toast('CSV analytics exported successfully!', 'success');
  }

  return { render, updateComparison, viewReport, deleteSession, exportAnalytics, loadCandidateReview, saveCandidateReview, sendInviteEmail, handleJobSubmit };
})();
