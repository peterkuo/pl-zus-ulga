'use strict';

// Poland JDG B2B ZUS Relief Ladder calculation engine (2025–2026 statutory figures).
// Single-engine adapter backed by self-contained calculator-kit (calc-kit.js + calc-descriptor.js).
// All statutory calculations run in exact BigInt grosze (1 PLN = 100 groszy) with Date.UTC() month arithmetic.

const _CK = (typeof module === 'object' && module.exports)
  ? require('./calc-kit.js')
  : (typeof globalThis !== 'undefined' ? globalThis.CalculatorKit : null);
const _DESC = (typeof module === 'object' && module.exports)
  ? require('./calc-descriptor.js')
  : (typeof globalThis !== 'undefined' ? globalThis.CalculatorDescriptor : null);

if (!_CK || !_DESC) {
  throw new Error('pl-zus-ulga: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
}

const _ENGINE = _CK.createCalculatorEngine(_DESC);
const _P2025 = _DESC.params.pl2025;
const _P2026 = _DESC.params.pl2026;
const _toInt = v => (typeof v === 'bigint' ? _CK.toSafeIntegerOrThrow(v) : Number(v));

const ENGINE_VERSION = _CK.ENGINE_VERSION;

const LAW_META = Object.freeze({
  region: _DESC.LAW_META.region,
  jurisdiction: _DESC.LAW_META.jurisdiction,
  taxYear: _DESC.LAW_META.taxYear,
  effectiveFrom: _DESC.LAW_META.effectiveFrom,
  effectiveTo: _DESC.LAW_META.effectiveTo,
  reviewDue: _DESC.LAW_META.reviewDue,
  authority: _DESC.LAW_META.authority,
  officialUrl: _DESC.LAW_META.officialUrl,
  timeZone: _DESC.LAW_META.timeZone
});

const ZUS_RATES = Object.freeze({
  2025: Object.freeze({
    year: 2025,
    minWageGrosze: _toInt(_P2025.minWageGrosze),
    avgWageGrosze: _toInt(_P2025.avgWageGrosze),
    minHealthGrosze: _toInt(_P2025.minHealthGrosze),
    ryczaltHealth: Object.freeze([
      _toInt(_P2025.ryczaltHealthLow),
      _toInt(_P2025.ryczaltHealthMid),
      _toInt(_P2025.ryczaltHealthHigh)
    ])
  }),
  2026: Object.freeze({
    year: 2026,
    minWageGrosze: _toInt(_P2026.minWageGrosze),
    avgWageGrosze: _toInt(_P2026.avgWageGrosze),
    minHealthGrosze: _toInt(_P2026.minHealthGrosze),
    ryczaltHealth: Object.freeze([
      _toInt(_P2026.ryczaltHealthLow),
      _toInt(_P2026.ryczaltHealthMid),
      _toInt(_P2026.ryczaltHealthHigh)
    ])
  })
});

// Contribution rates in basis points (10000 = 100.00%) read directly from descriptor.
const CONTRIB_BPS = Object.freeze({
  emerytalna: _toInt(_P2026.emerytalnaBps),
  rentowa: _toInt(_P2026.rentowaBps),
  wypadkowa: _toInt(_P2026.wypadkowaBps),
  chorobowa: _toInt(_P2026.chorobowaBps),
  funduszPracy: _toInt(_P2026.fpBps)
});

const MZP_REVENUE_LIMIT_GROSZE = _toInt(_P2026.mzpRevLimitGrosze);
const RYC_LOW_LIMIT_GROSZE = _toInt(_P2026.rycLowLimitGrosze);
const RYC_MID_LIMIT_GROSZE = _toInt(_P2026.rycMidLimitGrosze);
const SKALA_HEALTH_BPS = _toInt(_P2026.skalaHealthBps);
const LINIOWY_HEALTH_BPS = _toInt(_P2026.liniowyHealthBps);
const MAX_PLN_GROSZE = _toInt(_P2026.maxPlnGrosze);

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

function evalDateForYear(year) {
  return year <= 2025 ? '2025-06-01' : '2026-06-01';
}

function clampGrosze(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_PLN_GROSZE, Math.max(0, Math.round(n)));
}

function groszeToDecimalString(grosze) {
  const g = clampGrosze(grosze, 0);
  const zl = Math.floor(g / 100);
  const gr = String(g % 100).padStart(2, '0');
  return `${zl}.${gr}`;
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

function pctOfExact(grosze, bps) {
  return _toInt(_CK.divRoundBigInt(BigInt(Math.round(grosze)) * BigInt(bps), 10000n, 'HALF_UP'));
}

function evaluateStatutoryMonth(input = {}, evaluationDate = '2026-06-01') {
  const res = _ENGINE.evaluate(input, { evaluationDate });
  if (!res.actionsAllowed || !res.snapshot) {
    throw new Error(`pl-zus-ulga engine evaluation failed (${res.errorField || 'input'}: ${res.reason || res.status})`);
  }
  const o = res.snapshot.outputs;
  return {
    ruleSetId: res.snapshot.ruleSetId,
    evaluationDate: res.snapshot.evaluationDate,
    socialBaseGrosze: _toInt(o.socialBaseGrosze),
    emerytalnaGrosze: _toInt(o.emerytalnaGrosze),
    rentowaGrosze: _toInt(o.rentowaGrosze),
    wypadkowaGrosze: _toInt(o.wypadkowaGrosze),
    chorobowaGrosze: _toInt(o.chorobowaGrosze),
    funduszPracyGrosze: _toInt(o.funduszPracyGrosze),
    deductibleSocialGrosze: _toInt(o.deductibleSocialGrosze),
    socialGrosze: _toInt(o.socialGrosze),
    minHealthGrosze: _toInt(o.minHealthGrosze),
    healthBaseGrosze: _toInt(o.healthBaseGrosze),
    ryczaltTier: _toInt(o.ryczaltTier),
    healthGrosze: _toInt(o.healthGrosze),
    totalGrosze: _toInt(o.totalGrosze),
    duzySocialGrosze: _toInt(o.duzySocialGrosze),
    baselineHealthGrosze: _toInt(o.baselineHealthGrosze),
    baselineTotalGrosze: _toInt(o.baselineTotalGrosze),
    savingsMonthlySocialGrosze: _toInt(o.savingsMonthlySocialGrosze),
    savingTotalGrosze: _toInt(o.savingTotalGrosze),
    mzpEligible: Boolean(o.mzpEligible),
    mzpRevCapGrosze: _toInt(o.mzpRevCapGrosze),
    mzpBaseGrosze: _toInt(o.mzpBaseGrosze)
  };
}

function calcSocialFromBase(baseGrosze, yearRates, includeChorobowa = true) {
  const base = Math.round(Number(baseGrosze) || 0);
  if (base <= 0) {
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
  const yr = yearRates || ZUS_RATES[2026];
  const evalDate = evalDateForYear(yr.year || 2026);
  const prefBase = _toInt(_CK.divRoundBigInt(BigInt(yr.minWageGrosze) * 30n, 100n, 'HALF_UP'));
  const duzyBase = _toInt(_CK.divRoundBigInt(BigInt(yr.avgWageGrosze) * 60n, 100n, 'HALF_UP'));
  if (base === prefBase || base === duzyBase) {
    const out = evaluateStatutoryMonth({
      stage: base === prefBase ? 'preferencyjny' : 'duzy_zus',
      includeSickness: Boolean(includeChorobowa)
    }, evalDate);
    return {
      baseGrosze: out.socialBaseGrosze,
      emerytalna: out.emerytalnaGrosze,
      rentowa: out.rentowaGrosze,
      wypadkowa: out.wypadkowaGrosze,
      chorobowa: out.chorobowaGrosze,
      funduszPracy: out.funduszPracyGrosze,
      deductibleSocial: out.deductibleSocialGrosze,
      total: out.socialGrosze
    };
  }
  const emerytalna = pctOfExact(base, CONTRIB_BPS.emerytalna);
  const rentowa = pctOfExact(base, CONTRIB_BPS.rentowa);
  const wypadkowa = pctOfExact(base, CONTRIB_BPS.wypadkowa);
  const chorobowa = includeChorobowa ? pctOfExact(base, CONTRIB_BPS.chorobowa) : 0;
  const funduszPracy = base >= yr.minWageGrosze ? pctOfExact(base, CONTRIB_BPS.funduszPracy) : 0;
  const deductibleSocial = emerytalna + rentowa + wypadkowa + chorobowa;
  return {
    baseGrosze: base,
    emerytalna,
    rentowa,
    wypadkowa,
    chorobowa,
    funduszPracy,
    deductibleSocial,
    total: deductibleSocial + funduszPracy
  };
}

function calcMalyZusPlusBase(annualIncomeGrosze, activeDays, yearRates) {
  const yr = yearRates || ZUS_RATES[2026];
  const days = Math.max(1, Math.min(366, Math.round(Number(activeDays) || 365)));
  const income = clampGrosze(annualIncomeGrosze, 0);
  const out = evaluateStatutoryMonth({
    stage: 'maly_zus_plus',
    mzpPrevIncome: groszeToDecimalString(income),
    mzpPrevDays: String(days)
  }, evalDateForYear(yr.year || 2026));
  return out.mzpBaseGrosze;
}

function calcHealth(taxForm, monthlyRevenueGrosze, monthlyCostGrosze, deductibleSocialGrosze, yearRates) {
  const yr = yearRates || ZUS_RATES[2026];
  const rev = clampGrosze(monthlyRevenueGrosze, 0);
  const cost = clampGrosze(monthlyCostGrosze, 0);
  const dedSoc = Math.max(0, Math.round(Number(deductibleSocialGrosze) || 0));
  if (taxForm === 'ryczalt') {
    const out = evaluateStatutoryMonth({
      stage: 'ulga_na_start',
      taxForm: 'ryczalt',
      monthlyRevenue: groszeToDecimalString(rev),
      monthlyCost: groszeToDecimalString(cost)
    }, evalDateForYear(yr.year || 2026));
    return {
      healthGrosze: out.healthGrosze,
      tier: out.ryczaltTier,
      healthBaseGrosze: out.healthBaseGrosze
    };
  }
  const incomeBase = Math.max(0, rev - cost - dedSoc);
  const bps = taxForm === 'liniowy' ? LINIOWY_HEALTH_BPS : SKALA_HEALTH_BPS;
  const computed = pctOfExact(incomeBase, bps);
  return {
    healthGrosze: Math.max(yr.minHealthGrosze, computed),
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

  const mzpRevStr = groszeToDecimalString(cfg.mzpPrevRevenueGrosze);
  const mzpIncStr = groszeToDecimalString(cfg.mzpPrevIncomeGrosze);
  const mzpDaysStr = String(cfg.mzpPrevDays);
  const revStr = groszeToDecimalString(cfg.monthlyRevenueGrosze);
  const costStr = groszeToDecimalString(cfg.monthlyCostGrosze);

  const mzpCheck = evaluateStatutoryMonth({
    stage: 'maly_zus_plus',
    includeSickness: cfg.includeChorobowa,
    taxForm: cfg.taxForm,
    monthlyRevenue: revStr,
    monthlyCost: costStr,
    mzpEnabled: cfg.mzpEnabled,
    formerEmployer: cfg.formerEmployer,
    mzpPrevRevenue: mzpRevStr,
    mzpPrevIncome: mzpIncStr,
    mzpPrevDays: mzpDaysStr
  }, evalDateForYear(startYear));

  const mzpRevCapGrosze = mzpCheck.mzpRevCapGrosze;
  const mzpEligibleDays = cfg.mzpPrevDays >= 60;
  const mzpEligibleRevenue = cfg.mzpPrevRevenueGrosze <= mzpRevCapGrosze;
  const canMzp = mzpCheck.mzpEligible;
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

    const out = evaluateStatutoryMonth({
      stage,
      includeSickness: cfg.includeChorobowa,
      taxForm: cfg.taxForm,
      monthlyRevenue: revStr,
      monthlyCost: costStr,
      mzpEnabled: cfg.mzpEnabled,
      formerEmployer: cfg.formerEmployer,
      mzpPrevRevenue: mzpRevStr,
      mzpPrevIncome: mzpIncStr,
      mzpPrevDays: mzpDaysStr
    }, evalDateForYear(year));

    const social = {
      baseGrosze: out.socialBaseGrosze,
      emerytalna: out.emerytalnaGrosze,
      rentowa: out.rentowaGrosze,
      wypadkowa: out.wypadkowaGrosze,
      chorobowa: out.chorobowaGrosze,
      funduszPracy: out.funduszPracyGrosze,
      deductibleSocial: out.deductibleSocialGrosze,
      total: out.socialGrosze
    };

    totalForecastGrosze += out.totalGrosze;
    duzyBaselineTotalGrosze += out.baselineTotalGrosze;

    const row = {
      index: i,
      monthNumber: i + 1,
      year,
      month,
      ym,
      isBonusPartial: i === 0 && bonusMonth === 1 && (ulgaMonths > 0 || prefMonths > 0),
      projectedRates: yearRates.projected,
      stage,
      socialBaseGrosze: out.socialBaseGrosze,
      social,
      healthGrosze: out.healthGrosze,
      totalGrosze: out.totalGrosze,
      baselineTotalGrosze: out.baselineTotalGrosze,
      savingGrosze: out.savingTotalGrosze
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
    yr.healthTotalGrosze += out.healthGrosze;
    yr.totalGrosze += out.totalGrosze;
    yr.stages.add(stage);
  }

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
  return _CK.formatCsvCell({ kind: 'text', value: String(value ?? '') });
}

function buildForecastCsv(forecast, headers) {
  const cols = headers || [
    'Month #', 'Year-Month', 'Stage', 'Social Base (PLN)',
    'Emerytalna (PLN)', 'Rentowa (PLN)', 'Wypadkowa (PLN)',
    'Chorobowa (PLN)', 'Fundusz Pracy (PLN)', 'Social Total (PLN)',
    'Zdrowotna (PLN)', 'Total ZUS (PLN)'
  ];
  const rows = [cols.map(h => ({ kind: 'text', value: String(h ?? '') }))];
  for (const m of forecast.months) {
    rows.push([
      { kind: 'validated-number', minor: BigInt(m.monthNumber), digits: 0 },
      { kind: 'text', value: m.ym },
      { kind: 'text', value: m.stage },
      { kind: 'validated-number', minor: BigInt(m.socialBaseGrosze), digits: 2 },
      { kind: 'validated-number', minor: BigInt(m.social.emerytalna), digits: 2 },
      { kind: 'validated-number', minor: BigInt(m.social.rentowa), digits: 2 },
      { kind: 'validated-number', minor: BigInt(m.social.wypadkowa), digits: 2 },
      { kind: 'validated-number', minor: BigInt(m.social.chorobowa), digits: 2 },
      { kind: 'validated-number', minor: BigInt(m.social.funduszPracy), digits: 2 },
      { kind: 'validated-number', minor: BigInt(m.social.total), digits: 2 },
      { kind: 'validated-number', minor: BigInt(m.healthGrosze), digits: 2 },
      { kind: 'validated-number', minor: BigInt(m.totalGrosze), digits: 2 }
    ]);
  }
  return _CK.serializeCsvWithBom(rows);
}

if (typeof module !== 'undefined') {
  module.exports = {
    ENGINE_VERSION,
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
    groszeToDecimalString,
    parsePlnToGrosze,
    formatPln,
    evaluateStatutoryMonth,
    calcSocialFromBase,
    calcMalyZusPlusBase,
    calcHealth,
    normalizeConfig,
    buildLadderForecast,
    escapeCsvCell,
    buildForecastCsv
  };
}
