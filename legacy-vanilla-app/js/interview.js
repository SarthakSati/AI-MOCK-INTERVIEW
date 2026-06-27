// ============================================================
// interview.js — Overhauled Adaptive Interview Engine & Monaco Playground
// ============================================================

// Global variables for Monaco
let monacoEditor = null;

const InterviewPage = (() => {
  let currentRound = 'technical';
  let currentQIndex = 0;
  let allQuestions = {}; // Cache of active round questions
  let answers = {};
  let scores = {};
  let timerInterval = null;
  let timeLeft = 120;
  let isRecording = false;
  let recognition = null;
  let stream = null;
  let mediaRecorder = null;
  let audioChunks = [];
  let recordedClips = {}; // Maps question ID -> blob audio URL
  let telemetryInterval = null;
  let aiSpeaking = false;
  let hasIntroduced = false;
  let activeDifficulty = 'Easy'; // Easy, Medium, Hard
  let integrityScore = 100;
  let warningCount = 0;
  let cheatLogs = [];
  
  // Real telemetry accumulators
  let confidenceSamples = [];
  let codeRunsCount = 0;
  let codeSuccessCount = 0;
  let hintsUsedCount = 0;

  const emotions = ['😐 Neutral', '😊 Confident', '🤔 Thinking', '😀 Engaged', '😌 Calm'];
  const eyeStates = ['👁️ Good Eye Contact', '👁️ Eye Contact', '👀 Focused'];

  function init() {
    const role = Data.roles[App.state.selectedRole];
    if (!role) return;

    // Reset page states
    currentRound = 'technical';
    currentQIndex = 0;
    allQuestions = {};
    answers = {};
    scores = {};
    recordedClips = {};
    hasIntroduced = false;
    integrityScore = 100;
    warningCount = 0;
    cheatLogs = [];
    
    // Reset telemetry
    confidenceSamples = [];
    codeRunsCount = 0;
    codeSuccessCount = 0;
    hintsUsedCount = 0;

    // Set initial difficulty based on experience level
    const custom = App.state.customization || {};
    activeDifficulty = custom.expLevel === 'Experienced' ? 'Medium' : 'Easy';

    App.state.interviewData = { 
      role, 
      startTime: Date.now(), 
      roundScores: {}, 
      answers: {},
      customization: { ...custom } 
    };

    // UI resets
    startWebcam();
    setupSpeechRecognition();
    setupAntiCheating();

    // Show loading while we generate the first adaptive question
    showLoadingScreen(role);
    loadNextAdaptiveQuestion(true);
  }

  function showLoadingScreen(role) {
    const panel = document.getElementById('question-panel');
    if (!panel) return;
    
    panel.innerHTML = `
      <div style="text-align:center;padding:60px 20px;animation:fadeIn 0.5s ease">
        <div style="font-size:56px;margin-bottom:20px">🤖</div>
        <h2 class="heading-md" style="margin-bottom:12px">AI Interviewer is preparing...</h2>
        <p style="color:var(--text-secondary);margin-bottom:28px">
          Configuring target company: <strong>${App.state.customization.companyTrack}</strong><br>
          Interviewer personality: <strong>${App.state.customization.personality}</strong><br>
          Starting difficulty: <strong>${activeDifficulty}</strong>
        </p>
        <div class="progress-bar" style="max-width:320px;margin:0 auto">
          <div class="progress-fill" id="ai-load-bar" style="width:20%"></div>
        </div>
        <p class="text-sm text-muted mt-12" id="ai-load-status">Connecting to adaptive engine...</p>
      </div>`;
  }

  // ── Adaptive Question Generator ────────────────────────────
  async function loadNextAdaptiveQuestion(isFirst = false) {
    const role = Data.roles[App.state.selectedRole];
    const custom = App.state.customization;

    // Handle round switches
    if (!isFirst && currentQIndex >= (currentRound === 'technical' ? 5 : 4)) {
      // Round completed! Lock score and switch round
      showRoundComplete();
      return;
    }

    // Determine target company modifier
    let targetCompanyModifier = '';
    if (custom.companyTrack === 'Google') {
      targetCompanyModifier = 'Add Google-specific criteria: Focus on heavy algorithmic structure, Big O complexity, recursion, and deep data structures.';
    } else if (custom.companyTrack === 'Amazon') {
      targetCompanyModifier = 'Add Amazon-specific criteria: Integrate Amazon Leadership Principles (Customer Obsession, Ownership, Deliver Results) directly into the question scenarios.';
    } else if (custom.companyTrack === 'Microsoft') {
      targetCompanyModifier = 'Add Microsoft-specific criteria: Emphasize operating system concepts, pointers, system architecture, and solid design patterns.';
    } else if (custom.companyTrack === 'TCS' || custom.companyTrack === 'Infosys') {
      targetCompanyModifier = 'Add foundational SDE criteria: Focus on core language syntax, basic database normalization/joins, and Object-Oriented principles.';
    }

    // Determine personality modifier
    let personalityModifier = '';
    if (custom.personality === 'Strict') {
      personalityModifier = 'Roleplay as a Strict, direct, non-conversational FAANG interviewer. Ask follow-up questions challenging edge-cases and pointing out logical gaps.';
    } else if (custom.personality === 'FAANG') {
      personalityModifier = 'Roleplay as a Bar Raiser. The questions must be challenging, requiring high analytical depth and optimization reasoning.';
    } else if (custom.personality === 'Startup') {
      personalityModifier = 'Roleplay as a Startup CTO. Focus on rapid delivery, pragmatic coding choices, framework trade-offs, and speed of execution.';
    } else {
      personalityModifier = 'Roleplay as a Friendly, supportive interviewer. Provide slightly encouraging guidance within the question context.';
    }

    // Set prompt for Groq
    const prompt = `You are a professional SDE interviewer. Generate exactly ONE interview question for a ${role.title} candidate.
Current Round: ${currentRound}
Target Difficulty Level: ${activeDifficulty}
Primary Language: ${custom.language} (Output question in this language!)

Context modifiers:
- ${targetCompanyModifier}
- ${personalityModifier}

Candidate detected skills: ${(App.state.parsedData?.skills || []).slice(0, 8).join(', ')}

Rules:
- If current round is technical, you can generate either a theoretical question or a coding/implementation puzzle.
- Return ONLY a valid JSON object matching the format below. No explanation, no markdown fences.
{"id":"adaptive-${currentRound}-${currentQIndex}","text":"The actual question text here","type":"${currentRound === 'technical' ? 'Technical' : 'Behavioral'}","hint":"A short hint for this question","difficulty":"${activeDifficulty}"}`;

    let question = null;

    if (GroqConfig.isConfigured && !App.state.apiFallbackActive) {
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
            max_tokens: 500
          })
        });
        if (res.ok) {
          const data = await res.json();
          const raw = data?.choices?.[0]?.message?.content || '';
          const cleaned = raw.replace(/```json|```/g, '').trim();
          question = JSON.parse(cleaned);
        }
      } catch (e) {
        DB.addLog('Failed to generate adaptive question from Groq. Executing local failover.');
      }
    }

    // Fallback: If Groq failed, grab question from question bank (merges custom + system questions)
    if (!question) {
      question = getFallbackQuestion(role.id, currentRound, activeDifficulty);
    }

    // Cache question
    if (!allQuestions[currentRound]) allQuestions[currentRound] = [];
    allQuestions[currentRound][currentQIndex] = question;

    // Load question UI
    renderQuestionUI(question);
  }

  function getFallbackQuestion(roleId, roundKey, difficulty) {
    const list = getCombinedQuestions().filter(q => q.roleId === roleId && q.roundKey === roundKey);
    // Find closest match or return default
    const match = list.find(q => q.difficulty === difficulty) || list[0] || {
      id: `fallback-${roundKey}-${Date.now()}`,
      text: `Describe a core design challenge in ${roleId} and how you would solve it.`,
      type: 'Technical',
      hint: 'Think about trade-offs and complexity.'
    };
    return {
      id: match.id,
      text: match.text,
      type: match.type || 'Technical',
      hint: match.hint || 'No hint available'
    };
  }

  function getCombinedQuestions() {
    const customs = DB.getCustomQuestions();
    const systemList = [];
    
    Object.keys(Data.roles).forEach(roleId => {
      const role = Data.roles[roleId];
      Object.keys(role.rounds).forEach(roundKey => {
        const round = role.rounds[roundKey];
        round.questions.forEach((q, idx) => {
          systemList.push({
            id: q.id,
            text: q.text,
            type: q.type,
            hint: q.hint || '',
            roleId: roleId,
            roundKey: roundKey,
            difficulty: idx % 2 === 0 ? 'Easy' : 'Medium'
          });
        });
      });
    });
    return [...customs, ...systemList];
  }

  function renderQuestionUI(q) {
    // Restore original panel layout if needed
    const panel = document.getElementById('question-panel');
    if (!panel) return;

    panel.innerHTML = `
      <div class="question-header">
        <div>
          <span class="question-counter" id="q-counter">Question 1 of 5</span>
          <div class="progress-bar mt-8" style="width:200px">
            <div class="progress-fill" id="q-progress-fill" style="width:0%"></div>
          </div>
        </div>
        <div class="question-timer" id="question-timer">⏱ 02:00</div>
      </div>

      <div class="question-card">
        <div style="display:flex; justify-content:space-between; align-items:center">
          <div class="question-type-tag" id="q-type-tag">Technical</div>
          <span class="badge badge-amber" id="q-difficulty-badge" style="font-size:10px">${activeDifficulty}</span>
        </div>
        <div class="question-text" id="q-text">Loading question...</div>
      </div>

      <!-- Speech Panel -->
      <div class="speech-panel" id="speech-panel-workspace">
        <div class="speech-controls">
          <button class="mic-btn" id="mic-btn" onclick="InterviewPage.toggleRecording()" title="Click to record">
            🎤
          </button>
          <div>
            <div id="mic-status" class="text-sm text-secondary mb-8">🎤 Click mic to answer verbally</div>
            <div class="mic-waves" id="mic-waves">
              <div class="mic-wave"></div><div class="mic-wave"></div>
              <div class="mic-wave"></div><div class="mic-wave"></div>
              <div class="mic-wave"></div>
            </div>
          </div>
        </div>
        <div class="transcript-area" id="transcript-display" data-final="">
          Your spoken answer will appear here...
        </div>
      </div>

      <!-- Standard Text Answer -->
      <textarea class="answer-textarea" id="answer-textarea" placeholder="Type your answer here, or use the microphone above..."></textarea>

      <!-- Monaco Coding Workspace (Toggled for coding questions) -->
      <div id="monaco-workspace" class="hidden mb-16">
        <div class="editor-layout">
          <div style="display:flex; flex-direction:column;">
            <div style="display:flex; justify-content:space-between; align-items:center; background:#141528; padding:8px 12px; border-radius:var(--radius-sm) var(--radius-sm) 0 0; font-size:12px; font-weight:600; border:1px solid var(--border)">
              <div style="display:flex; align-items:center; gap:8px">
                <span>💻 Language:</span>
                <select id="monaco-lang-select" onchange="InterviewPage.changePlaygroundLanguage()" style="background:#1e1e2f; color:white; border:1px solid var(--border); padding:2px 6px; border-radius:3px; font-size:11px; cursor:pointer">
                  <option value="javascript">JavaScript</option>
                  <option value="cpp">C++</option>
                  <option value="c">C</option>
                  <option value="java">Java</option>
                  <option value="python">Python</option>
                  <option value="sql">SQL</option>
                </select>
              </div>
              <button class="btn btn-success btn-sm" id="btn-run-code" style="padding:2px 8px; font-size:11px" onclick="InterviewPage.runLocalCode()">▶ Run Code</button>
            </div>
            <div id="monaco-editor-container" class="editor-container-box"></div>
          </div>
          
          <div style="display:flex; flex-direction:column; justify-content: space-between;">
            <div class="console-title">🖥️ Console Output</div>
            <div id="monaco-console" class="console-box">Terminal output will appear here...</div>
          </div>
        </div>
      </div>

      <!-- Hint -->
      <div class="hint-panel hidden" id="hint-panel">
        <span>💡</span>
        <span id="hint-text"></span>
      </div>

      <div class="question-actions">
        <button class="btn btn-ghost btn-sm" onclick="InterviewPage.showHint()">💡 Hint</button>
        <button class="btn btn-ghost btn-sm" style="margin-left: 8px; color: var(--rose)" onclick="InterviewPage.skipQuestion()">⏭️ Skip Question</button>
        <button class="btn btn-ghost btn-sm" style="margin-left: 8px; color: var(--rose)" onclick="InterviewPage.skipRound()">⏭️ Skip Round</button>
        <button class="btn btn-outline" id="btn-submit-answer" onclick="InterviewPage.submitAnswer()">Submit Answer →</button>
      </div>`;

    const role = Data.roles[App.state.selectedRole];
    renderSidebar(role);

    const total = currentRound === 'technical' ? 5 : 4;
    document.getElementById('q-counter').textContent = `Question ${currentQIndex + 1} of ${total}`;
    document.getElementById('q-type-tag').textContent = q.type || 'Technical';
    document.getElementById('q-text').textContent = q.text;

    // Progress bar
    const pct = ((currentQIndex) / total) * 100;
    document.getElementById('q-progress-fill').style.width = pct + '%';
    document.getElementById('hint-text').textContent = q.hint || 'No hints available.';

    // Toggle Monaco Editor if the question is a coding question
    const isCodingQ = (q.type && q.type.toLowerCase().includes('coding')) || 
                      q.text.toLowerCase().includes('function') || 
                      q.text.toLowerCase().includes('write a program') ||
                      q.text.toLowerCase().includes('implement') ||
                      q.text.toLowerCase().includes('sql') ||
                      q.text.toLowerCase().includes('query') ||
                      q.text.toLowerCase().includes('select');

    const monacoWorkspace = document.getElementById('monaco-workspace');
    const answerTextarea = document.getElementById('answer-textarea');
    const speechWorkspace = document.getElementById('speech-panel-workspace');

    if (isCodingQ) {
      monacoWorkspace.classList.remove('hidden');
      answerTextarea.classList.add('hidden');
      speechWorkspace.classList.add('hidden'); // Code questions don't use speech recorder normally
      initMonacoEditor(q);
    } else {
      monacoWorkspace.classList.add('hidden');
      answerTextarea.classList.remove('hidden');
      speechWorkspace.classList.remove('hidden');
    }

    resetTimer();

    // Synthesis voice intro
    let textToSpeak = q.text;
    if (!hasIntroduced) {
      const candidateName = App.state.user.name ? App.state.user.name.split(' ')[0] : 'there';
      let greeting = `Hello ${candidateName}, I am your ${App.state.customization.personality} interviewer today. Let's begin. `;
      textToSpeak = greeting + q.text;
      hasIntroduced = true;
    }

    populateVoices();
    aiAnnounceQuestion(textToSpeak);
  }

  function initMonacoEditor(q) {
    if (typeof require === 'undefined') {
      document.getElementById('monaco-editor-container').innerHTML = `<p style="padding:20px; color:var(--text-secondary)">Error: Monaco AMD loader not found.</p>`;
      return;
    }

    const isSQL = q.text.toLowerCase().includes('sql') || q.text.toLowerCase().includes('query') || q.text.toLowerCase().includes('database') || q.text.toLowerCase().includes('select');
    const lang = isSQL ? 'sql' : 'javascript';
    const defaultValue = isSQL
      ? `-- SQL Target: ${q.text.substring(0, 60)}...\n-- Tables available:\n-- employees (id, name, role, department, salary, join_date)\n-- sales (sale_id, employee_id, amount, sale_date)\n\nSELECT * FROM employees;`
      : `// Javascript Playground\nfunction solution() {\n  // Write your code here\n  \n  return;\n}`;

    // Update select dropdown value in UI
    const select = document.getElementById('monaco-lang-select');
    if (select) {
      select.value = lang;
    }

    // Configure Monaco Loader
    require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.39.0/min/vs' } });
    require(['vs/editor/editor.main'], function () {
      if (monacoEditor) {
        try {
          monacoEditor.dispose();
        } catch (e) {}
        monacoEditor = null;
      }
      
      const container = document.getElementById('monaco-editor-container');
      if (!container) return;
      container.innerHTML = '';
      
      const theme = document.body.classList.contains('light-theme') ? 'vs' : 'vs-dark';
      monacoEditor = monaco.editor.create(container, {
        value: defaultValue,
        language: lang,
        theme: theme,
        automaticLayout: true
      });
    });
  }

  function changePlaygroundLanguage() {
    if (!monacoEditor) return;
    const select = document.getElementById('monaco-lang-select');
    if (!select) return;
    const lang = select.value;
    
    // Set matching model language in Monaco
    monaco.editor.setModelLanguage(monacoEditor.getModel(), lang === 'cpp' ? 'cpp' : lang === 'c' ? 'c' : lang);

    const q = allQuestions[currentRound]?.[currentQIndex] || { text: '' };
    
    // Set appropriate boilerplate templates
    let val = '';
    if (lang === 'javascript') {
      val = `// Javascript Playground\nfunction solution() {\n  // Write your code here\n  \n  return;\n}`;
    } else if (lang === 'cpp') {
      val = `// C++ Playground\n#include <iostream>\nusing namespace std;\n\nint main() {\n  // Write your code here\n  cout << "Hello from C++!" << endl;\n  return 0;\n}`;
    } else if (lang === 'c') {
      val = `// C Playground\n#include <stdio.h>\n\nint main() {\n  // Write your code here\n  printf("Hello from C!\\n");\n  return 0;\n}`;
    } else if (lang === 'java') {
      val = `// Java Playground\npublic class Main {\n  public static void main(String[] args) {\n    // Write your code here\n    System.out.println("Hello from Java!");\n  }\n}`;
    } else if (lang === 'python') {
      val = `# Python Playground\ndef solution():\n  # Write your code here\n  print("Hello from Python!")\n  return 0\n\nsolution()`;
    } else if (lang === 'sql') {
      val = `-- SQL Target: ${q.text.substring(0, 60)}...\n-- Tables available:\n-- employees (id, name, role, department, salary, join_date)\n-- sales (sale_id, employee_id, amount, sale_date)\n\nSELECT * FROM employees;`;
    }
    
    monacoEditor.setValue(val);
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

  function runLocalCode() {
    if (!monacoEditor) return;
    const code = monacoEditor.getValue();
    const consoleBox = document.getElementById('monaco-console');
    consoleBox.textContent = '';
    const lang = document.getElementById('monaco-lang-select')?.value || 'javascript';

    codeRunsCount++;

    if (lang === 'sql') {
      try {
        const result = runMockSQL(code);
        codeSuccessCount++;
        if (result.rows.length === 0) {
          consoleBox.innerHTML = `<span style="color:var(--amber)">[Empty Dataset returned]</span>`;
          return;
        }
        let html = `
          <span style="color:var(--emerald)">[SQL Query Successful]</span><br>
          <div style="overflow-x:auto; margin-top:8px">
            <table class="mock-db-table" style="width:100%; border-collapse:collapse; font-size:11px; text-align:left; border:1px solid var(--border)">
              <thead>
                <tr style="border-bottom:1px solid var(--border); background:rgba(255,255,255,0.05);">
                  ${result.columns.map(col => `<th style="padding:6px; font-weight:600; text-transform:uppercase; border:1px solid var(--border)">${col}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${result.rows.map(row => `
                  <tr style="border-bottom:1px solid rgba(255,255,255,0.03);">
                    ${result.columns.map(col => `<td style="padding:6px; border:1px solid var(--border)">${row[col] !== undefined ? row[col] : 'NULL'}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
        consoleBox.innerHTML = html;
        DB.addLog(`Executed local mock SQL query in playground.`);
      } catch (err) {
        consoleBox.innerHTML = `<span style="color:var(--rose)">[SQL Syntax Error]</span><br>${err.message}`;
      }
      return;
    }

    if (lang === 'javascript') {
      // Capture console logs
      const logs = [];
      const originalLog = console.log;
      console.log = function(...args) {
        logs.push(args.map(arg => typeof arg === 'object' ? JSON.stringify(arg) : arg).join(' '));
      };

      try {
        // Execute in sandboxed Function scope
        const userFunc = new Function(code + '\nreturn solution();');
        const start = performance.now();
        const result = userFunc();
        const end = performance.now();

        codeSuccessCount++;
        console.log = originalLog; // Restore console

        let logsText = logs.length > 0 ? logs.join('\n') + '\n' : '';
        consoleBox.innerHTML = `
          <span style="color:var(--emerald)">[Execution Successful]</span><br>
          <pre style="margin:8px 0; font-family:monospace; color:var(--text-primary); background:rgba(0,0,0,0.2); padding:8px; border-radius:3px">${escapeHtml(logsText)}<strong>Returned Value:</strong> ${JSON.stringify(result)}</pre>
          <strong>Latency:</strong> ${(end - start).toFixed(2)}ms`;
        
        DB.addLog(`Executed local JavaScript solution in playground.`);
      } catch (err) {
        console.log = originalLog;
        consoleBox.innerHTML = `<span style="color:var(--rose)">[Runtime Error]</span><br>${err.message}`;
      }
      return;
    }

    // Simulated compilation and execution for C, C++, Java, Python
    consoleBox.innerHTML = `<span style="color:var(--indigo-light)">[Compiling/Parsing code...]</span><br>`;
    
    setTimeout(() => {
      let output = '';
      if (lang === 'python') {
        const matches = code.match(/print\s*\(\s*["']([\s\S]*?)["']\s*\)/g);
        if (matches) {
          output = matches.map(m => m.match(/["']([\s\S]*?)["']/)[1]).join('\n');
        } else {
          output = "Hello from Python!\n(Execution simulated successfully)";
        }
      } else if (lang === 'cpp') {
        const matches = code.match(/cout\s*<<\s*["']([\s\S]*?)["']/g);
        if (matches) {
          output = matches.map(m => m.match(/["']([\s\S]*?)["']/)[1]).join('\n');
        } else {
          output = "Hello from C++!\n(Execution simulated successfully)";
        }
      } else if (lang === 'c') {
        const matches = code.match(/printf\s*\(\s*["']([\s\S]*?)["']/g);
        if (matches) {
          output = matches.map(m => m.match(/["']([\s\S]*?)["']/)[1]).join('\n');
        } else {
          output = "Hello from C!\n(Execution simulated successfully)";
        }
      } else if (lang === 'java') {
        const matches = code.match(/System\.out\.println\s*\(\s*["']([\s\S]*?)["']/g);
        if (matches) {
          output = matches.map(m => m.match(/["']([\s\S]*?)["']/)[1]).join('\n');
        } else {
          output = "Hello from Java!\n(Execution simulated successfully)";
        }
      }
      
      codeSuccessCount++;
      consoleBox.innerHTML = `
        <span style="color:var(--emerald)">[Execution Successful]</span><br>
        <pre style="margin: 8px 0; font-family:monospace; color:var(--text-primary); background:rgba(0,0,0,0.2); padding:8px; border-radius:3px">${escapeHtml(output)}</pre>
        <strong>Simulated Latency:</strong> ${App.randomBetween(40, 150)}ms`;
        
      DB.addLog(`Simulated execution of ${lang} code in playground.`);
    }, 400);
  }

  // ── Speech Synthesis & Waveform ─────────────────────────────
  async function aiAnnounceQuestion(text) {
    if (App.state.customization.voiceMode === false) return;

    const aiEl = document.getElementById('ai-avatar-ring');
    const aiStatusEl = document.getElementById('ai-status-text');
    aiSpeaking = true;
    if (aiEl) aiEl.classList.add('speaking');
    if (aiStatusEl) aiStatusEl.textContent = 'Speaking...';

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      
      const selectedVoiceName = document.getElementById('tts-voice-select')?.value;
      const rateVal = parseFloat(document.getElementById('tts-rate-slider')?.value || '1.0');
      const volVal = parseFloat(document.getElementById('tts-volume-slider')?.value || '1.0');

      if (selectedVoiceName) {
        const voices = window.speechSynthesis.getVoices();
        const selectedVoice = voices.find(v => v.name === selectedVoiceName);
        if (selectedVoice) utter.voice = selectedVoice;
        utter.rate = rateVal;
        utter.volume = volVal;
      } else {
        // Personality synthesized overrides (fallback if no select chosen)
        if (App.state.customization.personality === 'Strict') {
          utter.rate = 0.85; utter.pitch = 0.8; utter.volume = 0.9;
        } else if (App.state.customization.personality === 'Startup') {
          utter.rate = 1.05; utter.pitch = 1.05; utter.volume = 0.8;
        } else {
          utter.rate = 0.95; utter.pitch = 1.1; utter.volume = 0.85;
        }

        // Language synthesis target
        if (App.state.customization.language === 'Hindi') {
          utter.lang = 'hi-IN';
        } else if (App.state.customization.language === 'Hinglish') {
          utter.lang = 'hi-IN';
        } else {
          utter.lang = 'en-US';
        }

        const voices = window.speechSynthesis.getVoices();
        const pref = voices.find(v => v.lang.startsWith(utter.lang));
        if (pref) utter.voice = pref;
      }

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

  // ── Audio Clip Recorder & Playback ──────────────────────────
  function setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      const micBtn = document.getElementById('mic-btn');
      if (micBtn) micBtn.title = 'Speech recognition not supported in this browser';
      return;
    }
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = App.state.customization.language === 'Hindi' ? 'hi-IN' : 'en-US';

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
      const textInput = document.getElementById('answer-textarea');
      if (textInput) textInput.value = display + interim;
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
    if (btn) btn.classList.add('recording');
    document.getElementById('mic-status').textContent = '🔴 Recording spoken answer...';
    document.getElementById('mic-waves').classList.add('active');
    
    const transcriptEl = document.getElementById('transcript-display');
    const inputVal = document.getElementById('answer-textarea').value;
    transcriptEl.dataset.final = inputVal;
    
    recognition.start();

    // MediaRecorder audio clip capturing
    audioChunks = [];
    navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      .then(micStream => {
        mediaRecorder = new MediaRecorder(micStream);
        mediaRecorder.ondataavailable = e => {
          if (e.data.size > 0) audioChunks.push(e.data);
        };
        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
          const q = allQuestions[currentRound][currentQIndex];
          if (q) {
            recordedClips[q.id] = URL.createObjectURL(audioBlob);
          }
        };
        mediaRecorder.start();

        // Initialize AudioContext Ambient Noise Analyzer
        try {
          const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const source = audioCtx.createMediaStreamSource(micStream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);

          const checkVolume = () => {
            if (!isRecording) {
              audioCtx.close();
              return;
            }
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
              sum += dataArray[i];
            }
            const avg = sum / bufferLength; // 0 to 255
            const normVolume = avg / 255;
            if (normVolume > 0.25) {
              registerViolation(`High ambient volume detected (${Math.round(normVolume * 100)}%) - possible external assistance speech`);
            }
            setTimeout(checkVolume, 1000);
          };
          checkVolume();
        } catch (err) {
          console.warn('AudioContext volume analyzer failed to initiate:', err);
        }
      }).catch(err => console.warn('Could not record audio clips:', err.message));
  }

  function stopRecording() {
    isRecording = false;
    const btn = document.getElementById('mic-btn');
    if (btn) btn.classList.remove('recording');
    const status = document.getElementById('mic-status');
    if (status) status.textContent = '🎤 Click mic to answer verbally';
    const waves = document.getElementById('mic-waves');
    if (waves) waves.classList.remove('active');
    
    if (recognition) { try { recognition.stop(); } catch (e) {} }
    if (mediaRecorder) { try { mediaRecorder.stop(); } catch (e) {} }
  }

  // ── Camera & Attention / Posture Telemetry simulation ─────────
  async function startWebcam() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      const videoEl = document.getElementById('user-video');
      if (videoEl) { 
        videoEl.srcObject = stream; 
        videoEl.play(); 
      }
      document.getElementById('video-placeholder').classList.add('hidden');
      document.getElementById('user-video').classList.remove('hidden');
      
      // Inject Telemetry Canvas Overlay
      setupTelemetryCanvas();
    } catch (e) {
      console.log('Webcam not available in test:', e.message);
    }
  }

  function setupTelemetryCanvas() {
    const feed = document.querySelector('.video-panel .video-feed');
    if (!feed) return;

    // Create canvas dynamically
    let canvas = document.getElementById('telemetry-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'telemetry-canvas';
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.pointerEvents = 'none';
      canvas.style.zIndex = '5';
      feed.appendChild(canvas);
    }

    const ctx = canvas.getContext('2d');
    canvas.width = feed.clientWidth;
    canvas.height = feed.clientHeight;

    clearInterval(telemetryInterval);
    let scanLineY = 0;
    
    telemetryInterval = setInterval(() => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (App.state.currentPage !== 'interview') {
        clearInterval(telemetryInterval);
        return;
      }

      // Draw bounding box (simulated face mesh box)
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(canvas.width * 0.3, canvas.height * 0.25, canvas.width * 0.4, canvas.height * 0.5);

      // Draw corner lines
      ctx.strokeStyle = 'var(--indigo)';
      ctx.lineWidth = 3;
      
      // Top Left Corner
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.3, canvas.height * 0.3);
      ctx.lineTo(canvas.width * 0.3, canvas.height * 0.25);
      ctx.lineTo(canvas.width * 0.35, canvas.height * 0.25);
      ctx.stroke();

      // Top Right Corner
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.7, canvas.height * 0.3);
      ctx.lineTo(canvas.width * 0.7, canvas.height * 0.25);
      ctx.lineTo(canvas.width * 0.65, canvas.height * 0.25);
      ctx.stroke();

      // Bottom Left Corner
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.3, canvas.height * 0.7);
      ctx.lineTo(canvas.width * 0.3, canvas.height * 0.75);
      ctx.lineTo(canvas.width * 0.35, canvas.height * 0.75);
      ctx.stroke();

      // Bottom Right Corner
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.7, canvas.height * 0.7);
      ctx.lineTo(canvas.width * 0.7, canvas.height * 0.75);
      ctx.lineTo(canvas.width * 0.65, canvas.height * 0.75);
      ctx.stroke();

      // Draw scanning laser line
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.3)';
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.3, scanLineY);
      ctx.lineTo(canvas.width * 0.7, scanLineY);
      ctx.stroke();

      scanLineY += 2;
      if (scanLineY > canvas.height * 0.75) {
        scanLineY = canvas.height * 0.25;
      }

      // Periodically update indicators
      const emotionEl = document.getElementById('emotion-display');
      const eyeEl = document.getElementById('eye-display');
      const confEl = document.getElementById('confidence-display');
      if (emotionEl && App.randomBetween(1, 100) < 5) {
        emotionEl.textContent = emotions[App.randomBetween(0, emotions.length - 1)];
      }
      if (eyeEl && App.randomBetween(1, 100) < 5) {
        eyeEl.textContent = eyeStates[App.randomBetween(0, eyeStates.length - 1)];
      }
      if (confEl && App.randomBetween(1, 100) < 10) {
        const val = App.randomBetween(70, 96);
        confEl.textContent = `💪 ${val}% Confident`;
        confidenceSamples.push(val);
      }
    }, 45);
  }

  // ── Anti-Cheating & Integrity Logs ─────────────────────────
  function setupAntiCheating() {
    cheatLogs = [];
    warningCount = 0;

    // Detect Tab switching
    document.addEventListener('visibilitychange', handleTabSwitch);
    window.addEventListener('blur', handleWindowBlur);

    // Detect copy-pasting
    const panel = document.getElementById('question-panel');
    if (panel) {
      panel.addEventListener('copy', handleCopyPasteBlock);
      panel.addEventListener('paste', handleCopyPasteBlock);
    }
  }

  function handleTabSwitch() {
    if (document.hidden && App.state.currentPage === 'interview') {
      registerViolation('Tab Switch Violation (Tab minimized or swapped)');
    }
  }

  function handleWindowBlur() {
    if (App.state.currentPage === 'interview') {
      registerViolation('Focus Violation (Focused out of test window)');
    }
  }

  function handleCopyPasteBlock(e) {
    if (App.state.currentPage === 'interview') {
      e.preventDefault();
      registerViolation(`Input Clipboard Violation (${e.type.toUpperCase()} command blocked)`);
      App.toast(`⚠️ Copy/Paste is disabled during interview.`, 'error');
    }
  }

  function registerViolation(violationType) {
    warningCount++;
    integrityScore = Math.max(0, integrityScore - 12); // Deduct 12% per warning
    cheatLogs.push(`[Warn #${warningCount}] ${violationType}`);
    DB.addLog(`[SECURITY] Integrity Warning: ${violationType}`);

    if (warningCount >= 3) {
      App.toast(`🚨 Integrity Flagged: Multiple security violations detected.`, 'error');
    } else {
      App.toast(`⚠️ WARNING #${warningCount}: Maintain focus. Integrity Score: ${integrityScore}%`, 'error');
    }
  }

  function removeAntiCheating() {
    document.removeEventListener('visibilitychange', handleTabSwitch);
    window.removeEventListener('blur', handleWindowBlur);
    const panel = document.getElementById('question-panel');
    if (panel) {
      panel.removeEventListener('copy', handleCopyPasteBlock);
      panel.removeEventListener('paste', handleCopyPasteBlock);
    }
  }

  // ── Submissions & Scoring ─────────────────────────────────
  function renderSidebar(role) {
    document.getElementById('iv-role-icon').textContent = role.icon;
    document.getElementById('iv-role-name').textContent = role.title;
    
    // Customize label with company details
    const custom = App.state.customization;
    document.getElementById('iv-role-sub').textContent = `${custom.companyTrack} Track · ${custom.personality} AI`;

    const tabsContainer = document.getElementById('round-tabs');
    
    // Define active rounds based on track choice
    const roundConfig = custom.roundType;
    let roundKeys = ['technical', 'hr', 'aptitude'];
    if (roundConfig === 'technical') roundKeys = ['technical'];
    else if (roundConfig === 'hr') roundKeys = ['hr'];
    else if (roundConfig === 'system_design') roundKeys = ['technical']; // system design overlaps technical view
    else if (roundConfig === 'aptitude') roundKeys = ['aptitude'];
    else if (roundConfig === 'rapid_fire') roundKeys = ['technical'];

    tabsContainer.innerHTML = roundKeys.map(key => {
      const nameLabel = key === 'technical' && roundConfig === 'system_design' ? 'System Design' : key === 'technical' && roundConfig === 'rapid_fire' ? 'Rapid Fire' : role.rounds[key]?.name || key;
      const roundIcon = key === 'technical' && roundConfig === 'system_design' ? '🏗️' : key === 'technical' && roundConfig === 'rapid_fire' ? '⚡' : role.rounds[key]?.icon || '📋';
      const qCount = key === 'technical' ? 5 : 4;

      return `
      <button class="round-tab ${key === currentRound ? 'active' : ''}" 
              id="tab-${key}" onclick="InterviewPage.switchRound('${key}')">
        <span class="round-tab-icon">${roundIcon}</span>
        <div class="round-tab-info">
          <div class="round-tab-name">${nameLabel}</div>
          <div class="round-tab-count">${qCount} Questions</div>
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

    loadNextAdaptiveQuestion(true);
    updateOverallProgress();
  }

  function showHint() {
    const hint = document.getElementById('hint-panel');
    if (hint) hint.classList.remove('hidden');
    hintsUsedCount++;
  }

  async function submitAnswer() {
    clearInterval(timerInterval);
    stopRecording();

    const textVal = document.getElementById('answer-textarea')?.value.trim() || '';
    const codeVal = monacoEditor ? monacoEditor.getValue().trim() : '';
    const isMonacoActive = !document.getElementById('monaco-workspace').classList.contains('hidden');
    
    const answer = isMonacoActive ? codeVal : textVal;
    if (!answer || answer.startsWith('// Target:')) {
      App.toast('Please provide a valid solution before submitting.', 'error');
      resetTimer();
      return;
    }

    const currentQ = allQuestions[currentRound][currentQIndex];
    if (!answers[currentRound]) answers[currentRound] = {};
    answers[currentRound][currentQ.id] = answer;

    // Show loading submit state
    const submitBtn = document.getElementById('btn-submit-answer');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Grading...';
    }
    App.toast('AI is evaluating your response quality...', 'info');

    // Grade answer
    let score = null;
    if (GroqConfig.isConfigured && !App.state.apiFallbackActive) {
      score = await gradeAnswerWithGroq(currentQ.text, answer);
    }
    if (score === null) {
      // Offline fallback grade calculation
      const wordCount = answer.split(/\s+/).filter(Boolean).length;
      score = Math.min(100, 45 + wordCount * 1.5 + App.randomBetween(0, 15));
      score = Math.round(score);
    }

    if (!scores[currentRound]) scores[currentRound] = [];
    scores[currentRound].push(score);

    // Save clip URL if available
    const clipUrl = recordedClips[currentQ.id] || null;

    App.state.interviewData.answers[currentQ.id] = { 
      questionText: currentQ.text,
      answer, 
      score, 
      questionId: currentQ.id,
      clipUrl 
    };

    App.toast(`Grading complete: Score ${score}/100`, score >= 70 ? 'success' : 'info');

    // Dynamic Difficulty Scaling logic
    if (score >= 70) {
      if (activeDifficulty === 'Easy') activeDifficulty = 'Medium';
      else if (activeDifficulty === 'Medium') activeDifficulty = 'Hard';
    } else if (score < 50) {
      if (activeDifficulty === 'Hard') activeDifficulty = 'Medium';
      else if (activeDifficulty === 'Medium') activeDifficulty = 'Easy';
    }

    currentQIndex++;

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Answer →';
    }

    loadNextAdaptiveQuestion();
    updateOverallProgress();
  }

  async function gradeAnswerWithGroq(questionText, answerText) {
    const prompt = `You are an expert technical interviewer grading an answer.
Question asked: "${questionText}"
Candidate Answer: "${answerText}"

Provide a numeric score (integer between 0 and 100) reflecting technical accuracy, depth, and clarity.
Return ONLY valid JSON format:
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
          max_tokens: 120
        })
      });
      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content || '';
      const cleaned = raw.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      return typeof parsed.score === 'number' ? parsed.score : null;
    } catch (e) {
      return null;
    }
  }

  function autoSubmitAnswer() {
    const isMonaco = !document.getElementById('monaco-workspace').classList.contains('hidden');
    const ans = isMonaco ? (monacoEditor ? monacoEditor.getValue() : '') : document.getElementById('answer-textarea').value.trim();
    if (ans) submitAnswer();
    else {
      App.toast('Time expired! Moving to the next question.', 'info');
      currentQIndex++;
      loadNextAdaptiveQuestion();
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

    // Toggle round tabs styling
    const tab = document.getElementById(`tab-${currentRound}`);
    if (tab) tab.classList.add('completed');

    const nextBtn = getNextRoundButton();

    document.getElementById('question-panel').innerHTML = `
      <div style="text-align:center;padding:60px 20px;animation:fadeIn 0.5s ease">
        <div style="font-size:64px;margin-bottom:20px">🎉</div>
        <h2 class="heading-md" style="margin-bottom:12px">${currentRound.toUpperCase()} Round Complete!</h2>
        <p style="color:var(--text-secondary);margin-bottom:8px">Your Score</p>
        <div style="font-size:56px;font-weight:900;font-family:'Space Grotesk',sans-serif;background:var(--grad-primary);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${roundScore}%</div>
        <p style="color:var(--text-secondary);margin-top:16px;margin-bottom:32px">
          ${roundScore >= 80 ? '🌟 Excellent performance! Moving standard up.' : roundScore >= 60 ? '👍 Good work! Room to optimize.' : '📚 Practice makes perfect!'}
        </p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          ${nextBtn}
          <button class="btn btn-primary btn-lg" onclick="InterviewPage.finishInterview()">
            📊 View Full Performance Report
          </button>
        </div>
      </div>`;
    
    updateOverallProgress();
  }

  function getNextRoundButton() {
    const role = Data.roles[App.state.selectedRole];
    const custom = App.state.customization;
    
    // Switch rounds according to customize settings
    let roundKeys = ['technical', 'hr', 'aptitude'];
    if (custom.roundType === 'technical') roundKeys = ['technical'];
    else if (custom.roundType === 'hr') roundKeys = ['hr'];
    else if (custom.roundType === 'aptitude') roundKeys = ['aptitude'];
    else if (custom.roundType === 'system_design') roundKeys = ['technical'];

    const idx = roundKeys.indexOf(currentRound);
    if (idx !== -1 && idx < roundKeys.length - 1) {
      const next = roundKeys[idx + 1];
      const nextLabel = role.rounds[next]?.name || next;
      return `<button class="btn btn-outline btn-lg" onclick="InterviewPage.switchRound('${next}')">Next Round: ${nextLabel} →</button>`;
    }
    return '';
  }

  function switchRound(key) {
    loadRound(key);
    const panel = document.getElementById('question-panel');
    if (panel) panel.scrollTop = 0;
  }

  function updateOverallProgress() {
    const custom = App.state.customization;
    let roundKeys = ['technical', 'hr', 'aptitude'];
    if (custom.roundType === 'technical') roundKeys = ['technical'];
    else if (custom.roundType === 'hr') roundKeys = ['hr'];
    else if (custom.roundType === 'aptitude') roundKeys = ['aptitude'];
    else if (custom.roundType === 'system_design') roundKeys = ['technical'];

    const totalQ = roundKeys.reduce((s, k) => s + (k === 'technical' ? 5 : 4), 0);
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

  function skipRound() {
    const qCount = currentRound === 'technical' ? 5 : 4;
    currentQIndex = qCount;
    showRoundComplete();
  }

  function skipQuestion() {
    clearInterval(timerInterval);
    stopRecording();

    const currentQ = allQuestions[currentRound][currentQIndex];
    if (!answers[currentRound]) answers[currentRound] = {};
    answers[currentRound][currentQ.id] = "Skipped (No answer provided)";

    if (!scores[currentRound]) scores[currentRound] = [];
    scores[currentRound].push(0); // 0 score for skipped question

    const clipUrl = null;

    App.state.interviewData.answers[currentQ.id] = { 
      questionText: currentQ.text,
      answer: "Skipped (No answer provided)", 
      score: 0, 
      questionId: currentQ.id,
      clipUrl 
    };

    App.toast('Question skipped.', 'info');

    // Scaling difficulty down slightly since they skipped
    if (activeDifficulty === 'Hard') activeDifficulty = 'Medium';
    else if (activeDifficulty === 'Medium') activeDifficulty = 'Easy';

    currentQIndex++;
    loadNextAdaptiveQuestion();
    updateOverallProgress();
  }

  function finishInterview() {
    clearInterval(timerInterval);
    clearInterval(telemetryInterval);
    removeAntiCheating();
    stopRecording();
    
    if (stream) stream.getTracks().forEach(t => t.stop());
    window.speechSynthesis && window.speechSynthesis.cancel();
    
    generateReport();
  }

  function generateReport() {
    const role = Data.roles[App.state.selectedRole];
    const roundScores = App.state.interviewData.roundScores;

    // Detect exactly which rounds are active/selected based on customization
    const custom = App.state.customization;
    let activeRounds = ['technical', 'hr', 'aptitude'];
    if (custom.roundType === 'technical') activeRounds = ['technical'];
    else if (custom.roundType === 'hr') activeRounds = ['hr'];
    else if (custom.roundType === 'aptitude') activeRounds = ['aptitude'];
    else if (custom.roundType === 'system_design') activeRounds = ['technical'];
    else if (custom.roundType === 'rapid_fire') activeRounds = ['technical'];

    // Compute actual scores for all rounds. Unanswered/skipped questions count as 0.
    const allRounds = ['technical', 'hr', 'aptitude'];
    allRounds.forEach(k => {
      if (activeRounds.includes(k)) {
        const qCount = k === 'technical' ? 5 : 4;
        const roundScoresList = scores[k] || [];
        let sum = 0;
        for (let i = 0; i < qCount; i++) {
          sum += (roundScoresList[i] !== undefined) ? roundScoresList[i] : 0;
        }
        roundScores[k] = Math.round(sum / qCount);
      } else {
        roundScores[k] = 0; // Set to 0 if the round was bypassed/not selected
      }
    });

    // Count how many questions were actually answered by candidate (not skipped)
    let answeredCount = 0;
    Object.values(answers).forEach(rnd => {
      Object.values(rnd).forEach(ansVal => {
        if (ansVal && ansVal !== "Skipped (No answer provided)") {
          answeredCount++;
        }
      });
    });

    // 1. Confidence Score
    let confidenceScore = 0;
    if (confidenceSamples.length > 0) {
      confidenceScore = Math.round(confidenceSamples.reduce((a, b) => a + b, 0) / confidenceSamples.length);
      confidenceScore = Math.max(0, confidenceScore - (warningCount * 5));
    } else if (answeredCount > 0) {
      confidenceScore = 75; // Neutral default if webcam is not active but candidate participated
    }

    // 2. Communication Score
    let totalWords = 0;
    let fillerWordsCount = 0;
    const fillerWordsList = ['um', 'uh', 'like', 'basically', 'actually', 'you know', 'so'];
    
    Object.values(answers).forEach(rnd => {
      Object.values(rnd).forEach(ansText => {
        // Skip default skipped placeholder text when analyzing communication
        if (ansText === "Skipped (No answer provided)") return;
        const words = ansText.toLowerCase().split(/\s+/).filter(Boolean);
        totalWords += words.length;
        words.forEach(w => {
          if (fillerWordsList.includes(w)) fillerWordsCount++;
        });
      });
    });

    let communicationScore = 0;
    if (answeredCount > 0 && totalWords > 0) {
      communicationScore = Math.min(95, 60 + Math.round(totalWords / 25));
      const fillerRatio = fillerWordsCount / totalWords;
      if (fillerRatio > 0.05) {
        communicationScore = Math.max(0, communicationScore - Math.round(fillerRatio * 150));
      }
      if (custom.voiceMode && Object.keys(recordedClips).length > 0) {
        communicationScore = Math.min(99, communicationScore + 5);
      }
    }

    // 3. Problem Solving Score
    let techScore = activeRounds.includes('technical') ? (roundScores.technical || 0) : 0;
    let problemSolvingScore = techScore;
    if (activeRounds.includes('technical')) {
      if (codeRunsCount > 0) {
        const successRatio = codeSuccessCount / codeRunsCount;
        problemSolvingScore = Math.min(100, problemSolvingScore + Math.round(successRatio * 8));
      }
      problemSolvingScore = Math.max(0, problemSolvingScore - (hintsUsedCount * 4));
      if (answeredCount === 0) {
        problemSolvingScore = 0;
      }
    } else {
      problemSolvingScore = 0;
    }

    // 4. Aptitude Score
    let aptitudeScore = activeRounds.includes('aptitude') ? (roundScores.aptitude || 0) : 0;
    let hrScore = activeRounds.includes('hr') ? (roundScores.hr || 0) : 0;

    // Dynamic Overall Score based strictly on active rounds, communication, and confidence
    let totalWeight = 0;
    let weightedScoreSum = 0;
    
    if (activeRounds.includes('technical')) {
      totalWeight += 40;
      weightedScoreSum += techScore * 40;
    }
    if (activeRounds.includes('hr')) {
      totalWeight += 20;
      weightedScoreSum += hrScore * 20;
    }
    if (activeRounds.includes('aptitude')) {
      totalWeight += 20;
      weightedScoreSum += aptitudeScore * 20;
    }
    
    // Communication and Confidence are always evaluated
    totalWeight += 20;
    weightedScoreSum += communicationScore * 20;
    
    totalWeight += 20;
    weightedScoreSum += confidenceScore * 20;
    
    let overallScore = totalWeight > 0 ? Math.round(weightedScoreSum / totalWeight) : 0;
    if (answeredCount === 0) {
      overallScore = 0;
      confidenceScore = 0;
      communicationScore = 0;
      problemSolvingScore = 0;
      techScore = 0;
      hrScore = 0;
      aptitudeScore = 0;
      roundScores.technical = 0;
      roundScores.hr = 0;
      roundScores.aptitude = 0;
    }

    const report = {
      role: role.title + ` (${custom.companyTrack} Track)`,
      roleIcon: role.icon,
      roleId: role.id,
      candidateName: App.state.parsedData?.name || App.state.user.name || 'Candidate',
      date: new Date().toISOString(),
      overallScore,
      technicalScore: techScore,
      hrScore: hrScore,
      aptitudeScore: aptitudeScore,
      communicationScore,
      confidenceScore,
      problemSolvingScore,
      integrityScore: integrityScore, // anti cheating audit score
      cheatLogs: [...cheatLogs],
      recordedClips: { ...recordedClips }, // audio clip links
      duration: Math.round((Date.now() - App.state.interviewData.startTime) / 60000) || 3,
      strengths: getStrengths(role, overallScore),
      weaknesses: getWeaknesses(role, overallScore),
      suggestions: getSuggestions(role, overallScore),
      roundScores,
    };

    App.state.reportData = report;

    // Append to local history
    App.state.user.sessions = App.state.user.sessions || [];
    App.state.user.sessions.unshift({ ...report, id: Date.now() });
    App.saveUser();

    // Persist to Atlas
    DB.saveSession({ ...report, id: App.state.user.sessions[0].id })
      .then(res => {
        if (res.success) App.toast('☁️ Session synced to MongoDB Atlas', 'success');
      })
      .catch(() => {});

    App.navigate('report');
  }

  function getStrengths(role, score) {
    const pool = {
      'data-analyst': ['Solid SQL join structures conceptualization', 'Great dashboarding metrics choice', 'Good statistics foundations'],
      'web-developer': ['React reconciliation process familiarity', 'Clean component structure styling', 'Pragmatic API pagination layout'],
      'software-engineer': ['Strong algorithmic complexity logic', 'Good design pattern examples', 'Clear system architecture modularity']
    };
    return pool[role.id] || pool['software-engineer'];
  }

  function getWeaknesses(role, score) {
    const pool = {
      'data-analyst': ['Should review ETL pipelines under scaling constraints', 'Hypothesis testing bounds could be deeper'],
      'web-developer': ['TypeScript advanced types knowledge could expand', 'Cypress automated integration test familiarity'],
      'software-engineer': ['Needs microservices Saga consistency analysis', 'Distributed database caching structures details']
    };
    return pool[role.id] || pool['software-engineer'];
  }

  function getSuggestions(role, score) {
    return [
      `Review algorithmic complexity and design patterns in ${role.title} tracks daily.`,
      'Read "Designing Data-Intensive Applications" to solidify database internals knowledge.',
      'Record and replay verbal answers on the report page to optimize your speaking cadence.'
    ];
  }

  function runMockSQL(query) {
    const mockDb = {
      employees: [
        { id: 1, name: 'Amit Kumar', role: 'Software Engineer', department: 'Engineering', salary: 75000, join_date: '2023-01-15' },
        { id: 2, name: 'Priya Sharma', role: 'Data Analyst', department: 'Analytics', salary: 68000, join_date: '2022-06-20' },
        { id: 3, name: 'Rohan Gupta', role: 'Product Manager', department: 'Product', salary: 90000, join_date: '2021-03-10' },
        { id: 4, name: 'Neha Patil', role: 'Web Developer', department: 'Engineering', salary: 72000, join_date: '2023-05-18' },
        { id: 5, name: 'Vikram Singh', role: 'SRE', department: 'Operations', salary: 85000, join_date: '2020-11-01' }
      ],
      sales: [
        { sale_id: 101, employee_id: 2, amount: 1200, sale_date: '2024-05-01' },
        { sale_id: 102, employee_id: 2, amount: 3500, sale_date: '2024-05-03' },
        { sale_id: 103, employee_id: 4, amount: 800, sale_date: '2024-05-04' },
        { sale_id: 104, employee_id: 1, amount: 2200, sale_date: '2024-05-05' },
        { sale_id: 105, employee_id: 2, amount: 1500, sale_date: '2024-05-06' }
      ]
    };

    const q = query.trim().replace(/;$/, '');
    const selectRegex = /^\s*select\s+([\s\S]+?)\s+from\s+(\w+)(?:\s+join\s+(\w+)\s+on\s+([\w.]+)\s*=\s*([\w.]+))?(?:\s+where\s+([\s\S]+?))?(?:\s+group\s+by\s+([\w.]+))?(?:\s+order\s+by\s+([\s\S]+?))?\s*$/i;
    const match = q.match(selectRegex);
    if (!match) {
      throw new Error("Syntax Error: Invalid SELECT statement format. Only basic SELECT, JOIN, WHERE, GROUP BY, aggregates and ORDER BY operations are supported.");
    }

    const columnsStr = match[1].trim();
    const tableName = match[2].trim().toLowerCase();
    const joinTable = match[3] ? match[3].trim().toLowerCase() : null;
    const joinOnLeft = match[4] ? match[4].trim() : null;
    const joinOnRight = match[5] ? match[5].trim() : null;
    const whereClause = match[6] ? match[6].trim() : null;
    const groupBy = match[7] ? match[7].trim() : null;
    const orderBy = match[8] ? match[8].trim() : null;

    if (!mockDb[tableName]) {
      throw new Error(`Table Not Found: '${tableName}'. Choose from 'employees' or 'sales'.`);
    }

    let dataset = JSON.parse(JSON.stringify(mockDb[tableName]));

    // Join
    if (joinTable) {
      if (!mockDb[joinTable]) throw new Error(`Join Table Not Found: '${joinTable}'.`);
      const otherData = mockDb[joinTable];
      const joined = [];
      dataset.forEach(row => {
        otherData.forEach(otherRow => {
          const evaluateField = (expr, r1, r2) => {
            const parts = expr.split('.');
            const field = parts[parts.length - 1];
            if (parts.length > 1 && parts[0].toLowerCase() === joinTable) return r2[field];
            return r1[field];
          };
          const valLeft = evaluateField(joinOnLeft, row, otherRow);
          const valRight = evaluateField(joinOnRight, row, otherRow);
          if (valLeft !== undefined && valRight !== undefined && String(valLeft) === String(valRight)) {
            joined.push({ ...row, ...otherRow });
          }
        });
      });
      dataset = joined;
    }

    // Where
    if (whereClause) {
      const whereMatch = whereClause.match(/([\w.]+)\s*(=|>|<|>=|<=|!=)\s*(['"\w\-]+)/i);
      if (whereMatch) {
        const col = whereMatch[1].split('.').pop();
        const op = whereMatch[2];
        let val = whereMatch[3].replace(/['"]/g, '');
        dataset = dataset.filter(row => {
          let rowVal = row[col];
          if (rowVal === undefined) return false;
          
          let parsedVal = isNaN(rowVal) ? val : Number(val);
          let parsedRowVal = isNaN(rowVal) ? rowVal : Number(rowVal);
          
          if (op === '=') return String(parsedRowVal).toLowerCase() === String(parsedVal).toLowerCase();
          if (op === '>') return parsedRowVal > parsedVal;
          if (op === '<') return parsedRowVal < parsedVal;
          if (op === '>=') return parsedRowVal >= parsedVal;
          if (op === '<=') return parsedRowVal <= parsedVal;
          if (op === '!=') return String(parsedRowVal).toLowerCase() !== String(parsedVal).toLowerCase();
          return false;
        });
      } else {
        throw new Error("Syntax Error: Filter expressions support simple format 'column = value' or 'column > value'.");
      }
    }

    // Group By & Aggregation
    if (groupBy) {
      const groupCol = groupBy.split('.').pop();
      const groups = {};
      dataset.forEach(row => {
        const key = row[groupCol];
        if (!groups[key]) groups[key] = [];
        groups[key].push(row);
      });

      const aggregated = [];
      Object.keys(groups).forEach(key => {
        const rows = groups[key];
        const rep = { ...rows[0] };
        rep['count(*)'] = rows.length;
        if (rows[0].amount !== undefined) {
          rep['sum(amount)'] = rows.reduce((s, r) => s + (r.amount || 0), 0);
          rep['avg(amount)'] = Math.round(rep['sum(amount)'] / rows.length);
        }
        if (rows[0].salary !== undefined) {
          rep['sum(salary)'] = rows.reduce((s, r) => s + (r.salary || 0), 0);
          rep['avg(salary)'] = Math.round(rep['sum(salary)'] / rows.length);
        }
        aggregated.push(rep);
      });
      dataset = aggregated;
    }

    // Columns projection
    let selectedRows = [];
    let columns = [];
    if (columnsStr === '*') {
      if (dataset.length > 0) columns = Object.keys(dataset[0]);
      selectedRows = dataset;
    } else {
      columns = columnsStr.split(',').map(c => c.trim().toLowerCase());
      dataset.forEach(row => {
        const newRow = {};
        columns.forEach(col => {
          const field = col.split('.').pop();
          newRow[col] = row[field] !== undefined ? row[field] : row[col];
        });
        selectedRows.push(newRow);
      });
    }

    // Order By
    if (orderBy) {
      const orderCol = orderBy.split(' ')[0].split('.').pop();
      const desc = orderBy.toLowerCase().includes('desc');
      selectedRows.sort((a, b) => {
        let valA = a[orderCol] !== undefined ? a[orderCol] : a[Object.keys(a)[0]];
        let valB = b[orderCol] !== undefined ? b[orderCol] : b[Object.keys(b)[0]];
        if (typeof valA === 'number' && typeof valB === 'number') {
          return desc ? valB - valA : valA - valB;
        }
        return desc 
          ? String(valB).localeCompare(String(valA))
          : String(valA).localeCompare(String(valB));
      });
    }

    return { columns, rows: selectedRows };
  }

  function populateVoices() {
    const select = document.getElementById('tts-voice-select');
    if (!select) return;
    if (!('speechSynthesis' in window)) {
      select.innerHTML = '<option value="">Not Supported</option>';
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) {
      select.innerHTML = '<option value="">Default System Voice</option>';
    } else {
      select.innerHTML = voices.map(v => 
        `<option value="${v.name}">${v.name} (${v.lang})</option>`
      ).join('');
    }
    
    // Sliders input updates
    const rateSlider = document.getElementById('tts-rate-slider');
    const rateVal = document.getElementById('tts-rate-val');
    if (rateSlider && rateVal) {
      rateSlider.oninput = () => rateVal.textContent = rateSlider.value + 'x';
    }
    const volSlider = document.getElementById('tts-volume-slider');
    const volVal = document.getElementById('tts-volume-val');
    if (volSlider && volVal) {
      volSlider.oninput = () => volVal.textContent = Math.round(volSlider.value * 100) + '%';
    }
  }

  // Bind voices loaded event to reload dropdown
  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }

  return { init, toggleRecording, submitAnswer, showHint, switchRound, finishInterview, loadRound, skipRound, runLocalCode, skipQuestion, changePlaygroundLanguage };
})();
