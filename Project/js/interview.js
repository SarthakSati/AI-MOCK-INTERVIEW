// ============================================================
// interview.js — Interview Engine, Speech, Video, Emotion
// ============================================================

// ── Groq Question Generator ──────────────────────────────────
async function fetchGroqQuestions(role, skills, roundKey) {
  if (!GroqConfig.isConfigured) return null;

  const roundMeta = { technical: 'technical/coding', hr: 'HR/behavioral', aptitude: 'aptitude/logical reasoning' };
  const skillList = (skills && skills.length > 0) ? skills.slice(0, 10).join(', ') : role.skills.join(', ');

  const numQuestions = roundKey === 'technical' ? 10 : 5;
  const expLevel = (App.state.user && App.state.user.experienceLevel) ? App.state.user.experienceLevel : 'Fresher';

  let difficultyRules = '';
  if (roundKey === 'technical') {
    difficultyRules = expLevel === 'Experienced'
      ? 'Vary difficulty: 2 medium, 8 hard. Focus on advanced system architecture, complex edge cases, and leadership.'
      : 'Vary difficulty: 6 easy, 4 medium. Focus on core fundamentals, basic implementation, and theoretical knowledge.';
  } else {
    difficultyRules = expLevel === 'Experienced'
      ? 'Vary difficulty: 1 medium, 4 hard. Expect deep, nuanced behavioral answers.'
      : 'Vary difficulty: 3 easy, 2 medium. Focus on academic projects, internships, and potential.';
  }

  let specificRules = `- Make questions highly specific to the candidate's actual skills listed above`;
  let interviewerRole = 'expert technical interviewer';
  let qType = 'Technical';

  if (roundKey === 'hr') {
    specificRules = `- Mix general behavioral questions (e.g. conflict resolution, teamwork, strengths/weaknesses) with questions about their past experience.\n- DO NOT ask technical coding or project implementation questions.\n- Focus on leadership, communication, and culture fit.`;
    interviewerRole = 'expert HR Manager';
    qType = 'Behavioral';
  } else if (roundKey === 'aptitude') {
    specificRules = `- Ask quantitative, logical reasoning, and puzzle-based questions.\n- Ensure they are solvable without a calculator.\n- Do NOT ask about their resume skills, focus purely on aptitude.`;
    interviewerRole = 'expert puzzle and logical reasoning interviewer';
    qType = 'Aptitude';
  }

  const prompt = `You are an ${interviewerRole}. Generate exactly ${numQuestions} ${roundMeta[roundKey] || roundKey} interview questions for a ${role.title} candidate.

Candidate skills from their resume: ${skillList}

Rules:
${specificRules}
- Each question should be detailed, realistic, and professional
- ${difficultyRules}
- Return ONLY a valid JSON array of objects. No markdown fences, no conversational text.

Format EXACTLY like this:
[{"id":"ai-${roundKey}-1","text":"The actual question text goes here","type":"${qType}","hint":"A short hint goes here"}]`;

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
        temperature: 0.7,
        max_tokens: 2048
      })
    });
    if (!res.ok) throw new Error(`Groq API error: ${res.status} ${await res.text()}`);
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const questions = JSON.parse(cleaned);
    if (Array.isArray(questions) && questions.length > 0) return questions;
  } catch (e) {
    console.warn('Groq fetch failed, using static questions:', e.message);
  }
  return null;
}

// ── Groq Answer Grader ──────────────────────────────────────
async function gradeAnswerWithGroq(questionText, answerText) {
  if (!GroqConfig.isConfigured) return null;

  const prompt = `You are an expert technical interviewer. I asked the candidate the following question:
"${questionText}"

The candidate answered:
"${answerText}"

Evaluate the answer. If the answer is completely wrong or nonsensical, give a score below 30. If it is partially correct, give between 40 and 70. If it is mostly correct, give above 70.
Return ONLY a valid JSON object with a single "score" key (integer 0-100). No markdown fences.
{"score": 85}`;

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
        max_tokens: 128
      })
    });
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return typeof parsed.score === 'number' ? parsed.score : null;
  } catch (e) {
    console.warn('Groq grading failed:', e.message);
    return null;
  }
}

const InterviewPage = (() => {
  let currentRound = 'technical';
  let currentQIndex = 0;
  let allQuestions = {};
  let answers = {};
  let scores = {};
  let timerInterval = null;
  let timeLeft = 120;
  let isRecording = false;
  let recognition = null;
  let stream = null;
  let mediaRecorder = null;
  let emotionInterval = null;
  let aiSpeaking = false;
  let hasIntroduced = false;

  const emotions = ['😐 Neutral', '😊 Confident', '🤔 Thinking', '😀 Engaged', '😌 Calm'];
  const eyeStates = ['👁️ Good Eye Contact', '👁️ Eye Contact', '👀 Focused'];

  function init() {
    const role = Data.roles[App.state.selectedRole];
    if (!role) return;

    // Reset state for fresh interview
    currentRound = 'technical';
    currentQIndex = 0;
    allQuestions = {};
    answers = {};
    scores = {};
    hasIntroduced = false;

    App.state.interviewData = { role, startTime: Date.now(), roundScores: {}, answers: {} };
    startWebcam();
    startEmotionSimulation();
    setupSpeechRecognition();

    // Show loading while Groq generates questions
    showLoadingScreen(role);
    initWithGroq(role);
  }

  let originalQuestionPanelHTML = '';

  function showLoadingScreen(role) {
    const panel = document.getElementById('question-panel');
    if (!panel) return;
    if (!originalQuestionPanelHTML) originalQuestionPanelHTML = panel.innerHTML;
    const isAI = GroqConfig.isConfigured;
    panel.innerHTML = `
      <div style="text-align:center;padding:60px 20px;animation:fadeIn 0.5s ease">
        <div style="font-size:56px;margin-bottom:20px">${isAI ? '🤖' : '📋'}</div>
        <h2 class="heading-md" style="margin-bottom:12px">${isAI ? 'AI is preparing your questions...' : 'Loading your interview...'}</h2>
        <p style="color:var(--text-secondary);margin-bottom:28px">
          ${isAI
        ? `Groq is generating personalized questions based on your resume skills: <strong>${(App.state.parsedData?.skills || []).slice(0, 5).join(', ') || role.skills.slice(0, 5).join(', ')}</strong>`
        : 'Using curated questions for ' + role.title}
        </p>
        <div class="progress-bar" style="max-width:320px;margin:0 auto"><div class="progress-fill" id="ai-load-bar" style="width:0%;transition:width 2s ease"></div></div>
        <p class="text-sm text-muted mt-12" id="ai-load-status">Connecting to Groq...</p>
      </div>`;
    setTimeout(() => {
      const bar = document.getElementById('ai-load-bar');
      if (bar) bar.style.width = '80%';
    }, 100);
  }

  async function initWithGroq(role) {
    const skills = App.state.parsedData?.skills || [];
    const roundKeys = Object.keys(role.rounds);

    // Fetch all rounds in parallel
    const results = await Promise.all(
      roundKeys.map(k => fetchGroqQuestions(role, skills, k))
    );

    allQuestions = {};
    roundKeys.forEach((k, i) => {
      allQuestions[k] = results[i] || [...role.rounds[k].questions];
    });

    const source = GroqConfig.isConfigured && results.some(r => r !== null) ? '✨ AI-personalized questions ready!' : '📋 Interview ready!';
    App.toast(source, 'success');

    // Finish load bar
    const bar = document.getElementById('ai-load-bar');
    if (bar) bar.style.width = '100%';
    await App.sleep(400);

    // Restore original UI
    const panel = document.getElementById('question-panel');
    if (panel && originalQuestionPanelHTML) {
      panel.innerHTML = originalQuestionPanelHTML;
    }

    renderSidebar(role);
    loadRound('technical');
    const statusEl = document.getElementById('ai-status-text');
    if (statusEl) statusEl.textContent = 'Preparing question...';
  }

  // buildQuestions is now handled dynamically inside initWithGroq
  // Kept as fallback for direct calls
  function buildQuestions(role) {
    allQuestions = {};
    Object.keys(role.rounds).forEach(roundKey => {
      allQuestions[roundKey] = [...role.rounds[roundKey].questions];
    });
  }

  function renderSidebar(role) {
    document.getElementById('iv-role-icon').textContent = role.icon;
    document.getElementById('iv-role-name').textContent = role.title;
    const skills = App.state.parsedData?.skills || [];
    document.getElementById('iv-role-sub').textContent =
      GroqConfig.isConfigured && skills.length > 0
        ? `AI questions · ${skills.slice(0, 3).join(', ')}`
        : 'Interview in Progress';

    const tabsContainer = document.getElementById('round-tabs');
    tabsContainer.innerHTML = Object.entries(role.rounds).map(([key, round]) => {
      const count = allQuestions[key]?.length || round.questions.length;
      return `
      <button class="round-tab ${key === 'technical' ? 'active' : ''}" 
              id="tab-${key}" onclick="InterviewPage.switchRound('${key}')">
        <span class="round-tab-icon">${round.icon}</span>
        <div class="round-tab-info">
          <div class="round-tab-name">${round.name}</div>
          <div class="round-tab-count">${count} Questions ${GroqConfig.isConfigured ? '✨' : ''}</div>
        </div>
        <span class="round-tab-status" id="tab-status-${key}">○</span>
      </button>`;
    }).join('');
  }

  function loadRound(roundKey) {
    currentRound = roundKey;
    if (!answers[roundKey]) answers[roundKey] = {};
    currentQIndex = Object.keys(answers[roundKey]).length;

    document.querySelectorAll('.round-tab').forEach(t => t.classList.remove('active'));
    const tab = document.getElementById(`tab-${roundKey}`);
    if (tab) tab.classList.add('active');

    // Restore original UI if it was wiped by showRoundComplete
    const panel = document.getElementById('question-panel');
    if (panel && originalQuestionPanelHTML && !document.getElementById('q-text')) {
      panel.innerHTML = originalQuestionPanelHTML;
    }

    renderQuestion();
    updateOverallProgress();
  }

  function renderQuestion() {
    const role = Data.roles[App.state.selectedRole];
    const questions = allQuestions[currentRound];
    if (!questions || currentQIndex >= questions.length) {
      showRoundComplete();
      return;
    }
    const q = questions[currentQIndex];
    const total = questions.length;

    document.getElementById('q-counter').textContent = `Question ${currentQIndex + 1} of ${total}`;
    document.getElementById('q-type-tag').textContent = q.type;
    document.getElementById('q-text').textContent = q.text;

    // Progress bar
    const pct = ((currentQIndex) / total) * 100;
    document.getElementById('q-progress-fill').style.width = pct + '%';

    // Clear previous answer
    document.getElementById('answer-textarea').value = answers[currentRound][q.id] || '';
    document.getElementById('transcript-display').textContent = '';
    document.getElementById('transcript-display').className = 'transcript-area';
    document.getElementById('hint-panel').classList.add('hidden');
    document.getElementById('hint-text').textContent = q.hint;

    resetTimer();

    let textToSpeak = q.text;
    if (!hasIntroduced) {
      const candidateName = App.state.user.name ? App.state.user.name.split(' ')[0] : 'there';
      textToSpeak = `Hello ${candidateName}, my name is Alex. I am your AI assistant and I will be taking your interview today. Let's start! ${q.text}`;
      hasIntroduced = true;
    }

    aiAnnounceQuestion(textToSpeak);
  }

  async function aiAnnounceQuestion(text) {
    const aiEl = document.getElementById('ai-avatar-ring');
    const aiStatusEl = document.getElementById('ai-status-text');
    aiSpeaking = true;
    if (aiEl) aiEl.classList.add('speaking');
    if (aiStatusEl) aiStatusEl.textContent = 'Speaking...';

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.9; utter.pitch = 1.1; utter.volume = 0.85;
      const voices = window.speechSynthesis.getVoices();
      const pref = voices.find(v => v.name.includes('Google') || v.name.includes('Microsoft') || v.lang === 'en-US');
      if (pref) utter.voice = pref;
      utter.onend = () => {
        aiSpeaking = false;
        if (aiEl) aiEl.classList.remove('speaking');
        if (aiStatusEl) aiStatusEl.textContent = 'Listening...';
      };
      window.speechSynthesis.speak(utter);
    } else {
      await App.sleep(2000);
      aiSpeaking = false;
      if (aiEl) aiEl.classList.remove('speaking');
    }
  }

  function resetTimer() {
    clearInterval(timerInterval);
    timeLeft = 120;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
      timeLeft--;
      updateTimerDisplay();
      if (timeLeft <= 0) { clearInterval(timerInterval); autoSubmitAnswer(); }
      if (timeLeft === 30) App.toast('30 seconds remaining!', 'info');
    }, 1000);
  }

  function updateTimerDisplay() {
    const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const s = (timeLeft % 60).toString().padStart(2, '0');
    const el = document.getElementById('question-timer');
    if (el) {
      el.textContent = `⏱ ${m}:${s}`;
      el.style.color = timeLeft <= 30 ? 'var(--rose)' : '';
    }
  }

  function setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      document.getElementById('mic-btn').title = 'Speech recognition not supported in this browser';
      return;
    }
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let interim = '', final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t;
        else interim += t;
      }
      const transcriptEl = document.getElementById('transcript-display');
      const current = transcriptEl.dataset.final || '';
      const display = current + final;
      transcriptEl.dataset.final = display;
      transcriptEl.textContent = display + interim;
      transcriptEl.className = 'transcript-area has-text';

      // Sync to textarea
      document.getElementById('answer-textarea').value = display + interim;
    };

    recognition.onerror = (e) => {
      if (e.error !== 'no-speech') App.toast('Microphone error: ' + e.error, 'error');
      stopRecording();
    };
  }

  function toggleRecording() {
    isRecording ? stopRecording() : startRecording();
  }

  function startRecording() {
    if (!recognition) { App.toast('Speech recognition not available. Please type your answer.', 'info'); return; }
    isRecording = true;
    const btn = document.getElementById('mic-btn');
    btn.classList.add('recording');
    btn.title = 'Click to stop recording';
    document.getElementById('mic-status').textContent = '🔴 Recording...';
    document.getElementById('mic-waves').classList.add('active');
    const transcriptEl = document.getElementById('transcript-display');
    transcriptEl.dataset.final = document.getElementById('answer-textarea').value;
    recognition.start();
  }

  function stopRecording() {
    isRecording = false;
    const btn = document.getElementById('mic-btn');
    btn.classList.remove('recording');
    btn.title = 'Click to start recording';
    document.getElementById('mic-status').textContent = '🎤 Click mic to answer verbally';
    document.getElementById('mic-waves').classList.remove('active');
    if (recognition) { try { recognition.stop(); } catch (e) { } }
  }

  async function startWebcam() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      const videoEl = document.getElementById('user-video');
      if (videoEl) { videoEl.srcObject = stream; videoEl.play(); }
      document.getElementById('video-placeholder').classList.add('hidden');
      document.getElementById('user-video').classList.remove('hidden');
    } catch (e) {
      console.log('Webcam not available:', e.message);
    }
  }

  function startEmotionSimulation() {
    const updateEmotion = () => {
      const emotionEl = document.getElementById('emotion-display');
      const eyeEl = document.getElementById('eye-display');
      const confEl = document.getElementById('confidence-display');
      if (emotionEl) emotionEl.textContent = emotions[App.randomBetween(0, emotions.length - 1)];
      if (eyeEl) eyeEl.textContent = eyeStates[App.randomBetween(0, eyeStates.length - 1)];
      if (confEl) {
        const conf = App.randomBetween(65, 95);
        confEl.textContent = `💪 ${conf}% Confident`;
      }
    };
    updateEmotion();
    emotionInterval = setInterval(updateEmotion, 3500);
  }

  // AI interviewer panel is rendered in static HTML — no dynamic replacement needed

  function showHint() {
    document.getElementById('hint-panel').classList.remove('hidden');
  }

  async function submitAnswer() {
    clearInterval(timerInterval);
    stopRecording();
    const textareaVal = document.getElementById('answer-textarea').value.trim();
    const transcriptFinal = document.getElementById('transcript-display').dataset.final || '';
    const answer = textareaVal || transcriptFinal;

    if (!answer) { App.toast('Please provide an answer before submitting.', 'error'); return; }

    const q = allQuestions[currentRound][currentQIndex];
    if (!answers[currentRound]) answers[currentRound] = {};
    answers[currentRound][q.id] = answer;

    // Show loading state on button
    const btnElements = document.querySelectorAll('.question-actions button');
    btnElements.forEach(b => b.disabled = true);
    App.toast('AI is grading your answer...', 'info');

    // Score this answer using Groq AI (or fallback to basic algorithm)
    let score = null;
    if (GroqConfig.isConfigured) {
      score = await gradeAnswerWithGroq(q.text, answer);
    }

    if (score === null) {
      const wordCount = answer.split(/\s+/).filter(Boolean).length;
      score = Math.min(100, 40 + wordCount * 1.2 + App.randomBetween(0, 20));
      if (wordCount > 50) score += 10;
      if (wordCount > 100) score += 10;
      score = Math.round(Math.min(100, score));
    }

    if (!scores[currentRound]) scores[currentRound] = [];
    scores[currentRound].push(score);

    App.state.interviewData.answers[q.id] = { answer, score, questionId: q.id };
    App.toast(`Answer submitted! Score: ${score}/100`, score > 60 ? 'success' : 'info');

    currentQIndex++;

    btnElements.forEach(b => b.disabled = false);
    renderQuestion();
    updateOverallProgress();
  }

  function autoSubmitAnswer() {
    const answer = document.getElementById('answer-textarea').value.trim();
    if (answer) submitAnswer();
    else {
      App.toast('Time up! Moving to next question.', 'info');
      currentQIndex++;
      setTimeout(() => renderQuestion(), 500);
    }
  }

  function showRoundComplete() {
    clearInterval(timerInterval);
    stopRecording();

    const roundScore = (scores[currentRound] && scores[currentRound].length > 0)
      ? Math.round(scores[currentRound].reduce((a, b) => a + b, 0) / scores[currentRound].length)
      : 0;
    App.state.interviewData.roundScores[currentRound] = roundScore;

    const statusEl = document.getElementById(`tab-status-${currentRound}`);
    if (statusEl) { statusEl.textContent = '✅'; }
    document.querySelectorAll(`#tab-${currentRound}`).forEach(t => t.classList.add('completed'));

    document.getElementById('question-panel').innerHTML = `
      <div style="text-align:center;padding:60px 20px;animation:fadeIn 0.5s ease">
        <div style="font-size:64px;margin-bottom:20px">🎉</div>
        <h2 class="heading-md" style="margin-bottom:12px">${getRoundName(currentRound)} Round Complete!</h2>
        <p style="color:var(--text-secondary);margin-bottom:8px">Your Score</p>
        <div style="font-size:56px;font-weight:900;font-family:'Space Grotesk',sans-serif;background:var(--grad-primary);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${roundScore}%</div>
        <p style="color:var(--text-secondary);margin-top:16px;margin-bottom:32px">
          ${roundScore >= 80 ? '🌟 Excellent performance!' : roundScore >= 60 ? '👍 Good job! Room to improve.' : '📚 Keep practicing!'}
        </p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          ${getNextRoundButton()}
          <button class="btn btn-primary btn-lg" onclick="InterviewPage.finishInterview()">
            📊 View Full Report
          </button>
        </div>
      </div>
    `;
    updateOverallProgress();
  }

  function getRoundName(key) {
    const role = Data.roles[App.state.selectedRole];
    return role.rounds[key]?.name || key;
  }

  function getNextRoundButton() {
    const role = Data.roles[App.state.selectedRole];
    const roundKeys = Object.keys(role.rounds);
    const idx = roundKeys.indexOf(currentRound);
    if (idx < roundKeys.length - 1) {
      const next = roundKeys[idx + 1];
      return `<button class="btn btn-outline btn-lg" onclick="InterviewPage.switchRound('${next}')">Next: ${role.rounds[next].name} →</button>`;
    }
    return '';
  }

  function switchRound(key) {
    loadRound(key);
    document.getElementById('question-panel').scrollTop = 0;
  }

  function updateOverallProgress() {
    const role = Data.roles[App.state.selectedRole];
    const allRoundKeys = Object.keys(role.rounds);
    const totalQ = allRoundKeys.reduce((s, k) => s + (allQuestions[k]?.length || 0), 0);
    const answeredQ = Object.values(answers).reduce((s, rnd) => s + Object.keys(rnd).length, 0);
    const pct = totalQ > 0 ? Math.round((answeredQ / totalQ) * 100) : 0;

    const overallEl = document.getElementById('overall-progress');
    const overallPctEl = document.getElementById('overall-pct');
    if (overallEl) overallEl.style.width = pct + '%';
    if (overallPctEl) overallPctEl.textContent = pct + '%';

    const completedRounds = Object.keys(App.state.interviewData.roundScores).length;
    const avgScore = completedRounds > 0
      ? Math.round(Object.values(App.state.interviewData.roundScores).reduce((a, b) => a + b, 0) / completedRounds)
      : 0;
    const avgEl = document.getElementById('live-avg-score');
    if (avgEl) avgEl.textContent = avgScore + '%';
  }

  function finishInterview() {
    clearInterval(timerInterval);
    clearInterval(emotionInterval);
    stopRecording();
    if (stream) stream.getTracks().forEach(t => t.stop());
    window.speechSynthesis && window.speechSynthesis.cancel();
    generateReport();
  }

  function generateReport() {
    const role = Data.roles[App.state.selectedRole];
    const roundScores = App.state.interviewData.roundScores;

    // Fill in any unanswered rounds
    Object.keys(role.rounds).forEach(k => {
      if (!roundScores[k]) roundScores[k] = App.randomBetween(45, 75);
    });

    const scoreValues = Object.values(roundScores);
    const overallScore = Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length);

    const report = {
      role: role.title, roleIcon: role.icon, roleId: role.id,
      candidateName: App.state.user.name,
      date: new Date().toISOString(),
      overallScore,
      technicalScore: roundScores.technical || 0,
      hrScore: roundScores.hr || 0,
      aptitudeScore: roundScores.aptitude || 0,
      communicationScore: App.randomBetween(60, 90),
      confidenceScore: App.randomBetween(65, 95),
      duration: Math.round((Date.now() - App.state.interviewData.startTime) / 60000),
      strengths: getStrengths(role, overallScore),
      weaknesses: getWeaknesses(role, overallScore),
      suggestions: getSuggestions(role, overallScore),
      roundScores,
    };

    App.state.reportData = report;

    // Save to local history
    App.state.user.sessions = App.state.user.sessions || [];
    App.state.user.sessions.unshift({ ...report, id: Date.now() });
    App.saveUser();

    // Save session to MongoDB Atlas
    DB.saveSession({ ...report, id: App.state.user.sessions[0].id })
      .then(res => {
        if (res.success) App.toast('☁️ Session saved to Atlas', 'success');
      })
      .catch(() => { }); // silent fail — local copy is already saved

    App.navigate('report');
  }

  function getStrengths(role, score) {
    const pool = {
      'data-analyst': ['Strong SQL fundamentals demonstrated', 'Good understanding of data visualization principles', 'Solid statistical knowledge', 'Clear analytical thinking process', 'Well-structured problem decomposition'],
      'web-developer': ['Strong grasp of JavaScript concepts', 'Good understanding of React ecosystem', 'Clear communication of technical decisions', 'Solid knowledge of web performance', 'Good REST API design understanding'],
      'software-engineer': ['Strong algorithmic thinking', 'Clear system design approach', 'Good knowledge of design patterns', 'Solid understanding of scalability concepts', 'Well-reasoned architectural trade-offs'],
    };
    const items = pool[role.id] || pool['software-engineer'];
    return items.slice(0, score >= 75 ? 4 : 3);
  }

  function getWeaknesses(role, score) {
    const pool = {
      'data-analyst': ['Could expand on machine learning model evaluation metrics', 'Limited exposure to big data tools (Spark, Hadoop)', 'Needs more depth in statistical hypothesis testing', 'Could strengthen ETL pipeline experience'],
      'web-developer': ['Could deepen TypeScript/advanced type knowledge', 'Limited experience with testing frameworks (Jest, Cypress)', 'Could improve knowledge of CI/CD pipelines', 'Needs more exposure to containerization (Docker)'],
      'software-engineer': ['Could strengthen knowledge of distributed consensus algorithms', 'Limited cloud infrastructure experience', 'Could improve on system monitoring & observability', 'Needs more exposure to database internals'],
    };
    const items = pool[role.id] || pool['software-engineer'];
    return items.slice(0, score < 70 ? 4 : 3);
  }

  function getSuggestions(role, score) {
    return [
      `Practice ${role.title} interview questions on LeetCode and similar platforms daily.`,
      'Work on a personal project to demonstrate hands-on skills.',
      'Improve verbal communication by recording and reviewing your answers.',
      'Study system design concepts using resources like "Designing Data-Intensive Applications".',
      `Join online communities and contribute to open-source ${role.title} projects.`,
    ];
  }

  function skipRound() {
    const questions = allQuestions[currentRound];
    if (questions) {
      currentQIndex = questions.length;
      renderQuestion();
    }
  }

  return { init, toggleRecording, submitAnswer, showHint, switchRound, finishInterview, loadRound, skipRound };
})();
