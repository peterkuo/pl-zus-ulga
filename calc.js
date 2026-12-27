'use strict';

// Poland JDG B2B ZUS Relief Ladder calculation engine (2025–2026 statutory figures).
// All currency values use integer grosze (1 PLN = 100 groszy) to avoid floating-point drift.
// All calendar month arithmetic uses Date.UTC() to stay immune to DST transitions.

const LAW_META = Object.freeze({
  region: 'PL',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Zakład Ubezpieczeń Społecznych (ZUS) / biznes.gov.pl',
  officialUrl: 'https://www.zus.pl/firmy/przedsiebiorcy/ulgi'
});

const ZUS_RATES = Object.freeze({
  2025: Object.freeze({
    year: 2025,
    minWageGrosze: 466_600,       // 4 666,00 zł
    avgWageGrosze: 867_300,       // 8 673,00 zł
    minHealthGrosze: 31_496,      // 9% * 75% * 4 666 zł
    ryczaltHealth: Object.freeze([46_166, 76_943, 138_497]) // <=60k, 60k-300k, >300k
  }),
  2026: Object.freeze({
    year: 2026,
    minWageGrosze: 480_600,       // 4 806,00 zł
    avgWageGrosze: 942_000,       // 9 420,00 zł
    minHealthGrosze: 43_254,      // 9% * 100% * 4 806 zł
    ryczaltHealth: Object.freeze([49_835, 83_058, 149_504]) // <=60k, 60k-300k, >300k
  })
});

// Contribution rates in basis points (10000 = 100.00%).
const CONTRIB_BPS = Object.freeze({
  emerytalna: 1952,     // 19.52%
  rentowa: 800,         //  8.00%
  wypadkowa: 167,       //  1.67% (standard for <= 9 insured)
  chorobowa: 245,       //  2.45% (voluntary)
  funduszPracy: 245     //  2.45% (when base >= minimalne wynagrodzenie)
});

const MZP_REVENUE_LIMIT_GROSZE = 12_000_000; // 120 000,00 zł/yr
const RYC_LOW_LIMIT_GROSZE = 6_000_000;      //  60 000,00 zł/yr
const RYC_MID_LIMIT_GROSZE = 30_000_000;     // 300 000,00 zł/yr
const MAX_PLN_GROSZE = 100_000_000_00;       // 100M zł guard

const STAGE_IDS = Object.freeze(['ulga', 'preferencyjny', 'maly_zus_plus', 'duzy_zus']);

function parseIsoDateUtc(str) {
  if (typeof str !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 2018 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) return null;
  return { year, month, day, ms };
}

function formatIsoDateUtc(year, month, day = 1) {
  const dt = new Date(Date.UTC(year, month - 1, day));
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatYearMonth(year, month) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

function addMonthsUtc(year, month, delta) {
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
}

function monthsBetweenUtc(startYear, startMonth, targetYear, targetMonth) {
  return (targetYear - startYear) * 12 + (targetMonth - startMonth);
}

function isLawReviewDue(now = new Date()) {
  const due = parseIsoDateUtc(LAW_META.reviewDue);
  if (!due) return false;
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return todayMs >= due.ms;
}

function getYearRates(year) {
  if (year <= 2025) return { ...ZUS_RATES[2025], projected: false };
  return { ...ZUS_RATES[2026], projected: year > 2026 };
}

function clampGrosze(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_PLN_GROSZE, Math.max(0, Math.round(n)));
}

function parsePlnToGrosze(raw, fallbackGrosze = 0) {
  if (typeof raw === 'number') return clampGrosze(Math.round(raw * 100), fallbackGrosze);
  if (typeof raw !== 'string') return fallbackGrosze;
  const cleaned = raw.replace(/\s+/g, '').replace(',', '.').replace(/[^0-9.-]/g, '');
  if (!cleaned || cleaned === '.' || cleaned === '-') return fallbackGrosze;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return fallbackGrosze;
  return clampGrosze(Math.round(n * 100), fallbackGrosze);
}

function formatPln(grosze, lang = 'pl') {
  const val = Math.round(Number(grosze) || 0);
  const abs = Math.abs(val);
  const zl = Math.floor(abs / 100);
  const gr = String(abs % 100).padStart(2, '0');
  const intStr = String(zl).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sep = lang === 'en' ? '.' : ',';
  const sign = val < 0 ? '−' : '';
  return `${sign}${intStr}${sep}${gr} zł`;
}

function pctOf(grosze, bps) {
  return Math.round((grosze * bps) / 10000);
}

function calcSocialFromBase(baseGrosze, yearRates, includeChorobowa = true) {
  if (baseGrosze <= 0) {
    return {
      baseGrosze: 0,
      emerytalna: 0,
      rentowa: 0,
      wypadkowa: 0,
      chorobowa: 0,
      funduszPracy: 0,
      deductibleSocial: 0,
      total: 0
    };
  }
  const emerytalna = pctOf(baseGrosze, CONTRIB_BPS.emerytalna);
  const rentowa = pctOf(baseGrosze, CONTRIB_BPS.rentowa);
  const wypadkowa = pctOf(baseGrosze, CONTRIB_BPS.wypadkowa);
  const chorobowa = includeChorobowa ? pctOf(baseGrosze, CONTRIB_BPS.chorobowa) : 0;
  const funduszPracy = baseGrosze >= yearRates.minWageGrosze
    ? pctOf(baseGrosze, CONTRIB_BPS.funduszPracy)
    : 0;
  const deductibleSocial = emerytalna + rentowa + wypadkowa + chorobowa;
  const total = deductibleSocial + funduszPracy;
  return {
    baseGrosze,
    emerytalna,
    rentowa,
    wypadkowa,
    chorobowa,
    funduszPracy,
    deductibleSocial,
    total
  };
}

function calcMalyZusPlusBase(annualIncomeGrosze, activeDays, yearRates) {
  const prefBase = Math.round(yearRates.minWageGrosze * 0.30);
  const duzyBase = Math.round(yearRates.avgWageGrosze * 0.60);
  const days = Math.max(1, Math.min(366, Math.round(Number(activeDays) || 365)));
  const income = Math.max(0, Math.round(Number(annualIncomeGrosze) || 0));
  if (income <= 0) return prefBase;
  const avgMonthly = Math.round((income / days) * 30);
  const rawBase = Math.round(avgMonthly * 0.50);
  return Math.min(duzyBase, Math.max(prefBase, rawBase));
}

function calcHealth(taxForm, monthlyRevenueGrosze, monthlyCostGrosze, deductibleSocialGrosze, yearRates) {
  const rev = Math.max(0, monthlyRevenueGrosze);
  const cost = Math.max(0, monthlyCostGrosze);
  if (taxForm === 'ryczalt') {
    const annualRev = rev * 12;
    let tier = 0;
    if (annualRev > RYC_MID_LIMIT_GROSZE) tier = 2;
    else if (annualRev > RYC_LOW_LIMIT_GROSZE) tier = 1;
    return {
      healthGrosze: yearRates.ryczaltHealth[tier],
      tier,
      healthBaseGrosze: annualRev
    };
  }
  const incomeBase = Math.max(0, rev - cost - deductibleSocialGrosze);
  const bps = taxForm === 'liniowy' ? 490 : 900;
  const computed = pctOf(incomeBase, bps);
  return {
    healthGrosze: Math.max(yearRates.minHealthGrosze, computed),
    tier: -1,
    healthBaseGrosze: incomeBase
  };
}

function normalizeConfig(input = {}) {
  const parsedStart = parseIsoDateUtc(input.startDate) || { year: 2026, month: 1, day: 2 };
  const startDate = formatIsoDateUtc(parsedStart.year, parsedStart.month, parsedStart.day);
  const taxForm = ['ryczalt', 'skala', 'liniowy'].includes(input.taxForm) ? input.taxForm : 'ryczalt';
  const monthlyRevenueGrosze = clampGrosze(input.monthlyRevenueGrosze ?? 950_000, 950_000);
  const monthlyCostGrosze = clampGrosze(input.monthlyCostGrosze ?? 120_000, 120_000);
  const includeChorobowa = input.includeChorobowa !== undefined ? Boolean(input.includeChorobowa) : true;
  const skipUlga = Boolean(input.skipUlga);
  const priorJdg60m = Boolean(input.priorJdg60m);
  const formerEmployer = Boolean(input.formerEmployer);
  const mzpEnabled = input.mzpEnabled !== undefined ? Boolean(input.mzpEnabled) : true;
  const mzpPrevRevenueGrosze = clampGrosze(input.mzpPrevRevenueGrosze ?? 11_400_000, 11_400_000);
  const mzpPrevIncomeGrosze = clampGrosze(input.mzpPrevIncomeGrosze ?? 8_400_000, 8_400_000);
  const mzpPrevDays = Math.min(366, Math.max(1, Math.round(Number(input.mzpPrevDays ?? 365) || 365)));
  const horizonMonths = Math.min(120, Math.max(12, Math.round(Number(input.horizonMonths ?? 72) || 72)));
  return {
    startDate,
    startParsed: parsedStart,
    taxForm,
    monthlyRevenueGrosze,
    monthlyCostGrosze,
    includeChorobowa,
    skipUlga,
    priorJdg60m,
    formerEmployer,
    mzpEnabled,
    mzpPrevRevenueGrosze,
    mzpPrevIncomeGrosze,
    mzpPrevDays,
    horizonMonths
  };
}

function buildLadderForecast(rawInput = {}, options = {}) {
  const cfg = normalizeConfig(rawInput);
  const { year: startYear, month: startMonth, day: startDay } = cfg.startParsed;

  const bonusMonth = startDay > 1 ? 1 : 0;
  const canStarterRelief = !cfg.priorJdg60m && !cfg.formerEmployer;

  const ulgaMonths = (canStarterRelief && !cfg.skipUlga) ? (6 + bonusMonth) : 0;
  const prefMonths = canStarterRelief ? (24 + (ulgaMonths === 0 ? bonusMonth : 0)) : 0;

  const mzpRevCapGrosze = Math.round((MZP_REVENUE_LIMIT_GROSZE * Math.min(365, cfg.mzpPrevDays)) / 365);
  const mzpEligibleDays = cfg.mzpPrevDays >= 60;
  const mzpEligibleRevenue = cfg.mzpPrevRevenueGrosze <= mzpRevCapGrosze;
  const canMzp = cfg.mzpEnabled && !cfg.formerEmployer && mzpEligibleDays && mzpEligibleRevenue;
  const mzpMonths = canMzp ? 36 : 0;

  let mzpSkipReason = null;
  if (!cfg.mzpEnabled) mzpSkipReason = 'disabled';
  else if (cfg.formerEmployer) mzpSkipReason = 'former_employer';
  else if (!mzpEligibleDays) mzpSkipReason = 'days_under_60';
  else if (!mzpEligibleRevenue) mzpSkipReason = 'revenue_over_120k';

  const ulgaEndIdx = ulgaMonths;
  const prefEndIdx = ulgaEndIdx + prefMonths;
  const mzpEndIdx = prefEndIdx + mzpMonths;

  const months = [];
  const yearMap = new Map();
  let totalForecastGrosze = 0;
  let duzyBaselineTotalGrosze = 0;

  for (let i = 0; i < cfg.horizonMonths; i++) {
    const { year, month } = addMonthsUtc(startYear, startMonth, i);
    const ym = formatYearMonth(year, month);
    const yearRates = getYearRates(year);

    let stage = 'duzy_zus';
    if (i < ulgaEndIdx) stage = 'ulga';
    else if (i < prefEndIdx) stage = 'preferencyjny';
    else if (i < mzpEndIdx) stage = 'maly_zus_plus';

    const prefBase = Math.round(yearRates.minWageGrosze * 0.30);
    const duzyBase = Math.round(yearRates.avgWageGrosze * 0.60);

    let socialBase = duzyBase;
    if (stage === 'ulga') socialBase = 0;
    else if (stage === 'preferencyjny') socialBase = prefBase;
    else if (stage === 'maly_zus_plus') {
      socialBase = calcMalyZusPlusBase(cfg.mzpPrevIncomeGrosze, cfg.mzpPrevDays, yearRates);
    }

    const social = calcSocialFromBase(socialBase, yearRates, cfg.includeChorobowa);
    const health = calcHealth(
      cfg.taxForm,
      cfg.monthlyRevenueGrosze,
      cfg.monthlyCostGrosze,
      social.deductibleSocial,
      yearRates
    );
    const totalGrosze = social.total + health.healthGrosze;

    // Baseline comparison: what if Duzy ZUS applied from day 1
    const baselineSocial = calcSocialFromBase(duzyBase, yearRates, cfg.includeChorobowa);
    const baselineHealth = calcHealth(
      cfg.taxForm,
      cfg.monthlyRevenueGrosze,
      cfg.monthlyCostGrosze,
      baselineSocial.deductibleSocial,
      yearRates
    );
    const baselineTotal = baselineSocial.total + baselineHealth.healthGrosze;

    totalForecastGrosze += totalGrosze;
    duzyBaselineTotalGrosze += baselineTotal;

    const row = {
      index: i,
      monthNumber: i + 1,
      year,
      month,
      ym,
      isBonusPartial: i === 0 && bonusMonth === 1 && (ulgaMonths > 0 || prefMonths > 0),
      projectedRates: yearRates.projected,
      stage,
      socialBaseGrosze: social.baseGrosze,
      social,
      healthGrosze: health.healthGrosze,
      totalGrosze,
      baselineTotalGrosze: baselineTotal,
      savingGrosze: Math.max(0, baselineTotal - totalGrosze)
    };
    months.push(row);

    if (!yearMap.has(year)) {
      yearMap.set(year, {
        year,
        months: 0,
        socialTotalGrosze: 0,
        healthTotalGrosze: 0,
        totalGrosze: 0,
        stages: new Set()
      });
    }
    const yr = yearMap.get(year);
    yr.months += 1;
    yr.socialTotalGrosze += social.total;
    yr.healthTotalGrosze += health.healthGrosze;
    yr.totalGrosze += totalGrosze;
    yr.stages.add(stage);
  }

  // Stage summaries in progression order
  const stages = STAGE_IDS.map(id => {
    const rows = months.filter(m => m.stage === id);
    if (!rows.length) {
      let skipReason = null;
      if (id === 'ulga') {
        if (cfg.priorJdg60m) skipReason = 'prior_jdg_60m';
        else if (cfg.formerEmployer) skipReason = 'former_employer';
        else if (cfg.skipUlga) skipReason = 'skipped_by_user';
      } else if (id === 'preferencyjny') {
        if (cfg.priorJdg60m) skipReason = 'prior_jdg_60m';
        else if (cfg.formerEmployer) skipReason = 'former_employer';
      } else if (id === 'maly_zus_plus') {
        skipReason = mzpSkipReason || 'out_of_horizon';
      }
      return {
        id,
        active: false,
        months: 0,
        startIndex: -1,
        endIndex: -1,
        startYm: null,
        endYm: null,
        firstMonthTotalGrosze: 0,
        firstMonthSocialGrosze: 0,
        firstMonthHealthGrosze: 0,
        stageTotalGrosze: 0,
        skipReason
      };
    }
    const first = rows[0];
    const last = rows[rows.length - 1];
    return {
      id,
      active: true,
      months: rows.length,
      startIndex: first.index,
      endIndex: last.index,
      startYm: first.ym,
      endYm: last.ym,
      firstMonthTotalGrosze: first.totalGrosze,
      firstMonthSocialGrosze: first.social.total,
      firstMonthHealthGrosze: first.healthGrosze,
      stageTotalGrosze: rows.reduce((s, r) => s + r.totalGrosze, 0),
      skipReason: null
    };
  });

  // Determine default inspected month index (today if within horizon, otherwise 0)
  const now = options.now instanceof Date ? options.now : new Date();
  const todayYear = now.getUTCFullYear();
  const todayMonth = now.getUTCMonth() + 1;
  const relMonth = monthsBetweenUtc(startYear, startMonth, todayYear, todayMonth);
  const todayIndex = relMonth >= 0 && relMonth < months.length ? relMonth : 0;

  const inspectIndex = Number.isInteger(options.inspectIndex)
    ? Math.min(months.length - 1, Math.max(0, options.inspectIndex))
    : todayIndex;
  const current = months[inspectIndex];

  let nextJump = null;
  for (let j = inspectIndex + 1; j < months.length; j++) {
    if (months[j].stage !== current.stage) {
      nextJump = {
        index: j,
        ym: months[j].ym,
        fromStage: current.stage,
        toStage: months[j].stage,
        monthsUntil: j - inspectIndex,
        newTotalGrosze: months[j].totalGrosze,
        deltaGrosze: months[j].totalGrosze - current.totalGrosze
      };
      break;
    }
  }

  const years = [...yearMap.values()].map(y => ({
    ...y,
    stages: [...y.stages]
  }));

  return {
    config: cfg,
    bonusMonth,
    canStarterRelief,
    canMzp,
    mzpRevCapGrosze,
    todayIndex,
    inspectIndex,
    current,
    nextJump,
    stages,
    years,
    months,
    totalForecastGrosze,
    duzyBaselineTotalGrosze,
    savingsVsDuzyGrosze: Math.max(0, duzyBaselineTotalGrosze - totalForecastGrosze),
    reviewDue: isLawReviewDue(now)
  };
}

// R190: Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) in exported CSV cells.
function escapeCsvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\r\n]/.test(s)) return '"' + s.replaceAll('"', '""') + '"';
  return s;
}

function buildForecastCsv(forecast, headers) {
  const cols = headers || [
    'Month #', 'Year-Month', 'Stage', 'Social Base (PLN)',
    'Emerytalna (PLN)', 'Rentowa (PLN)', 'Wypadkowa (PLN)',
    'Chorobowa (PLN)', 'Fundusz Pracy (PLN)', 'Social Total (PLN)',
    'Zdrowotna (PLN)', 'Total ZUS (PLN)'
  ];
  const plnPlain = g => (g / 100).toFixed(2);
  const lines = [cols.map(escapeCsvCell).join(',')];
  for (const m of forecast.months) {
    const row = [
      m.monthNumber,
      m.ym,
      m.stage,
      plnPlain(m.socialBaseGrosze),
      plnPlain(m.social.emerytalna),
      plnPlain(m.social.rentowa),
      plnPlain(m.social.wypadkowa),
      plnPlain(m.social.chorobowa),
      plnPlain(m.social.funduszPracy),
      plnPlain(m.social.total),
      plnPlain(m.healthGrosze),
      plnPlain(m.totalGrosze)
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    ZUS_RATES,
    CONTRIB_BPS,
    STAGE_IDS,
    MZP_REVENUE_LIMIT_GROSZE,
    parseIsoDateUtc,
    formatIsoDateUtc,
    formatYearMonth,
    addMonthsUtc,
    isLawReviewDue,
    getYearRates,
    clampGrosze,
    parsePlnToGrosze,
    formatPln,
    calcSocialFromBase,
    calcMalyZusPlusBase,
    calcHealth,
    normalizeConfig,
    buildLadderForecast,
    escapeCsvCell,
    buildForecastCsv
  };
}
