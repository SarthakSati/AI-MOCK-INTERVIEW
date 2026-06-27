// ============================================================
// group_discussion.js — Mock Multi-Agent AI Group Discussion
// ============================================================

const GroupDiscussionPage = (() => {
  let stream = null;
  let recognition = null;
  let isRecording = false;
  let activeTurn = 'moderator';
  let debateActive = false;
  let speakTimer = null;
  let userSpeakingTime = 0;
  let speakSecondsInterval = null;
  let topic = '';
  let transcriptList = [];
  let nextAgentTimeout = null;

  const topics = [
    'Should startups start with a Monolith or Microservices architecture?',
    'Is AI code generation going to replace entry-level software developers?',
    'SQL vs NoSQL: Which database paradigm is better for high-scale enterprise apps?',
    'Has Remote Work permanently reduced software engineering team velocity?'
  ];

  const agentProfiles = {
    agent1: { name: 'Rohan (Tech Lead)', emoji: '👨‍💼', pitch: 0.85, rate: 0.95, style: 'rational, data-driven SDE' },
    agent2: { name: 'Priya (SDE-2)', emoji: '👩‍💻', pitch: 1.15, rate: 1.05, style: 'pragmatic product-focused developer' },
    agent3: { name: 'John (Architect)', emoji: '👨‍🎓', pitch: 0.70, rate: 0.85, style: 'visionary, security-first infrastructure lead' }
  };

  function init() {
    debateActive = true;
    userSpeakingTime = 0;
    transcriptList = [];
    document.getElementById('gd-user-time').textContent = '0s';
    document.getElementById('gd-interruption-score').textContent = 'Perfect';
    document.getElementById('gd-interruption-score').style.color = 'var(--emerald)';
    document.getElementById('gd-transcript-log').innerHTML = '';

    // Pick random topic
    topic = topics[App.randomBetween(0, topics.length - 1)];
    document.getElementById('gd-topic-title').innerHTML = `Topic: <span class="gradient-text">${topic}</span>`;

    // Start webcam
    startWebcam();
    setupSpeechRecognition();

    // Start discussion loop
    startDiscussion();
  }

  async function startWebcam() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      const videoEl = document.getElementById('gd-user-video');
      if (videoEl) {
        videoEl.srcObject = stream;
        videoEl.play();
      }
      document.getElementById('gd-user-video-placeholder').classList.add('hidden');
      document.getElementById('gd-user-video').classList.remove('hidden');
    } catch (e) {
      console.log('Webcam not available in Group Discussion:', e.message);
    }
  }

  function setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    recognition = new SpeechRecognition();
    recognition.continuous = false; // Turn-based speaking
    recognition.interimResults = false;
    recognition.lang = App.state.customization.language === 'Hindi' ? 'hi-IN' : 'en-US';

    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      document.getElementById('gd-text-input').value = text;
      App.toast('Speech transcribed. Click "Submit" to enter debate.', 'success');
      stopRecording();
    };

    recognition.onerror = (e) => {
      if (e.error !== 'no-speech') App.toast('Discussion mic error: ' + e.error, 'error');
      stopRecording();
    };
  }

  function toggleRecording() {
    isRecording ? stopRecording() : startRecording();
  }

  function startRecording() {
    if (!recognition) {
      App.toast('Speech recognition not available. Please type your argument.', 'info');
      return;
    }
    
    // Interrupt AI if they are speaking
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      clearTimeout(nextAgentTimeout);
      DB.addLog('Candidate interjected and interrupted active speaker.');
      document.getElementById('gd-interruption-score').textContent = 'Tactical Interjection';
      document.getElementById('gd-interruption-score').style.color = 'var(--amber)';
    }

    isRecording = true;
    recognition.start();
    document.getElementById('gd-speak-btn').classList.add('recording');
    document.getElementById('gd-speak-btn').textContent = '🔴 Listening...';
    document.getElementById('gd-user-speaking').textContent = '🎙️ Speaking Live';
    document.getElementById('gd-user-speaking').style.color = 'var(--rose)';
    document.getElementById('gd-mic-label').textContent = 'Speak clearly. Click again to complete interjection.';

    // Start timer
    speakSecondsInterval = setInterval(() => {
      userSpeakingTime++;
      document.getElementById('gd-user-time').textContent = userSpeakingTime + 's';
    }, 1000);
  }

  function stopRecording() {
    isRecording = false;
    if (recognition) { try { recognition.stop(); } catch (e) {} }
    document.getElementById('gd-speak-btn').classList.remove('recording');
    document.getElementById('gd-speak-btn').textContent = '🎙️ Speak / Interject';
    document.getElementById('gd-user-speaking').textContent = '🎙️ Mic Muted';
    document.getElementById('gd-user-speaking').style.color = 'var(--rose)';
    document.getElementById('gd-mic-label').textContent = 'Mic is muted. Press button to interrupt and debate.';
    clearInterval(speakSecondsInterval);
  }

  function appendLog(speaker, text, colorClass = '') {
    const area = document.getElementById('gd-transcript-log');
    if (!area) return;

    const p = document.createElement('p');
    p.style.marginBottom = '8px';
    p.innerHTML = `<strong class="${colorClass}">${speaker}:</strong> ${text}`;
    area.appendChild(p);
    area.scrollTop = area.scrollHeight;

    transcriptList.push(`${speaker}: ${text}`);
  }

  async function speakText(text, agentKey) {
    if (!debateActive) return;

    const agent = agentProfiles[agentKey];
    const avatar = document.getElementById(`gd-avatar-${agentKey}`);
    const status = document.getElementById(`gd-status-${agentKey}`);

    if (avatar) avatar.classList.add('speaking-active');
    if (status) {
      status.textContent = 'Speaking...';
      status.style.color = 'var(--emerald)';
    }

    if ('speechSynthesis' in window) {
      return new Promise((resolve) => {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = agent ? agent.rate : 0.9;
        utter.pitch = agent ? agent.pitch : 1.0;
        
        // Multi-language voice adjustment
        const lang = App.state.customization.language;
        if (lang === 'Hindi') utter.lang = 'hi-IN';
        else if (lang === 'Hinglish') utter.lang = 'hi-IN';
        else utter.lang = 'en-US';

        const voices = window.speechSynthesis.getVoices();
        const pref = voices.find(v => v.lang.startsWith(utter.lang));
        if (pref) utter.voice = pref;

        utter.onend = () => {
          if (avatar) avatar.classList.remove('speaking-active');
          if (status) {
            status.textContent = 'Listening';
            status.style.color = 'var(--text-muted)';
          }
          resolve();
        };

        window.speechSynthesis.speak(utter);
      });
    } else {
      await App.sleep(4000);
      if (avatar) avatar.classList.remove('speaking-active');
      if (status) {
        status.textContent = 'Listening';
        status.style.color = 'var(--text-muted)';
      }
    }
  }

  async function startDiscussion() {
    // Moderator introduces the discussion
    const introText = `Welcome candidates to the group discussion. Today we are debating: "${topic}". Rohan, please start the conversation by expressing your view.`;
    appendLog('Moderator', introText, 'text-amber');
    await speakText(introText, 'moderator');
    
    // Trigger Rohan
    runAgentTurn('agent1');
  }

  async function runAgentTurn(agentKey) {
    if (!debateActive) return;

    activeTurn = agentKey;
    const agent = agentProfiles[agentKey];

    // Generate speech text via Groq (or fallback)
    const speechText = await generateAgentSpeech(agentKey);
    appendLog(agent.name, speechText, agentKey === 'agent1' ? 'gradient-text' : agentKey === 'agent2' ? 'text-cyan' : 'text-rose');
    await speakText(speechText, agentKey);

    // Schedule next agent after a short pause (if candidate doesn't interject)
    if (debateActive) {
      const nextAgentMap = { agent1: 'agent2', agent2: 'agent3', agent3: 'agent1' };
      const nextKey = nextAgentMap[agentKey];
      nextAgentTimeout = setTimeout(() => {
        runAgentTurn(nextKey);
      }, App.randomBetween(2500, 4000));
    }
  }

  async function generateAgentSpeech(agentKey) {
    if (!GroqConfig.isConfigured || App.state.apiFallbackActive) {
      return getCachedAgentSpeech(agentKey);
    }

    const agent = agentProfiles[agentKey];
    const history = transcriptList.slice(-4).join('\n');
    const prompt = `You are ${agent.name}, acting as a ${agent.style} in a group discussion.
The topic is: "${topic}"
Conversation history:
${history}

Generate a short, argumentative rebuttal or statement supporting/disagreeing with the previous points. 
Rules:
- Keep it to exactly 2 to 3 sentences (under 60 words).
- Speak in first-person context.
- Directly refer to other participants by name (Rohan, Priya, John, or Candidate) if replying to them.
- Speak in ${App.state.customization.language} style (English, Hindi, or Hinglish).
- Return ONLY the spoken text, no quotes or metadata.`;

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
          temperature: 0.8,
          max_tokens: 150
        })
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      return data?.choices?.[0]?.message?.content?.trim() || getCachedAgentSpeech(agentKey);
    } catch (e) {
      return getCachedAgentSpeech(agentKey);
    }
  }

  function getCachedAgentSpeech(agentKey) {
    const pool = {
      agent1: [
        "From my perspective, building a monolith is much safer initially. We avoid network latency and configuration overhead, which saves significant engineering hours.",
        "I agree that scaling is important, but microservices introduce huge complexity. If our team is small, we should focus on business value first.",
        "We need solid metrics. Microservices look good on resume but they often lead to distributed monoliths if boundaries are drawn poorly."
      ],
      agent2: [
        "Monoliths are simple, but they slow down deployments. With microservices, my team can deploy React code independently without breaking John's backend services.",
        "We have CDNs and caching to deal with latency. The agility that separate services provide is always worth the minor infrastructure cost.",
        "If a single database is a bottleneck, separate service layers allow us to optimize queries specifically for the product needs."
      ],
      agent3: [
        "From a security and audit logging perspective, monoliths make permission enforcement easier but create a single point of failure.",
        "Infrastructure orchestration like Kubernetes solves most microservices complaints. It is better to architect for scalability from day one.",
        "Let's not forget data consistency. Transactions across multiple service boundaries require Saga patterns which are notoriously hard to test."
      ]
    };

    const list = pool[agentKey];
    return list[App.randomBetween(0, list.length - 1)];
  }

  async function submitTextArgument() {
    const input = document.getElementById('gd-text-input');
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    clearTimeout(nextAgentTimeout);
    
    // Add to logs
    const candidateName = App.state.user.name ? App.state.user.name.split(' ')[0] : 'You';
    appendLog(candidateName, text, 'text-emerald');
    App.toast('Argument submitted to discussion board.', 'success');

    // AI evaluates argument strength (mock logs)
    DB.addLog(`Candidate entered debate: "${text.substring(0, 40)}..."`);
    
    // Simulate AI rebuttal: Priya responds to Candidate after 1.5s
    nextAgentTimeout = setTimeout(() => {
      runRebuttalToCandidate(text);
    }, 1500);
  }

  async function runRebuttalToCandidate(candidateArg) {
    if (!debateActive) return;

    activeTurn = 'agent2'; // Priya responds
    const agent = agentProfiles.agent2;

    let responseText = `I understand your point, but we cannot ignore developer velocity. If we block team members on a single code repository, it stunts startup speed.`;
    
    if (GroqConfig.isConfigured && !App.state.apiFallbackActive) {
      const prompt = `You are Priya, a pragmatic developer in a group discussion. 
Candidate made this argument: "${candidateArg}"
Respond directly to the candidate's point. Disagree or build upon it.
Keep it strictly under 50 words (2 sentences). Speak in ${App.state.customization.language}.`;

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
            max_tokens: 120
          })
        });
        if (res.ok) {
          const data = await res.json();
          responseText = data?.choices?.[0]?.message?.content?.trim() || responseText;
        }
      } catch (e) {}
    }

    appendLog(agent.name, responseText, 'text-cyan');
    await speakText(responseText, 'agent2');

    // Continue round
    nextAgentTimeout = setTimeout(() => {
      runAgentTurn('agent3');
    }, 2000);
  }

  function leaveDiscussion() {
    debateActive = false;
    clearTimeout(nextAgentTimeout);
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    stopRecording();
    App.toast('Mock Group Discussion finished.', 'info');
    
    // Save discussion dummy session score
    const session = {
      role: 'Group Discussion',
      roleIcon: '🗣️',
      roleId: 'group-discussion',
      candidateName: App.state.parsedData?.name || App.state.user.name || 'Candidate',
      date: new Date().toISOString(),
      overallScore: Math.min(100, 65 + userSpeakingTime * 0.5 + App.randomBetween(0, 15)),
      technicalScore: App.randomBetween(70, 90),
      hrScore: App.randomBetween(75, 95),
      communicationScore: Math.min(100, 70 + userSpeakingTime * 0.8),
      confidenceScore: App.randomBetween(80, 95),
      integrityScore: 100,
      duration: Math.max(1, Math.round(userSpeakingTime / 60)),
      strengths: ['Active interjections in debates', 'Good communication flow', 'Responsive argument handling'],
      weaknesses: ['Could structure architectural boundaries clearer'],
      suggestions: ['Continue practicing debating technical trade-offs live.'],
      roundScores: { technical: 80, hr: 85 }
    };

    App.state.reportData = session;
    App.state.user.sessions = App.state.user.sessions || [];
    App.state.user.sessions.unshift({ ...session, id: Date.now() });
    App.saveUser();
    
    DB.saveSession(session).then(() => {
      App.toast('☁️ Group Discussion saved to database', 'success');
    }).catch(()=>{});

    App.navigate('report');
  }

  return { init, toggleRecording, submitTextArgument, leaveDiscussion };
})();
