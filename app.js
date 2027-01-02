'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'pl-zus-ulga.language';
const stateStorageKey = 'pl-zus-ulga.state.v1';

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
let toastTimer = 0;

const DEFAULT_STATE = Object.freeze({
  startDate: '2026-01-02',
  taxForm: 'ryczalt',
  monthlyRevenueGrosze: 950_000,
  monthlyCostGrosze: 120_000,
  includeChorobowa: true,
  skipUlga: false,
  priorJdg60m: false,
  formerEmployer: false,
  mzpEnabled: true,
  mzpPrevRevenueGrosze: 11_400_000,
  mzpPrevIncomeGrosze: 8_400_000,
  mzpPrevDays: 365,
  viewMode: 'annual',
  activeTab: 'forecast',
  inspectIndex: null
});

let state = { ...DEFAULT_STATE };
let previousSnapshot = null;
let currentForecast = null;
let lastCode = 'en';

function t() {
  return messages[lastCode] || messages.en;
}

function getLangCode() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}

if (el('version') && typeof RELEASE === 'string') {
  el('version').textContent = RELEASE;
}

language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  language.add(new Option(text.name, code));
}

function showToast(message, options = {}) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = '';
  const span = document.createElement('span');
  span.textContent = String(message ?? '');
  toast.append(span);

  if (typeof options.onUndo === 'function') {
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'toast-undo';
    undoBtn.textContent = t().undoBtn;
    undoBtn.addEventListener('click', () => {
      hideToast();
      options.onUndo();
    });
    toast.append(undoBtn);
  }

  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, options.durationMs || (options.onUndo ? 4200 : 2000));
}

function hideToast() {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;
    state = {
      ...DEFAULT_STATE,
      ...parsed,
      startDate: parseIsoDateUtc(parsed.startDate) ? parsed.startDate : DEFAULT_STATE.startDate,
      taxForm: ['ryczalt', 'skala', 'liniowy'].includes(parsed.taxForm) ? parsed.taxForm : DEFAULT_STATE.taxForm,
      monthlyRevenueGrosze: clampGrosze(parsed.monthlyRevenueGrosze, DEFAULT_STATE.monthlyRevenueGrosze),
      monthlyCostGrosze: clampGrosze(parsed.monthlyCostGrosze, DEFAULT_STATE.monthlyCostGrosze),
      mzpPrevRevenueGrosze: clampGrosze(parsed.mzpPrevRevenueGrosze, DEFAULT_STATE.mzpPrevRevenueGrosze),
      mzpPrevIncomeGrosze: clampGrosze(parsed.mzpPrevIncomeGrosze, DEFAULT_STATE.mzpPrevIncomeGrosze),
      mzpPrevDays: Math.min(366, Math.max(1, Math.round(Number(parsed.mzpPrevDays) || 365))),
      viewMode: parsed.viewMode === 'monthly' ? 'monthly' : 'annual',
      activeTab: ['forecast', 'inputs', 'schedule'].includes(parsed.activeTab) ? parsed.activeTab : 'forecast',
      inspectIndex: Number.isInteger(parsed.inspectIndex) ? parsed.inspectIndex : null
    };
  } catch {
    state = { ...DEFAULT_STATE };
  }
}

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
  } catch {}
}

function syncInputsFromState() {
  el('startDate').value = state.startDate;
  el('monthlyRevenue').value = String(Math.round(state.monthlyRevenueGrosze / 100));
  el('monthlyCosts').value = String(Math.round(state.monthlyCostGrosze / 100));
  el('includeChorobowa').checked = Boolean(state.includeChorobowa);
  el('skipUlga').checked = Boolean(state.skipUlga);
  el('priorJdg60m').checked = Boolean(state.priorJdg60m);
  el('formerEmployer').checked = Boolean(state.formerEmployer);
  el('mzpEnabled').checked = Boolean(state.mzpEnabled);
  el('mzpPrevRevenue').value = String(Math.round(state.mzpPrevRevenueGrosze / 100));
  el('mzpPrevIncome').value = String(Math.round(state.mzpPrevIncomeGrosze / 100));
  el('mzpPrevDays').value = String(state.mzpPrevDays);

  for (const [id, tax] of [['taxRyczalt', 'ryczalt'], ['taxSkala', 'skala'], ['taxLiniowy', 'liniowy']]) {
    el(id).setAttribute('aria-pressed', state.taxForm === tax ? 'true' : 'false');
  }
  el('costsField').hidden = state.taxForm === 'ryczalt';
  el('viewAnnualBtn').setAttribute('aria-pressed', state.viewMode === 'annual' ? 'true' : 'false');
  el('viewMonthlyBtn').setAttribute('aria-pressed', state.viewMode === 'monthly' ? 'true' : 'false');
}

function setActiveTab(tabName) {
  state.activeTab = ['forecast', 'inputs', 'schedule'].includes(tabName) ? tabName : 'forecast';
  const map = [
    ['tabForecast', 'panelForecast', 'forecast'],
    ['tabInputs', 'panelInputs', 'inputs'],
    ['tabSchedule', 'panelSchedule', 'schedule']
  ];
  for (const [tabId, panelId, key] of map) {
    const active = state.activeTab === key;
    el(tabId).setAttribute('aria-selected', active ? 'true' : 'false');
    el(panelId).classList.toggle('is-active', active);
  }
  if (state.activeTab === 'schedule' && el('scheduleDetails')) {
    el('scheduleDetails').open = true;
  }
  saveState();
}

function renderForecast() {
  const dict = t();
  const fc = buildLadderForecast(state, {
    inspectIndex: state.inspectIndex
  });
  currentForecast = fc;

  // Law review-due banner (R130): stays non-blocking while reminding to check official rates
  el('lawReviewBanner').hidden = !fc.reviewDue;

  // Start-day bonus hint
  el('bonusHint').textContent = fc.bonusMonth ? dict.bonusHintYes : dict.bonusHintNo;

  const cur = fc.current;
  const stageName = dict['stage_' + cur.stage];
  const pill = el('heroStagePill');
  pill.textContent = stageName;
  pill.setAttribute('data-stage', cur.stage);

  el('inspectMonthLabel').textContent = `${dict.monthPrefix} ${cur.monthNumber} · ${cur.ym}`;
  el('monthPrev').disabled = cur.index <= 0;
  el('monthNext').disabled = cur.index >= fc.months.length - 1;

  el('heroTotal').textContent = formatPln(cur.totalGrosze, lastCode);
  el('heroSubMeta').textContent = cur.projectedRates ? dict.projectedNote : `${cur.year}`;

  el('bdSocial').textContent = formatPln(cur.social.total, lastCode);
  el('bdHealth').textContent = formatPln(cur.healthGrosze, lastCode);
  el('bdSavings').textContent = formatPln(fc.savingsVsDuzyGrosze, lastCode);

  const s = cur.social;
  el('socialBreakLine').textContent =
    `${dict.socialBreakPrefix}: E ${formatPln(s.emerytalna, lastCode)} · R ${formatPln(s.rentowa, lastCode)} · W ${formatPln(s.wypadkowa, lastCode)} · C ${formatPln(s.chorobowa, lastCode)} · FP ${formatPln(s.funduszPracy, lastCode)}`;

  const jumpText = el('nextJumpText');
  if (fc.nextJump) {
    const nj = fc.nextJump;
    const tpl = nj.deltaGrosze >= 0 ? dict.nextJumpText : dict.nextJumpDropText;
    const deltaFormatted = (nj.deltaGrosze >= 0 ? '' : '−') + formatPln(Math.abs(nj.deltaGrosze), lastCode);
    jumpText.textContent = tpl
      .replace('{m}', String(nj.monthsUntil))
      .replace('{ym}', nj.ym)
      .replace('{stage}', dict['stage_' + nj.toStage])
      .replace('{delta}', deltaFormatted);
  } else {
    jumpText.textContent = dict.nextJumpNone;
  }

  // Ladder summary & proportional bar
  el('ladderSummaryMeta').textContent = `${dict.ladderTotalLabel}: ${formatPln(fc.totalForecastGrosze, lastCode)}`;

  const track = el('ladderTrack');
  track.textContent = '';
  for (const st of fc.stages) {
    if (!st.active) continue;
    const seg = document.createElement('div');
    seg.className = 'ladder-seg';
    seg.setAttribute('data-stage', st.id);
    seg.style.flex = `${st.months} 1 0`;
    track.append(seg);
  }

  const list = el('stageList');
  list.textContent = '';
  for (const st of fc.stages) {
    const li = document.createElement('li');
    li.className = 'stage-item';
    if (st.id === cur.stage) li.classList.add('is-current');
    if (!st.active) li.classList.add('is-skipped');

    const dot = document.createElement('span');
    dot.className = 'stage-dot';
    dot.setAttribute('data-stage', st.id);

    const info = document.createElement('div');
    info.className = 'stage-info';

    const titleLine = document.createElement('div');
    titleLine.className = 'stage-title-line';
    const nameEl = document.createElement('span');
    nameEl.className = 'stage-name';
    nameEl.textContent = dict['stage_' + st.id];

    const tag = document.createElement('span');
    tag.className = 'stage-tag';
    if (!st.active) {
      tag.textContent = st.skipReason ? (dict['skip_' + st.skipReason] || dict.statusSkipped) : dict.statusSkipped;
    } else if (st.id === cur.stage) {
      tag.textContent = dict.statusActive;
    } else if (st.endIndex < cur.index) {
      tag.textContent = dict.statusCompleted;
      li.classList.add('is-completed');
    } else {
      tag.textContent = dict.statusUpcoming;
    }
    if (st.active) {
      li.setAttribute('data-clickable', 'true');
      li.addEventListener('click', () => {
        state.inspectIndex = st.startIndex;
        saveState();
        renderForecast();
      });
    }
    titleLine.append(nameEl, tag);

    const sub = document.createElement('span');
    sub.className = 'stage-sub tabular';
    sub.textContent = st.active
      ? `${st.startYm} → ${st.endYm} (${st.months} m) · ${dict['stageDesc_' + st.id]}`
      : dict['stageDesc_' + st.id];

    info.append(titleLine, sub);

    const cost = document.createElement('div');
    cost.className = 'stage-cost tabular';
    const perMo = document.createElement('strong');
    perMo.textContent = st.active ? `${formatPln(st.firstMonthTotalGrosze, lastCode)}/m` : '—';
    const totalEl = document.createElement('small');
    totalEl.textContent = st.active ? formatPln(st.stageTotalGrosze, lastCode) : '';
    cost.append(perMo, totalEl);

    li.append(dot, info, cost);
    list.append(li);
  }

  renderSchedule(fc);
}

function renderSchedule(fc) {
  const dict = t();
  const head = el('scheduleHead');
  const body = el('scheduleBody');
  head.textContent = '';
  body.textContent = '';

  const trHead = document.createElement('tr');
  const headers = state.viewMode === 'annual'
    ? [
        [dict.colYear, false],
        [dict.colStage, false],
        [dict.colMonths, true],
        [dict.colSocial, true],
        [dict.colHealth, true],
        [dict.colTotal, true]
      ]
    : [
        [dict.colMonth, false],
        [dict.colStage, false],
        [dict.colSocial, true],
        [dict.colHealth, true],
        [dict.colTotal, true]
      ];
  for (const [text, isNum] of headers) {
    const th = document.createElement('th');
    th.textContent = text;
    if (isNum) th.className = 'num';
    trHead.append(th);
  }
  head.append(trHead);

  if (state.viewMode === 'annual') {
    for (const yr of fc.years) {
      const tr = document.createElement('tr');
      const stageLabels = yr.stages.map(s => dict['stage_' + s]).join(' → ');
      const cells = [
        [String(yr.year), false],
        [stageLabels, false],
        [String(yr.months), true],
        [formatPln(yr.socialTotalGrosze, lastCode), true],
        [formatPln(yr.healthTotalGrosze, lastCode), true],
        [formatPln(yr.totalGrosze, lastCode), true]
      ];
      for (const [text, isNum] of cells) {
        const td = document.createElement('td');
        td.textContent = text;
        if (isNum) td.className = 'num';
        tr.append(td);
      }
      body.append(tr);
    }
  } else {
    for (const m of fc.months) {
      const tr = document.createElement('tr');
      const cells = [
        [`#${m.monthNumber} · ${m.ym}`, false],
        [dict['stage_' + m.stage], false],
        [formatPln(m.social.total, lastCode), true],
        [formatPln(m.healthGrosze, lastCode), true],
        [formatPln(m.totalGrosze, lastCode), true]
      ];
      for (const [text, isNum] of cells) {
        const td = document.createElement('td');
        td.textContent = text;
        if (isNum) td.className = 'num';
        tr.append(td);
      }
      body.append(tr);
    }
  }
}

function translate() {
  lastCode = getLangCode();
  const dict = t();
  document.documentElement.lang = lastCode;
  document.documentElement.dir = lastCode === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = dict.auto;
  language.value = choice || 'auto';

  for (const id of ['language', 'help', 'close']) {
    el(id).setAttribute('aria-label', dict[id]);
  }
  el('monthPrev').setAttribute('aria-label', dict.monthPrev);
  el('monthNext').setAttribute('aria-label', dict.monthNext);

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (dict[key] !== undefined) node.textContent = dict[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', dict.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'pl-zus-ulga', v: ver, lang: lastCode });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderForecast();
}

function applyStateSnapshot(snapshot) {
  state = { ...snapshot };
  syncInputsFromState();
  saveState();
  renderForecast();
}

// Language selector
language.addEventListener('change', () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
});
window.addEventListener('languagechange', () => { if (!choice) translate(); });

// Help dialog & Share (R053: inside Help top)
el('help').addEventListener('click', () => dialog.showModal());

el('share').addEventListener('click', async () => {
  const dict = t();
  const fc = currentForecast || buildLadderForecast(state);
  const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const summaryLine = dict.shareSummary
    .replace('{stage}', dict['stage_' + fc.current.stage])
    .replace('{total}', formatPln(fc.current.totalGrosze, lastCode))
    .replace('{savings}', formatPln(fc.savingsVsDuzyGrosze, lastCode));
  const payloadText = url ? `${summaryLine} — ${url}` : summaryLine;

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(url ? { title: dict.appTitle, text: summaryLine, url } : { title: dict.appTitle, text: summaryLine });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(payloadText);
      showToast(dict.shareCopied);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = payloadText;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? dict.shareCopied : dict.shareFailed);
  } catch {
    showToast(dict.shareFailed);
  }
});

// Mobile tabs
el('tabForecast').addEventListener('click', () => setActiveTab('forecast'));
el('tabInputs').addEventListener('click', () => setActiveTab('inputs'));
el('tabSchedule').addEventListener('click', () => setActiveTab('schedule'));

// Start date & date presets
el('startDate').addEventListener('input', () => {
  if (parseIsoDateUtc(el('startDate').value)) {
    state.startDate = el('startDate').value;
    state.inspectIndex = null;
    saveState();
    renderForecast();
  }
});

el('presetFirstDay').addEventListener('click', () => {
  const parsed = parseIsoDateUtc(state.startDate) || { year: 2026, month: 1, day: 1 };
  state.startDate = formatIsoDateUtc(parsed.year, parsed.month, 1);
  state.inspectIndex = null;
  syncInputsFromState();
  saveState();
  renderForecast();
});

el('presetSecondDay').addEventListener('click', () => {
  const parsed = parseIsoDateUtc(state.startDate) || { year: 2026, month: 1, day: 2 };
  state.startDate = formatIsoDateUtc(parsed.year, parsed.month, 2);
  state.inspectIndex = null;
  syncInputsFromState();
  saveState();
  renderForecast();
});

el('presetToday').addEventListener('click', () => {
  const now = new Date();
  state.startDate = formatIsoDateUtc(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
  state.inspectIndex = 0;
  syncInputsFromState();
  saveState();
  renderForecast();
});

// Tax form buttons
for (const [id, tax] of [['taxRyczalt', 'ryczalt'], ['taxSkala', 'skala'], ['taxLiniowy', 'liniowy']]) {
  el(id).addEventListener('click', () => {
    state.taxForm = tax;
    syncInputsFromState();
    saveState();
    renderForecast();
  });
}

// Monetary inputs (oninput live update without stealing focus)
el('monthlyRevenue').addEventListener('input', () => {
  state.monthlyRevenueGrosze = parsePlnToGrosze(el('monthlyRevenue').value, 0);
  saveState();
  renderForecast();
});

el('monthlyCosts').addEventListener('input', () => {
  state.monthlyCostGrosze = parsePlnToGrosze(el('monthlyCosts').value, 0);
  saveState();
  renderForecast();
});

// Scenario presets
el('presetStarter').addEventListener('click', () => {
  state.monthlyRevenueGrosze = 950_000;
  state.monthlyCostGrosze = 120_000;
  state.skipUlga = false;
  state.priorJdg60m = false;
  state.formerEmployer = false;
  state.mzpEnabled = true;
  state.mzpPrevRevenueGrosze = 11_400_000;
  state.mzpPrevIncomeGrosze = 8_400_000;
  syncInputsFromState();
  saveState();
  renderForecast();
});

el('presetIt').addEventListener('click', () => {
  state.monthlyRevenueGrosze = 1_500_000;
  state.monthlyCostGrosze = 150_000;
  state.mzpPrevRevenueGrosze = 18_000_000;
  state.mzpPrevIncomeGrosze = 16_200_000;
  syncInputsFromState();
  saveState();
  renderForecast();
});

el('presetHigh').addEventListener('click', () => {
  state.monthlyRevenueGrosze = 2_600_000;
  state.monthlyCostGrosze = 250_000;
  state.mzpPrevRevenueGrosze = 31_200_000;
  state.mzpPrevIncomeGrosze = 28_200_000;
  syncInputsFromState();
  saveState();
  renderForecast();
});

// Checkboxes & Mały ZUS Plus inputs
el('includeChorobowa').addEventListener('change', () => {
  state.includeChorobowa = el('includeChorobowa').checked;
  saveState();
  renderForecast();
});

el('skipUlga').addEventListener('change', () => {
  state.skipUlga = el('skipUlga').checked;
  saveState();
  renderForecast();
});

el('priorJdg60m').addEventListener('change', () => {
  state.priorJdg60m = el('priorJdg60m').checked;
  saveState();
  renderForecast();
});

el('formerEmployer').addEventListener('change', () => {
  state.formerEmployer = el('formerEmployer').checked;
  saveState();
  renderForecast();
});

el('mzpEnabled').addEventListener('change', () => {
  state.mzpEnabled = el('mzpEnabled').checked;
  saveState();
  renderForecast();
});

el('mzpPrevRevenue').addEventListener('input', () => {
  state.mzpPrevRevenueGrosze = parsePlnToGrosze(el('mzpPrevRevenue').value, 0);
  saveState();
  renderForecast();
});

el('mzpPrevIncome').addEventListener('input', () => {
  state.mzpPrevIncomeGrosze = parsePlnToGrosze(el('mzpPrevIncome').value, 0);
  saveState();
  renderForecast();
});

el('mzpPrevDays').addEventListener('input', () => {
  const n = Math.round(Number(el('mzpPrevDays').value) || 0);
  state.mzpPrevDays = Math.min(366, Math.max(1, n));
  saveState();
  renderForecast();
});

// Month inspector stepper
el('monthPrev').addEventListener('click', () => {
  const curIdx = currentForecast ? currentForecast.inspectIndex : 0;
  state.inspectIndex = Math.max(0, curIdx - 1);
  saveState();
  renderForecast();
});

el('monthNext').addEventListener('click', () => {
  const curIdx = currentForecast ? currentForecast.inspectIndex : 0;
  const maxIdx = currentForecast ? currentForecast.months.length - 1 : 71;
  state.inspectIndex = Math.min(maxIdx, curIdx + 1);
  saveState();
  renderForecast();
});

el('monthTodayBtn').addEventListener('click', () => {
  state.inspectIndex = null;
  saveState();
  renderForecast();
});

// Load sample & Reset with Undo Toast
el('loadSampleBtn').addEventListener('click', () => {
  previousSnapshot = { ...state };
  const sample = {
    ...DEFAULT_STATE,
    startDate: '2025-07-02',
    taxForm: 'ryczalt',
    monthlyRevenueGrosze: 950_000,
    mzpEnabled: true,
    mzpPrevRevenueGrosze: 11_400_000,
    mzpPrevIncomeGrosze: 8_400_000,
    mzpPrevDays: 365,
    viewMode: state.viewMode,
    activeTab: state.activeTab
  };
  applyStateSnapshot(sample);
  showToast(t().sampleLoaded, {
    onUndo: () => { if (previousSnapshot) applyStateSnapshot(previousSnapshot); }
  });
});

el('resetBtn').addEventListener('click', () => {
  previousSnapshot = { ...state };
  applyStateSnapshot({ ...DEFAULT_STATE });
  showToast(t().resetDone, {
    onUndo: () => { if (previousSnapshot) applyStateSnapshot(previousSnapshot); }
  });
});

// Schedule view & Export CSV / Print A4
el('viewAnnualBtn').addEventListener('click', () => {
  state.viewMode = 'annual';
  syncInputsFromState();
  saveState();
  renderForecast();
});

el('viewMonthlyBtn').addEventListener('click', () => {
  state.viewMode = 'monthly';
  syncInputsFromState();
  saveState();
  renderForecast();
});

el('exportCsvBtn').addEventListener('click', () => {
  const fc = currentForecast || buildLadderForecast(state);
  const csv = buildForecastCsv(fc);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', `pl-zus-ulga-${fc.config.startDate}.csv`);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t().csvExported);
});

let scheduleWasOpenBeforePrint = null;
function prepareScheduleForPrint() {
  const details = el('scheduleDetails');
  if (!details) return;
  if (scheduleWasOpenBeforePrint === null) scheduleWasOpenBeforePrint = details.open;
  details.open = true;
}
function restoreScheduleAfterPrint() {
  const details = el('scheduleDetails');
  if (!details || scheduleWasOpenBeforePrint === null) return;
  details.open = scheduleWasOpenBeforePrint;
  scheduleWasOpenBeforePrint = null;
}
window.addEventListener('beforeprint', prepareScheduleForPrint);
window.addEventListener('afterprint', restoreScheduleAfterPrint);

el('printBtn').addEventListener('click', () => {
  prepareScheduleForPrint();
  showToast(t().printToast);
  if (typeof window.print === 'function') {
    try { window.print(); } catch {}
  }
});

// Boot
loadState();
syncInputsFromState();
setActiveTab(state.activeTab);
translate();

// Keep incomplete edits out of the calculation and saved settings.
(() => {
  const fields = ["startDate"].map(id => document.getElementById(id));
  const drafts = new Map();
  const outputs = document.querySelectorAll('#panelForecast,#panelSchedule');
  const actions = '#exportCsvBtn,#printBtn';
  const paused = new Map();
  function refresh() {
    const invalid = drafts.size > 0;
    for (const output of outputs) output.classList.toggle('pending-input', invalid);
    for (const button of document.querySelectorAll(actions)) {
      if (invalid) {
        if (!paused.has(button)) paused.set(button, button.disabled);
        button.disabled = true;
      } else if (paused.has(button)) {
        button.disabled = paused.get(button);
        paused.delete(button);
      }
    }
    for (const input of fields) {
      const id = input.id + 'DraftError';
      if (!drafts.has(input)) {
        document.getElementById(id)?.remove();
        input.removeAttribute('aria-errormessage');
        input.removeAttribute('aria-invalid');
        continue;
      }
      if (input.value !== drafts.get(input)) input.value = drafts.get(input);
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-errormessage', id);
      if (!document.getElementById(id)) {
        const warning = document.createElement('small');
        warning.id = id;
        warning.setAttribute('role', 'alert');
        warning.textContent = '⚠ 📅';
        input.insertAdjacentElement('afterend', warning);
      }
    }
  }
  function validate(event) {
    const input = event.target;
    if (!fields.includes(input)) {
      if (drafts.size) queueMicrotask(refresh);
      return;
    }
    const raw = input.value.trim();
    const valid = raw !== '' && Number.isFinite(input.valueAsNumber);
    if (valid) {
      drafts.delete(input);
      refresh();
    } else {
      drafts.set(input, input.value);
      refresh();
      event.stopImmediatePropagation();
    }
  }
  for (const type of ['input', 'change']) document.addEventListener(type, validate, true);
  for (const type of ['blur', 'focus']) document.addEventListener(type, event => {
    if (drafts.has(event.target)) event.stopImmediatePropagation();
  }, true);
  document.addEventListener('click', event => {
    if (!drafts.size) return;
    if (paused.size && event.target.closest(actions)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (event.target.closest('button[id*="reset" i],button[id*="sample" i],[id^="preset"]')) drafts.clear();
    queueMicrotask(refresh);
  }, true);
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
