/* ── Your Tutor — Frontend Logic ─────────────────────────────────────────── */

const essayInput   = document.getElementById('essayInput');
const charCount    = document.getElementById('charCount');
const assessBtn    = document.getElementById('assessBtn');
const reassessBtn  = document.getElementById('reassessBtn');
const subjectSel   = document.getElementById('subjectSelect');
const levelSel     = document.getElementById('levelSelect');
const modelSel     = document.getElementById('modelSelect');

const emptyState   = document.getElementById('emptyState');
const loadingState = document.getElementById('loadingState');
const resultsContent = document.getElementById('resultsContent');
const errorState   = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');

// ── Placeholders by subject ───────────────────────────────────
const PLACEHOLDERS = {
  'english-essay': 'Paste or type your essay here…\n\nTry to write at least 2–3 paragraphs for the best feedback.',
  'essay-outline': 'Paste or type your essay outline here…\n\nInclude your thesis, section headings (I. II. III.), and supporting points.'
};

function getPlaceholder() {
  return PLACEHOLDERS[subjectSel.value] || PLACEHOLDERS['english-essay'];
}

subjectSel.addEventListener('change', () => {
  essayInput.placeholder = getPlaceholder();
});

// ── Character counter ────────────────────────────────────────
essayInput.addEventListener('input', () => {
  const n = essayInput.value.length;
  charCount.textContent = `${n} character${n !== 1 ? 's' : ''}`;
});

// ── Tab switching ─────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
    btn.classList.add('active');
    document.getElementById('tab-' + target).classList.remove('hidden');
  });
});

// ── Assess button ─────────────────────────────────────────────
assessBtn.addEventListener('click', submitEssay);

// ── Re-assess (scroll up and keep essay) ─────────────────────
reassessBtn.addEventListener('click', () => {
  showState('empty');
  essayInput.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

async function submitEssay() {
  const essay   = essayInput.value.trim();
  const model   = modelSel.value;
  const subject = subjectSel.value;
  const level   = levelSel.value;

  if (!essay) {
    flash(essayInput, 'Please write your essay before submitting.');
    return;
  }
  if (essay.length < 30) {
    flash(essayInput, 'Please write at least a few sentences.');
    return;
  }

  showState('loading');
  assessBtn.disabled = true;

  try {
    const res = await fetch('/api/assess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ essay, model, subject, level })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Unknown error from server.');
    }

    renderResults(data);
    showState('results');
  } catch (err) {
    errorMessage.textContent = err.message;
    showState('error');
  } finally {
    assessBtn.disabled = false;
  }
}

// ── State manager ─────────────────────────────────────────────
function showState(state) {
  emptyState.classList.add('hidden');
  loadingState.classList.add('hidden');
  resultsContent.classList.add('hidden');
  errorState.classList.add('hidden');

  if (state === 'empty')   emptyState.classList.remove('hidden');
  if (state === 'loading') loadingState.classList.remove('hidden');
  if (state === 'results') resultsContent.classList.remove('hidden');
  if (state === 'error')   errorState.classList.remove('hidden');
}

// ── Render results ────────────────────────────────────────────
function renderResults(data) {
  // Score hero
  document.getElementById('scoreNumber').textContent = data.overallScore ?? '--';
  document.getElementById('gradeBadge').textContent  = data.grade ?? '--';
  document.getElementById('scoreSummary').textContent = data.summary ?? '';

  // Color-code the grade badge
  const badge = document.getElementById('gradeBadge');
  badge.style.background = gradeColor(data.grade);

  // Category cards — built dynamically from API response
  const grid = document.getElementById('categoryGrid');
  grid.innerHTML = '';
  if (data.categories) {
    Object.entries(data.categories).forEach(([key, cat]) => {
      grid.appendChild(buildCategoryCard(key, cat));
    });
  }

  // Issues tab — built dynamically from API response
  const issuesList = document.getElementById('issuesList');
  issuesList.innerHTML = '';
  let hasIssues = false;
  if (data.categories) {
    Object.entries(data.categories).forEach(([key, cat]) => {
      if (!cat?.issues?.length) return;
      cat.issues.forEach(issue => {
        hasIssues = true;
        issuesList.appendChild(buildIssueCard(issue, cat.label ?? key));
      });
    });
  }
  if (!hasIssues) {
    issuesList.innerHTML = '<p style="color:var(--muted);font-size:.875rem;">No major issues found — great work!</p>';
  }

  // Strengths tab
  const strengthsList = document.getElementById('strengthsList');
  strengthsList.innerHTML = '';
  (data.strengths ?? []).forEach(s => {
    const el = document.createElement('div');
    el.className = 'strength-item';
    el.textContent = s;
    strengthsList.appendChild(el);
  });

  // Reflect tab
  document.getElementById('nextStep').textContent = data.nextStep ?? '';
  const questionsList = document.getElementById('questionsList');
  questionsList.innerHTML = '';
  (data.reflectionQuestions ?? []).forEach(q => {
    const el = document.createElement('div');
    el.className = 'question-card';
    el.textContent = q;
    questionsList.appendChild(el);
  });

  // Encouragement
  document.getElementById('encouragementText').textContent = data.encouragement ?? '';

  // Default to "Issues" tab
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
  document.querySelector('[data-tab="issues"]').classList.add('active');
  document.getElementById('tab-issues').classList.remove('hidden');
}

// ── Category card builder ─────────────────────────────────────
function buildCategoryCard(key, cat) {
  const card = document.createElement('div');
  card.className = 'category-card';
  card.id = 'cat-' + key;

  const pct = Math.round((cat.score / cat.maxScore) * 100);
  const fillClass = pct >= 85 ? 'good' : pct >= 70 ? 'ok' : 'low';

  card.innerHTML = `
    <div class="cat-header">
      <span class="cat-icon">${cat.icon ?? '📄'}</span>
      <span class="cat-name">${cat.label ?? key}</span>
      <span class="cat-score">${cat.score} / ${cat.maxScore}</span>
    </div>
    <div class="cat-bar"><div class="cat-fill ${fillClass}"></div></div>
    <p class="cat-highlight">${cat.highlight ?? ''}</p>
  `;

  // Small delay so the CSS transition fires
  const fill = card.querySelector('.cat-fill');
  setTimeout(() => { fill.style.width = pct + '%'; }, 80);

  return card;
}

// ── Issue card builder ────────────────────────────────────────
function buildIssueCard(issue, categoryLabel) {
  const card = document.createElement('div');
  card.className = 'issue-card';

  const label = document.createElement('div');
  label.className = 'issue-cat-label';
  label.textContent = categoryLabel;

  const quote = document.createElement('div');
  quote.className = 'issue-quote';
  quote.textContent = `"${issue.quote}"`;

  const explanation = document.createElement('p');
  explanation.className = 'issue-explanation';
  explanation.textContent = issue.explanation;

  const teaching = document.createElement('div');
  teaching.className = 'issue-teaching';
  teaching.textContent = issue.teachingPoint;

  card.append(label, quote, explanation, teaching);
  return card;
}

// ── Grade color ───────────────────────────────────────────────
function gradeColor(grade) {
  const colors = {
    'A':  '#059669', 'A−': '#10b981',
    'B+': '#2563eb', 'B':  '#3b82f6', 'B−': '#60a5fa',
    'C+': '#d97706', 'C':  '#f59e0b', 'C−': '#fbbf24',
    'D':  '#dc2626', 'F':  '#7f1d1d'
  };
  return colors[grade] ?? '#64748b';
}

// ── Textarea flash for validation ─────────────────────────────
function flash(el, msg) {
  el.style.borderColor = 'var(--red)';
  el.style.background  = '#fff5f5';
  el.placeholder = msg;
  setTimeout(() => {
    el.style.borderColor = '';
    el.style.background  = '';
    el.placeholder = getPlaceholder();
  }, 3000);
}

// ── resetToInput (called from error state button) ─────────────
function resetToInput() {
  showState('empty');
}
