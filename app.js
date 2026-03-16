// app.js — Core CRM application logic

let contacts = [];
let activeContact = null;
let chatHistory = [];
let chatOpen = false;
let revenueChart = null;
let pipelineChart = null;

// ── Init ─────────────────────────────────────────────────────────────────────
async function init() {
  const res = await fetch('data/contacts.json');
  contacts = await res.json();

  updateDate();
  renderKPIs();
  renderDashboard();
  renderOverdue();
  buildKanban();
  updateApiStatus();

  if (!AI.getKey()) {
    setTimeout(() => document.getElementById('api-modal').classList.add('open'), 800);
  } else {
    loadIntel();
  }
}

function updateDate() {
  const el = document.getElementById('topbar-date');
  if (el) el.textContent = new Date().toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

// ── Views ────────────────────────────────────────────────────────────────────
function setView(v) {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.querySelector(`[data-view="${v}"]`)?.classList.add('active');
  document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
  const el = document.getElementById(`view-${v}`);
  if (el) el.classList.add('active');
  document.querySelector('.topbar-breadcrumb .view-name').textContent =
    { dashboard: 'Dashboard', pipeline: 'Pipeline', overdue: 'Follow-ups', settings: 'Settings' }[v] || v;
}

// ── KPIs ─────────────────────────────────────────────────────────────────────
function renderKPIs() {
  const total = contacts.reduce((s,c) => s + c.dealValue, 0);
  const avgH = Math.round(contacts.reduce((s,c) => s + c.healthScore, 0) / contacts.length);
  const overdue = contacts.filter(c => c.lastContact >= 14).length;
  const partners = contacts.filter(c => c.stage === 'Partner').length;
  const active = contacts.filter(c => c.stage === 'Active').length;

  set('kpi-pipeline', '$' + (total/1000).toFixed(0) + 'K');
  set('kpi-health', avgH);
  set('kpi-overdue', overdue);
  set('kpi-partners', partners);
  set('kpi-active', active);
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function renderDashboard() {
  renderRevenueChart();
  renderPipelineChart();
  renderActivityFeed();
  renderFunnel();
}

function renderRevenueChart() {
  const ctx = document.getElementById('revenueChart');
  if (!ctx) return;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const totals = months.map((_,i) => contacts.reduce((s,c) => s + (c.revenue?.[i] || 0), 0));
  const forecast = [...totals.slice(0,10), null, null].map((v,i) => i >= 10 ? totals[9] * (1 + 0.08*(i-9)) : null);

  if (revenueChart) revenueChart.destroy();
  revenueChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Revenue',
          data: totals,
          borderColor: '#4f8ef7',
          backgroundColor: 'rgba(79,142,247,0.08)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointBackgroundColor: '#4f8ef7',
          pointBorderColor: '#141b27',
          pointBorderWidth: 2,
        },
        {
          label: 'Forecast',
          data: [null,null,null,null,null,null,null,null,null, totals[9], totals[9]*1.08, totals[9]*1.16],
          borderColor: 'rgba(108,99,255,0.5)',
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [5,5],
          fill: false,
          tension: 0.4,
          pointRadius: 0,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#8b95a8', font: { family: 'Outfit', size: 11 }, boxWidth: 12, padding: 16 } },
        tooltip: {
          backgroundColor: '#1a2235',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          titleColor: '#e8edf5',
          bodyColor: '#8b95a8',
          padding: 10,
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a6478', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a6478', font: { size: 11 }, callback: v => '$'+v+'K' } }
      }
    }
  });
}

function renderPipelineChart() {
  const ctx = document.getElementById('pipelineChart');
  if (!ctx) return;
  const stages = ['Lead','Qualified','Active','Partner'];
  const vals = stages.map(s => contacts.filter(c => c.stage === s).reduce((sum,c) => sum + c.dealValue, 0) / 1000);
  if (pipelineChart) pipelineChart.destroy();
  pipelineChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: stages,
      datasets: [{
        data: vals,
        backgroundColor: ['rgba(108,99,255,0.7)','rgba(255,170,0,0.7)','rgba(79,142,247,0.7)','rgba(0,212,160,0.7)'],
        borderColor: '#141b27',
        borderWidth: 3,
        hoverOffset: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '72%',
      plugins: {
        legend: { position: 'bottom', labels: { color: '#8b95a8', font: { family: 'Outfit', size: 11 }, padding: 12, boxWidth: 10 } },
        tooltip: {
          backgroundColor: '#1a2235',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          titleColor: '#e8edf5',
          bodyColor: '#8b95a8',
          callbacks: { label: ctx => ` $${ctx.parsed.toFixed(0)}K` }
        }
      }
    }
  });
}

function renderActivityFeed() {
  const el = document.getElementById('activity-feed');
  if (!el) return;
  const all = contacts.flatMap(c =>
    c.activity.map(a => ({ ...a, contactName: c.name, contactAv: c.avatar, contactColor: c.color, contactId: c.id }))
  ).sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 8);

  el.innerHTML = all.map(a => `
    <div class="feed-item" onclick="openContact('${a.contactId}')">
      <div class="feed-av" style="background:${a.contactColor}20;color:${a.contactColor}">${a.contactAv}</div>
      <div class="feed-content">
        <div class="feed-name">${a.contactName} <span style="color:var(--text3);font-weight:400">· ${a.type}</span></div>
        <div class="feed-note">${a.note}</div>
      </div>
      <div class="feed-time">${formatDate(a.date)}</div>
    </div>`).join('');
}

function renderFunnel() {
  const el = document.getElementById('funnel-rows');
  if (!el) return;
  const stages = [
    { name: 'Lead', color: '#6c63ff' },
    { name: 'Qualified', color: '#ffaa00' },
    { name: 'Active', color: '#4f8ef7' },
    { name: 'Partner', color: '#00d4a0' },
  ];
  const maxVal = Math.max(...stages.map(s => contacts.filter(c => c.stage === s.name).reduce((sum,c) => sum + c.dealValue, 0)));

  el.innerHTML = stages.map(s => {
    const stageC = contacts.filter(c => c.stage === s.name);
    const val = stageC.reduce((sum,c) => sum + c.dealValue, 0);
    const pct = Math.round(val / maxVal * 100);
    return `
      <div class="funnel-row" onclick="setView('pipeline')">
        <div class="funnel-label">${s.name}</div>
        <div class="funnel-bar-wrap">
          <div class="funnel-bar" style="width:${pct}%;background:${s.color}" data-w="${pct}"></div>
        </div>
        <div class="funnel-count">${stageC.length}</div>
        <div class="funnel-val">$${(val/1000).toFixed(0)}K</div>
      </div>`;
  }).join('');

  // animate bars on next frame
  requestAnimationFrame(() => {
    el.querySelectorAll('.funnel-bar').forEach(b => {
      const w = b.dataset.w;
      b.style.width = '0';
      requestAnimationFrame(() => { b.style.width = w + '%'; });
    });
  });
}

// ── Kanban ────────────────────────────────────────────────────────────────────
function buildKanban() {
  const board = document.getElementById('kanban-board');
  if (!board) return;
  const stages = [
    { name:'Lead', color:'#6c63ff' },
    { name:'Qualified', color:'#ffaa00' },
    { name:'Active', color:'#4f8ef7' },
    { name:'Partner', color:'#00d4a0' },
  ];
  board.innerHTML = stages.map(s => {
    const sc = contacts.filter(c => c.stage === s.name);
    const total = sc.reduce((sum,c) => sum + c.dealValue, 0);
    return `
      <div class="kanban-col">
        <div class="kanban-header">
          <div class="kanban-stage" style="color:${s.color}">${s.name}</div>
          <div class="kanban-meta">
            <div class="kanban-count">${sc.length}</div>
            <div class="kanban-total">$${(total/1000).toFixed(0)}K</div>
          </div>
        </div>
        ${sc.map(c => buildCCard(c)).join('')}
      </div>`;
  }).join('');
}

function buildCCard(c) {
  const hColor = c.healthScore >= 70 ? '#00d4a0' : c.healthScore >= 40 ? '#ffaa00' : '#ff5757';
  const overdue = c.lastContact >= 14 ? 'overdue' : '';
  const daysClass = c.lastContact >= 14 ? 'hot' : '';
  const prio = c.priority.toLowerCase();
  return `
    <div class="c-card ${overdue}" onclick="openContact('${c.id}')">
      <div class="c-card-top">
        <div class="c-av" style="background:${c.color}22;color:${c.color}">${c.avatar}</div>
        <div class="c-info">
          <div class="c-name">${c.name}</div>
          <div class="c-co">${c.company}</div>
        </div>
        <div class="health-ring">
          <svg width="28" height="28" viewBox="0 0 28 28">
            <circle cx="14" cy="14" r="11" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="2.5"/>
            <circle cx="14" cy="14" r="11" fill="none" stroke="${hColor}" stroke-width="2.5"
              stroke-dasharray="${Math.round(c.healthScore * 0.69)} 69"
              stroke-linecap="round" opacity="0.9"/>
          </svg>
          <div class="health-ring-val" style="color:${hColor}">${c.healthScore}</div>
        </div>
      </div>
      <div class="c-card-meta">
        <span class="tag ${prio}">${c.priority}</span>
        <span class="tag">${c.region}</span>
        ${c.stage === 'Partner' ? '<span class="tag partner">Partner</span>' : ''}
      </div>
      <div class="c-card-foot">
        <div class="c-value">$${(c.dealValue/1000).toFixed(0)}K</div>
        <div class="c-days ${daysClass}">${c.lastContact}d ago</div>
      </div>
    </div>`;
}

// ── Overdue ───────────────────────────────────────────────────────────────────
function renderOverdue() {
  const el = document.getElementById('overdue-list');
  if (!el) return;
  const list = contacts.filter(c => c.lastContact >= 14).sort((a,b) => b.lastContact - a.lastContact);
  document.getElementById('overdue-badge').textContent = list.length;
  el.innerHTML = list.map(c => `
    <div class="od-row" onclick="openContact('${c.id}')">
      <div class="od-av" style="background:${c.color}">${c.avatar}</div>
      <div class="od-info">
        <div class="od-name">${c.name}</div>
        <div class="od-co">${c.role} · ${c.company}</div>
        <div class="od-note">${c.notes}</div>
      </div>
      <div class="od-days ${c.lastContact >= 30 ? 'critical' : ''}">${c.lastContact}d</div>
      <button class="od-draft" onclick="event.stopPropagation();quickDraft('${c.id}')">✦ Draft Email</button>
    </div>`).join('');
}

// ── Contact Detail ────────────────────────────────────────────────────────────
function openContact(id) {
  activeContact = contacts.find(c => c.id === id);
  if (!activeContact) return;
  const c = activeContact;
  const hColor = c.healthScore >= 70 ? 'var(--green)' : c.healthScore >= 40 ? 'var(--amber)' : 'var(--red)';
  const stageCls = { Lead:'#6c63ff', Qualified:'#ffaa00', Active:'#4f8ef7', Partner:'#00d4a0' }[c.stage] || '#fff';

  document.getElementById('detail-panel').innerHTML = `
    <div class="dp-header">
      <div class="dp-av" style="background:${c.color}">${c.avatar}</div>
      <div class="dp-info">
        <div class="dp-name">${c.name}</div>
        <div class="dp-role">${c.role} · ${c.company}</div>
        <div class="dp-email">${c.email}</div>
      </div>
      <div class="dp-close" onclick="closeDetail()">✕</div>
    </div>
    <div class="dp-stats">
      <div class="dp-stat">
        <div class="dp-stat-label">Health Score</div>
        <div class="dp-stat-val" style="color:${hColor}">${c.healthScore}</div>
      </div>
      <div class="dp-stat">
        <div class="dp-stat-label">Deal Value</div>
        <div class="dp-stat-val">$${(c.dealValue/1000).toFixed(0)}K</div>
      </div>
      <div class="dp-stat">
        <div class="dp-stat-label">Last Contact</div>
        <div class="dp-stat-val" style="color:${c.lastContact>=14?'var(--red)':'inherit'}">${c.lastContact}d</div>
      </div>
      <div class="dp-stat">
        <div class="dp-stat-label">Stage</div>
        <div class="dp-stat-val" style="color:${stageCls};font-size:13px">${c.stage}</div>
      </div>
    </div>
    <div class="dp-body">
      <div class="dp-section">
        <div class="dp-section-title">Notes</div>
        <div class="dp-notes">${c.notes}</div>
      </div>
      <div class="dp-section">
        <div class="dp-section-title">Tags</div>
        <div class="dp-tags">${c.tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div>
      </div>
      <div class="dp-section">
        <div class="dp-section-title">Activity</div>
        <div class="timeline">
          ${c.activity.map(a => `
            <div class="timeline-item">
              <div class="timeline-dot tl-${a.type.toLowerCase()}">${a.type[0]}</div>
              <div class="timeline-content">
                <div class="tl-note">${a.note}</div>
                <div class="tl-date">${a.date}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>
      <div class="dp-section">
        <div class="dp-section-title">AI Actions</div>
        <div class="ai-actions">
          <button class="ai-btn" onclick="doDraftEmail()">✦ Draft Follow-up</button>
          <button class="ai-btn secondary" onclick="doNextAction()">◈ Next Action</button>
        </div>
        <div id="ai-out" class="ai-output-box"></div>
      </div>
    </div>`;

  document.getElementById('overlay').classList.add('open');
  document.getElementById('detail-panel').classList.add('open');
}

function closeDetail() {
  document.getElementById('overlay').classList.remove('open');
  document.getElementById('detail-panel').classList.remove('open');
}

// ── AI Actions in panel ───────────────────────────────────────────────────────
async function doDraftEmail() {
  const out = document.getElementById('ai-out');
  out.className = 'ai-output-box show loading';
  out.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div> Generating email draft…</div>';
  try {
    const txt = await AI.draftEmail(activeContact);
    out.className = 'ai-output-box show';
    out.innerHTML = `<div class="ai-output-label">✦ AI Draft — ${activeContact.name}</div><pre>${esc(txt)}</pre><button class="copy-btn" onclick="copyTxt(this,\`${escA(txt)}\`)">Copy to clipboard</button>`;
  } catch(e) {
    out.className = 'ai-output-box show error';
    out.innerHTML = e.message==='NO_KEY' ? '⚠ Add your API key in Settings to enable AI features.' : '⚠ '+e.message;
  }
}

async function doNextAction() {
  const out = document.getElementById('ai-out');
  out.className = 'ai-output-box show loading';
  out.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div> Analysing contact…</div>';
  try {
    const r = await AI.nextAction(activeContact);
    const badgeCls = r.urgency==='High' ? 'badge-high' : r.urgency==='Medium' ? 'badge-medium' : 'badge-low';
    out.className = 'ai-output-box show';
    out.innerHTML = `<div class="ai-output-label">◈ Recommended Action</div>
      <div class="action-result">
        <div class="action-badge ${badgeCls}">${r.type || 'Action'} · ${r.urgency} Priority</div>
        <div class="action-text">${r.action}</div>
        ${r.rationale ? `<div class="action-rationale">${r.rationale}</div>` : ''}
      </div>`;
  } catch(e) {
    out.className = 'ai-output-box show error';
    out.innerHTML = e.message==='NO_KEY' ? '⚠ Add your API key in Settings to enable AI features.' : '⚠ '+e.message;
  }
}

async function quickDraft(id) {
  openContact(id);
  setTimeout(doDraftEmail, 400);
}

// ── AI Intel Bar ──────────────────────────────────────────────────────────────
async function loadIntel() {
  const el = document.getElementById('intel-content');
  if (!el) return;
  el.innerHTML = '<div class="intel-loading" style="grid-column:1/-1">✦ ARIA is analysing your pipeline…</div>';
  try {
    const r = await AI.pipelineIntel(contacts);
    el.innerHTML = `
      <div class="intel-item"><div class="intel-icon">▲</div><div class="intel-label">Top Priority</div>${r.topPriority}</div>
      <div class="intel-item"><div class="intel-icon">⚠</div><div class="intel-label">Risk Alert</div>${r.riskAlert}</div>
      <div class="intel-item"><div class="intel-icon">✦</div><div class="intel-label">Opportunity</div>${r.opportunity}</div>
      <div class="intel-item"><div class="intel-icon">◈</div><div class="intel-label">Forecast</div>${r.forecast||'Q4 close expected'}</div>`;
  } catch {
    el.innerHTML = '<div class="intel-loading" style="grid-column:1/-1;color:var(--text3)">Add API key in Settings to enable ARIA pipeline intelligence.</div>';
  }
}

// ── Chatbot ───────────────────────────────────────────────────────────────────
function toggleChat() {
  chatOpen = !chatOpen;
  document.getElementById('chat-panel').classList.toggle('open', chatOpen);
  if (chatOpen && chatHistory.length === 0) {
    appendMsg('ai', "Hi, I'm **ARIA** — your Atlasio Relationship Intelligence Assistant. I have full context on your 10 contacts and pipeline.\n\nHow can I help you today?");
  }
}

function closeChat() {
  chatOpen = false;
  document.getElementById('chat-panel').classList.remove('open');
}

function appendMsg(role, text) {
  const msgs = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  const time = new Date().toLocaleTimeString('en-AU', { hour:'2-digit', minute:'2-digit' });
  const formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g,'<br>');
  div.innerHTML = `<div class="msg-bubble">${formatted}</div><div class="msg-time">${time}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return div;
}

function showTyping() {
  const msgs = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'msg ai';
  div.id = 'typing-indicator';
  div.innerHTML = `<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function removeTyping() {
  document.getElementById('typing-indicator')?.remove();
}

async function sendChat() {
  const ta = document.getElementById('chat-input');
  const msg = ta.value.trim();
  if (!msg) return;
  ta.value = '';
  ta.style.height = 'auto';

  appendMsg('user', msg);
  chatHistory.push({ role: 'user', content: msg });

  const sendBtn = document.getElementById('send-btn');
  sendBtn.disabled = true;
  showTyping();

  try {
    const reply = await AI.chat(chatHistory.slice(0,-1), msg);
    removeTyping();
    appendMsg('ai', reply);
    chatHistory.push({ role: 'assistant', content: reply });
  } catch(e) {
    removeTyping();
    appendMsg('ai', e.message === 'NO_KEY'
      ? 'Please add your Anthropic API key in **Settings** to chat with ARIA.'
      : `Error: ${e.message}`);
  }
  sendBtn.disabled = false;
}

function useSuggestion(text) {
  document.getElementById('chat-input').value = text;
  sendChat();
}

// ── Settings / API Key ────────────────────────────────────────────────────────
function saveApiKey(fromModal = false) {
  const inputId = fromModal ? 'modal-api-input' : 'settings-api-input';
  const key = document.getElementById(inputId)?.value.trim();
  if (!key) return;
  AI.setKey(key);
  updateApiStatus();
  if (fromModal) {
    document.getElementById('api-modal').classList.remove('open');
    loadIntel();
  } else {
    const s = document.getElementById('settings-status');
    if (s) { s.textContent = '✓ API key saved — AI features enabled'; setTimeout(() => s.textContent='', 2500); }
    loadIntel();
  }
}

function skipModal() {
  document.getElementById('api-modal').classList.remove('open');
}

function updateApiStatus() {
  const hasKey = !!AI.getKey();
  const dot = document.getElementById('ai-status-dot');
  const label = document.getElementById('ai-status-label');
  if (dot) dot.classList.toggle('live', hasKey);
  if (label) label.textContent = hasKey ? 'ARIA connected' : 'AI not connected';
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function formatDate(d) {
  const diff = Math.round((Date.now() - new Date(d)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return diff + 'd ago';
}
function esc(s)  { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escA(s) { return s.replace(/`/g,'\\`').replace(/\$/g,'\\$'); }
function set(id, val) { const el=document.getElementById(id); if(el) el.textContent=val; }
function copyTxt(btn, txt) {
  navigator.clipboard.writeText(txt);
  btn.textContent='Copied!';
  setTimeout(()=>btn.textContent='Copy to clipboard',1500);
}

// ── Chat textarea auto-resize ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const ta = document.getElementById('chat-input');
  if (ta) {
    ta.addEventListener('keydown', e => { if (e.key==='Enter' && !e.shiftKey){ e.preventDefault(); sendChat(); } });
    ta.addEventListener('input', () => { ta.style.height='auto'; ta.style.height=Math.min(ta.scrollHeight,100)+'px'; });
  }
  init();
});
