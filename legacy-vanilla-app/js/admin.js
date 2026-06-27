// ============================================================
// admin.js — Admin Dashboard, CRUD Question Bank, Logs & Health
// ============================================================

const AdminPage = (() => {
  let activeQuestionId = null;

  function render() {
    // Sync fallback checkbox state
    const fbToggle = document.getElementById('admin-fallback-toggle');
    if (fbToggle) {
      fbToggle.checked = !!App.state.apiFallbackActive;
    }

    // Refresh logs terminal
    const logs = DB.getLogs();
    const term = document.getElementById('admin-logs-terminal');
    if (term) {
      term.innerHTML = logs.length > 0 ? logs.join('<br>') : '[08:16:32] System Boot Sequence started...';
      term.scrollTop = term.scrollHeight;
    }

    // Render questions table
    renderQuestions();
    
    // Simulate active latency updates
    simulateApiPing();
  }

  function toggleFallback(checked) {
    App.state.apiFallbackActive = checked;
    const msg = checked 
      ? '⚠️ API Fallback active: Groq API will bypass and use predefined local questions.' 
      : '✅ API Fallback deactivated: Groq API pipeline restored to live execution.';
    DB.addLog(msg);
    App.toast(checked ? 'Fallback Mode Active' : 'Live API Restored', checked ? 'info' : 'success');
  }

  function simulateApiPing() {
    const healthDot = document.getElementById('api-health-dot');
    const healthLbl = document.getElementById('api-health-status');
    const healthLat = document.getElementById('api-health-latency');

    if (App.state.apiFallbackActive) {
      healthDot.style.background = 'var(--rose)';
      healthLbl.textContent = 'BYPASSED';
      healthLbl.style.color = 'var(--rose)';
      healthLat.textContent = 'N/A (Local Mode)';
    } else {
      const isOnline = GroqConfig.isConfigured;
      healthDot.style.background = isOnline ? 'var(--emerald)' : 'var(--amber)';
      healthLbl.textContent = isOnline ? 'HEALTHY' : 'NO API KEY';
      healthLbl.style.color = isOnline ? 'var(--emerald)' : 'var(--amber)';
      healthLat.textContent = isOnline ? `${App.randomBetween(120, 210)}ms` : 'Offline Fallback';
    }
  }

  // ── Question Bank CRUD ─────────────────────────────────────
  function renderQuestions() {
    const list = getCombinedQuestions();
    const roleFilter = document.getElementById('admin-filter-role').value;
    const roundFilter = document.getElementById('admin-filter-round').value;

    const filtered = list.filter(q => {
      const matchRole = roleFilter === 'all' || q.roleId === roleFilter;
      const matchRound = roundFilter === 'all' || q.roundKey === roundFilter;
      return matchRole && matchRound;
    });

    const tbody = document.getElementById('admin-question-rows');
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" class="text-secondary text-center" style="padding:20px">No questions matched filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(q => {
      const qText = q.text.length > 80 ? q.text.substring(0, 80) + '...' : q.text;
      const isCustom = String(q.id).startsWith('custom-');
      const roundLabel = q.roundKey.toUpperCase();
      const customTag = isCustom ? ' <span class="badge badge-cyan" style="font-size:9px; padding:1px 5px">Custom</span>' : '';
      return `
        <tr>
          <td style="padding:10px; font-weight:500;">${qText}${customTag}</td>
          <td style="padding:10px;"><span class="badge badge-indigo" style="font-size:10px">${roundLabel}</span></td>
          <td style="padding:10px; color:var(--text-secondary); font-size:12px">${q.type}</td>
          <td style="padding:10px; text-align:right;">
            ${isCustom 
              ? `<button class="btn btn-ghost btn-sm" onclick="AdminPage.editQuestion('${q.id}')" style="padding:2px 6px; font-size:11px">Edit</button>
                 <button class="btn btn-danger btn-sm" onclick="AdminPage.deleteQuestion('${q.id}')" style="padding:2px 6px; font-size:11px; margin-left:4px">Del</button>`
              : '<span class="text-muted" style="font-size:11px">Locked</span>'
            }
          </td>
        </tr>`;
    }).join('');
  }

  function getCombinedQuestions() {
    const customs = DB.getCustomQuestions();
    const systemList = [];
    
    // Convert Data.roles into a flat list
    Object.keys(Data.roles).forEach(roleId => {
      const role = Data.roles[roleId];
      Object.keys(role.rounds).forEach(roundKey => {
        const round = role.rounds[roundKey];
        round.questions.forEach(q => {
          systemList.push({
            id: q.id,
            text: q.text,
            type: q.type,
            hint: q.hint || '',
            roleId: roleId,
            roundKey: roundKey
          });
        });
      });
    });

    return [...customs, ...systemList];
  }

  function showAddQuestionModal() {
    activeQuestionId = null;
    document.getElementById('q-modal-title').textContent = 'Add New Question';
    document.getElementById('add-question-form').reset();
    document.getElementById('q-modal-id').value = '';
    document.getElementById('add-question-modal').classList.remove('hidden');
  }

  function editQuestion(id) {
    const customs = DB.getCustomQuestions();
    const q = customs.find(item => String(item.id) === String(id));
    if (!q) return;

    activeQuestionId = id;
    document.getElementById('q-modal-title').textContent = 'Edit Custom Question';
    document.getElementById('q-modal-id').value = q.id;
    document.getElementById('q-modal-role').value = q.roleId;
    document.getElementById('q-modal-round').value = q.roundKey;
    document.getElementById('q-modal-type').value = q.type;
    document.getElementById('q-modal-text').value = q.text;
    document.getElementById('q-modal-hint').value = q.hint || '';
    
    document.getElementById('add-question-modal').classList.remove('hidden');
  }

  function closeQuestionModal() {
    document.getElementById('add-question-modal').classList.add('hidden');
  }

  function handleQuestionSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('q-modal-id').value;
    const roleId = document.getElementById('q-modal-role').value;
    const roundKey = document.getElementById('q-modal-round').value;
    const type = document.getElementById('q-modal-type').value.trim();
    const text = document.getElementById('q-modal-text').value.trim();
    const hint = document.getElementById('q-modal-hint').value.trim();

    if (!type || !text) {
      App.toast('Please fill in all required fields.', 'error');
      return;
    }

    const qData = {
      roleId, roundKey, type, text, hint
    };

    if (id) qData.id = id;

    const res = DB.saveCustomQuestion(qData);
    if (res.success) {
      App.toast(id ? 'Question updated!' : 'Question added!', 'success');
      closeQuestionModal();
      renderQuestions();
    } else {
      App.toast('Failed to save question: ' + res.error, 'error');
    }
  }

  function deleteQuestion(id) {
    if (confirm('Are you sure you want to delete this custom question?')) {
      const res = DB.deleteCustomQuestion(id);
      if (res.success) {
        App.toast('Question deleted.', 'success');
        renderQuestions();
      } else {
        App.toast('Delete failed: ' + res.error, 'error');
      }
    }
  }

  return { render, toggleFallback, renderQuestions, showAddQuestionModal, editQuestion, closeQuestionModal, handleQuestionSubmit, deleteQuestion };
})();
