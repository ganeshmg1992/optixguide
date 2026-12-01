// src/config/rulesConfig.js
// Centralized Configuration, 5 Indian Indices, 16-Strategy Matrix, Exchange Expiry Engine, FY27 Statutory Tax Engine & Mid-Trade Repair Doctor

export const CREATOR_INFO = {
  appName: 'OptixGuide',
  tagline: 'Your 1-Stop Options Strategy & Risk Matrix',
  creator: 'Ganesh MG',
  phoneDisplay: '+91 98807 42489',
  phoneRaw: '919880742489',
  whatsappUrl: 'https://wa.me/919880742489',
  callUrl: 'tel:+919880742489',
  creditLine: 'Generated via OptixGuide by Ganesh MG (+91 98807 42489)',
};

export const INDICES = {
  NIFTY: {
    code: 'NIFTY',
    name: 'NIFTY 50',
    lotSize: 65,
    strikeStep: 50,
    expiryType: 'WEEKLY_MONTHLY',
    expiryWeekday: 2, // Tuesday
    expiryRule: 'Weekly Tue & Monthly',
    nearLegLabel: 'Current Weekly (Tue)',
    farLegLabel: 'Monthly Expiry',
    defaultSpot: 24350,
    defaultEma: 24280,
    baseSpanPerLot: 118000,
    sensibullSymbol: 'NIFTY',
  },
  SENSEX: {
    code: 'SENSEX',
    name: 'BSE SENSEX',
    lotSize: 20,
    strikeStep: 100,
    expiryType: 'WEEKLY_MONTHLY',
    expiryWeekday: 4, // Thursday
    expiryRule: 'Weekly Thu & Monthly',
    nearLegLabel: 'Current Weekly (Thu)',
    farLegLabel: 'Monthly Expiry',
    defaultSpot: 80100,
    defaultEma: 79900,
    baseSpanPerLot: 112000,
    sensibullSymbol: 'SENSEX',
  },
  BANKNIFTY: {
    code: 'BANKNIFTY',
    name: 'NIFTY BANK',
    lotSize: 30,
    strikeStep: 100,
    expiryType: 'MONTHLY_ONLY',
    expiryWeekday: 2, // Last Tuesday of month
    expiryRule: 'Monthly-Only (Auto-Adapted)',
    nearLegLabel: 'Front-Month Expiry',
    farLegLabel: 'Next-Month Expiry',
    defaultSpot: 52100,
    defaultEma: 51950,
    baseSpanPerLot: 132000,
    sensibullSymbol: 'BANKNIFTY',
  },
  FINNIFTY: {
    code: 'FINNIFTY',
    name: 'NIFTY FIN SERVICE',
    lotSize: 60,
    strikeStep: 50,
    expiryType: 'MONTHLY_ONLY',
    expiryWeekday: 2, // Last Tuesday of month
    expiryRule: 'Monthly-Only (Auto-Adapted)',
    nearLegLabel: 'Front-Month Expiry',
    farLegLabel: 'Next-Month Expiry',
    defaultSpot: 24100,
    defaultEma: 24020,
    baseSpanPerLot: 115000,
    sensibullSymbol: 'FINNIFTY',
  },
  MIDCPNIFTY: {
    code: 'MIDCPNIFTY',
    name: 'NIFTY MIDCAP SELECT',
    lotSize: 120,
    strikeStep: 25,
    expiryType: 'MONTHLY_ONLY',
    expiryWeekday: 2, // Last Tuesday of month
    expiryRule: 'Monthly-Only (Auto-Adapted)',
    nearLegLabel: 'Front-Month Expiry',
    farLegLabel: 'Next-Month Expiry',
    defaultSpot: 12650,
    defaultEma: 12600,
    baseSpanPerLot: 108000,
    sensibullSymbol: 'MIDCPNIFTY',
  },
};

export const FRAMEWORK_PRESETS = [
  {
    id: 'BALANCED',
    label: 'OptixGuide Balanced',
    badge: 'All-Weather Core',
    description: 'Blends hedged theta decay & defined-risk directional spreads across regimes.',
    preferredCategories: ['HEDGED_SELLING', 'HEDGED_BUYING'],
    riskBias: 1.0,
  },
  {
    id: 'CONSERVATIVE_INCOME',
    label: 'Conservative Monthly Income',
    badge: 'High Win-Rate',
    description: 'Prioritizes wide-wing Iron Condors, Calendars & Lizards with strict tail protection.',
    preferredCategories: ['HEDGED_SELLING'],
    riskBias: 0.75,
  },
  {
    id: 'EXPIRY_HIGH_VIX',
    label: 'Expiry & High-VIX Specialist',
    badge: 'Gamma & Vega Edge',
    description: 'Captures elevated front-week IV & crush via Iron Flies, Ratios & Reverse Calendars.',
    preferredCategories: ['HEDGED_SELLING'],
    riskBias: 1.1,
  },
  {
    id: 'HEDGED_BUYER',
    label: 'Hedged Option Buyer',
    badge: 'Low Margin / Asymmetric',
    description: 'Low-capital debit spreads, diagonals & backspreads designed for momentum breakouts.',
    preferredCategories: ['HEDGED_BUYING'],
    riskBias: 0.85,
  },
];

export const roundToStrike = (price, step) => Math.round(price / step) * step;

// ============================================================================
// EXCHANGE EXPIRY ENGINE (NSE Tuesday / BSE Thursday + SEBI Monthly-Only Rules)
// ============================================================================

const EXCHANGE_HOLIDAYS_2026 = new Set([
  '2026-01-15', '2026-01-26', '2026-03-03', '2026-03-26',
  '2026-03-31', '2026-04-03', '2026-04-14', '2026-05-01',
  '2026-05-28', '2026-06-26', '2026-09-14', '2026-10-02',
  '2026-10-20', '2026-11-10', '2026-11-24', '2026-12-25',
]);

function toIsoDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function adjustForHoliday(dateObj) {
  const d = new Date(dateObj);
  while (
    d.getDay() === 0 ||
    d.getDay() === 6 ||
    EXCHANGE_HOLIDAYS_2026.has(toIsoDate(d))
  ) {
    d.setDate(d.getDate() - 1);
  }
  return d;
}

function getLastWeekdayOfMonth(year, month, weekday) {
  const lastDay = new Date(year, month + 1, 0);
  const diff = (lastDay.getDay() - weekday + 7) % 7;
  lastDay.setDate(lastDay.getDate() - diff);
  return adjustForHoliday(lastDay);
}

/**
 * Generates active upcoming NSE (Tuesday) & BSE (Thursday) expiries per SEBI rules:
 * - NIFTY (NSE): Weekly every Tuesday + Monthly last Tuesday
 * - SENSEX (BSE): Weekly every Thursday + Monthly last Thursday
 * - BANKNIFTY, FINNIFTY, MIDCPNIFTY (NSE): Monthly only (last Tuesday)
 */
export function getIndexExpiries(symbol = 'NIFTY') {
  const idx = INDICES[symbol] || INDICES.NIFTY;
  const targetDay = idx.expiryWeekday ?? (symbol === 'SENSEX' ? 4 : 2);
  const hasWeekly = idx.expiryType === 'WEEKLY_MONTHLY';

  const nowIst = new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
  );
  const afterClose =
    nowIst.getHours() > 15 ||
    (nowIst.getHours() === 15 && nowIst.getMinutes() >= 30);

  const todayStart = new Date(
    nowIst.getFullYear(),
    nowIst.getMonth(),
    nowIst.getDate()
  );

  const buildEntry = (dateObj, type) => {
    const dte = Math.max(
      0,
      Math.round((dateObj - todayStart) / (1000 * 60 * 60 * 24))
    );
    const dateStr = dateObj.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const shortDate = dateObj.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
    return {
      id: toIsoDate(dateObj),
      dateStr,
      shortDate,
      dte,
      type, // 'Weekly' or 'Monthly'
      label: `${dateStr} (${type} • ${dte} DTE)`,
    };
  };

  const results = [];
  const seen = new Set();

  // 1. Weekly contracts (NIFTY & SENSEX only)
  if (hasWeekly) {
    let cursor = new Date(todayStart);
    const daysUntil = (targetDay - cursor.getDay() + 7) % 7;
    cursor.setDate(cursor.getDate() + daysUntil);

    for (let i = 0; i < 5; i++) {
      const adjusted = adjustForHoliday(cursor);
      const isExpiredToday =
        adjusted.getTime() === todayStart.getTime() && afterClose;
      if (adjusted >= todayStart && !isExpiredToday) {
        const monthLast = getLastWeekdayOfMonth(
          adjusted.getFullYear(),
          adjusted.getMonth(),
          targetDay
        );
        const isMonthly = adjusted.getTime() === monthLast.getTime();
        const entry = buildEntry(adjusted, isMonthly ? 'Monthly' : 'Weekly');
        if (!seen.has(entry.id)) {
          seen.add(entry.id);
          results.push(entry);
        }
      }
      cursor = new Date(cursor);
      cursor.setDate(cursor.getDate() + 7);
    }
  }

  // 2. Monthly contracts (current + next 2 months)
  for (let m = 0; m < 3; m++) {
    const mDate = getLastWeekdayOfMonth(
      todayStart.getFullYear(),
      todayStart.getMonth() + m,
      targetDay
    );
    const isExpiredToday =
      mDate.getTime() === todayStart.getTime() && afterClose;
    if (mDate >= todayStart && !isExpiredToday) {
      const entry = buildEntry(mDate, 'Monthly');
      if (!seen.has(entry.id)) {
        seen.add(entry.id);
        results.push(entry);
      }
    }
  }

  return results.sort((a, b) => a.dte - b.dte);
}

/**
 * Resolves optimal primary & far expiry dates automatically per strategy mechanics,
 * or honors a manual expiry selection from the UI dropdown.
 */
export function resolveStrategyExpiries(
  strategy,
  indexCode = 'NIFTY',
  manualExpiryId = 'AUTO',
  presetId = 'BALANCED'
) {
  const expiries = getIndexExpiries(indexCode);
  if (!expiries.length) {
    return { primary: null, far: null, mode: 'AUTO', allExpiries: [] };
  }

  const isMultiExpiry = Boolean(strategy?.expiryAdaptive);
  const monthlyExpiries = expiries.filter((e) => e.type === 'Monthly');

  // 1. User manually picked an explicit date in dropdown
  if (manualExpiryId && manualExpiryId !== 'AUTO') {
    const chosen = expiries.find((e) => e.id === manualExpiryId) || expiries[0];
    const nextCycle =
      expiries.find((e) => e.dte > chosen.dte) || expiries[expiries.length - 1];
    return {
      primary: chosen,
      far: isMultiExpiry ? nextCycle : chosen,
      mode: 'MANUAL',
      allExpiries: expiries,
    };
  }

  // 2. Automatic strategy-optimal selection
  if (isMultiExpiry) {
    // Calendars & Diagonals pair near weekly/front-month with monthly/next-month
    const near = expiries[0];
    const far =
      monthlyExpiries.find((e) => e.dte > near.dte) ||
      expiries[1] ||
      expiries[0];
    return { primary: near, far, mode: 'AUTO', allExpiries: expiries };
  }

  // Expiry/High-VIX or Iron Fly / Ratio / Batman prefer immediate front expiry (0-7 DTE)
  if (
    presetId === 'EXPIRY_HIGH_VIX' ||
    ['ATM_IRON_FLY', 'BATMAN_STRATEGY', 'DIRECTIONAL_RATIO_1_2'].includes(
      strategy?.id
    )
  ) {
    return {
      primary: expiries[0],
      far: expiries[0],
      mode: 'AUTO',
      allExpiries: expiries,
    };
  }

  // Bi-Weekly Iron Condor prefers 7-15 DTE sweet spot if weekly contracts exist
  if (strategy?.id === 'BIWEEKLY_IRON_CONDOR') {
    const biWeekly =
      expiries.find((e) => e.dte >= 6 && e.dte <= 16) || expiries[0];
    return { primary: biWeekly, far: biWeekly, mode: 'AUTO', allExpiries: expiries };
  }

  // Default for directional & income spreads: active front expiry
  return {
    primary: expiries[0],
    far: monthlyExpiries[0] || expiries[0],
    mode: 'AUTO',
    allExpiries: expiries,
  };
}

/**
- FY27 Indian Options Statutory Charges Calculator (Entry + Default Exit)
- - STT: 0.15% on option sell turnover (FY27 revised rate on sell side)
- - Exchange Txn Charges: ~0.03503% (NSE options average)
- - SEBI Turnover Fee: 0.0001% (₹10 per crore)
- - Stamp Duty: 0.003% on buy side only (Entry buys + Exit buy-backs)
- - Brokerage: ₹20 per executed order (simulated per leg)
- - GST: 18% on (Brokerage + Exchange Txn + SEBI Fee)
 */
export function calculateFY27StatutoryCharges(legs, lotSize, multiplier) {
  let entryBuyValue = 0;
  let entrySellValue = 0;
  let exitBuyValue = 0; // Closing short legs at default 40% residual premium
  let exitSellValue = 0; // Closing long legs at default 75% residual premium
  const orderCount = legs.length * 2; // Entry + Exit

  legs.forEach((leg) => {
    const qty = leg.lots * lotSize * multiplier;
    const turnover = leg.premium * qty;
    if (leg.side === 'BUY') {
      entryBuyValue += turnover;
      exitSellValue += turnover * 0.75;
    } else {
      entrySellValue += turnover;
      exitBuyValue += turnover * 0.4;
    }
  });

  const brokerage = orderCount * 20;

  // Entry Charges
  const entryStt = entrySellValue * 0.0015;
  const entryExch = (entryBuyValue + entrySellValue) * 0.0003503;
  const entrySebi = (entryBuyValue + entrySellValue) * 0.000001;
  const entryStamp = entryBuyValue * 0.00003;
  const entryGst = (brokerage / 2 + entryExch + entrySebi) * 0.18;
  const totalEntryCharges = entryStt + entryExch + entrySebi + entryStamp + entryGst;

  // Exit Charges (Assuming standard square-off before expiry)
  const exitStt = exitSellValue * 0.0015;
  const exitExch = (exitBuyValue + exitSellValue) * 0.0003503;
  const exitSebi = (exitBuyValue + exitSellValue) * 0.000001;
  const exitStamp = exitBuyValue * 0.00003;
  const exitGst = (brokerage / 2 + exitExch + exitSebi) * 0.18;
  const totalExitCharges = exitStt + exitExch + exitSebi + exitStamp + exitGst;

  const totalCharges = totalEntryCharges + totalExitCharges;
  const totalQtyPerUnit = lotSize * multiplier;
  const breakevenTaxDragPts = totalQtyPerUnit > 0 ? totalCharges / totalQtyPerUnit : 0;

  return {
    entryStt: Math.round(entryStt),
    exitStt: Math.round(exitStt),
    totalStt: Math.round(entryStt + exitStt),
    exchangeAndSebi: Math.round(entryExch + exitExch + entrySebi + exitSebi),
    stampDuty: Math.round(entryStamp + exitStamp),
    brokerage: Math.round(brokerage),
    gst: Math.round(entryGst + exitGst),
    totalEntryCharges: Math.round(totalEntryCharges),
    totalExitCharges: Math.round(totalExitCharges),
    totalCharges: Math.round(totalCharges),
    breakevenTaxDragPts: Number(breakevenTaxDragPts.toFixed(2)),
  };
}

/**
- Complete 16-Strategy Matrix (9 Hedged Selling + 7 Hedged Buying)
 */
export const STRATEGIES = [
  // ================= HEDGED SELLING (9) =================
  {
    id: 'ADAPTED_H17',
    code: 'H-17',
    name: 'Adapted H-17 (1x Monthly Buy / 2x Weekly Sell)',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • Ratio Calendar',
    idealRegime: 'Rangebound / Mild Trend • Normal Term Structure • VIX 11–18',
    maxRiskProfile: 'Defined Wing / Calendar Margin',
    winRateEst: '74%',
    greeks: { delta: 'Neutral (±0.05)', theta: '+High', vega: '+Mild Long', gamma: '-Moderate' },
    marginFactor: 0.92,
    expiryAdaptive: true,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const near = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      const far = idx.expiryType === 'MONTHLY_ONLY' ? 'Next-Month' : 'Monthly';
      return [
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 3 * step, expiry: far, premium: Math.round(step * 1.45 * ivScale) },
        { side: 'SELL', lots: 2, type: 'CE', strike: atm + 4 * step, expiry: near, premium: Math.round(step * 0.72 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 3 * step, expiry: far, premium: Math.round(step * 1.5 * ivScale) },
        { side: 'SELL', lots: 2, type: 'PE', strike: atm - 4 * step, expiry: near, premium: Math.round(step * 0.75 * ivScale) },
      ];
    },
    whyPoints: [
      'Front-leg short OTM options decay 2.2x faster than back-month long hedges in calm ADX < 22 markets.',
      'Long back-month OTM options cushion sudden VIX spikes while keeping SPAN margin significantly lower than naked strangles.',
      'Auto-adapts to Front-Month / Next-Month calendar ratio on monthly-only indices like BANKNIFTY & FINNIFTY.',
    ],
    adjustments: [
      'If Spot breaches either short strike by 0.5x strike step, roll the untested short side closer by 2 strikes to collect extra credit.',
      'If VIX spikes > +20% intraday, close 1x of the 2x short legs on the tested side to convert into a 1:1 pure calendar.',
      'Hard Exit if combined net MTM loss hits 1.5% of deployed capital or ADX crosses 28.',
    ],
    traps: 'Vulnerable to explosive 2.5%+ overnight gap beyond the 2x short strikes if front-month IV collapses simultaneously.',
    scoreStrategy: ({ adx, vix, termStructure, eventStatus, preset }) => {
      let s = 68;
      if (adx < 22) s += 16;
      if (vix >= 11 && vix <= 18) s += 10;
      if (termStructure === 'NORMAL') s += 8;
      if (eventStatus === 'PRE_EVENT') s -= 35;
      if (preset === 'CONSERVATIVE_INCOME' || preset === 'BALANCED') s += 6;
      return s;
    },
  },
  {
    id: 'DOUBLE_CALENDAR_45DTE',
    code: 'DC-45',
    name: '45-DTE OTM Strangle Double Calendar',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • Time Decay',
    idealRegime: 'Low ADX (<20) • Low-to-Moderate VIX • Normal Contango Curve',
    maxRiskProfile: 'Capped to Net Debit + Gap Slippage',
    winRateEst: '76%',
    greeks: { delta: 'Neutral (0.00)', theta: '+Steady', vega: '+Long Vega', gamma: '-Low' },
    marginFactor: 0.65,
    expiryAdaptive: true,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const near = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      const far = idx.expiryType === 'MONTHLY_ONLY' ? 'Next-Month' : 'Monthly';
      return [
        { side: 'SELL', lots: 1, type: 'CE', strike: atm + 3 * step, expiry: near, premium: Math.round(step * 0.9 * ivScale) },
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 3 * step, expiry: far, premium: Math.round(step * 1.65 * ivScale) },
        { side: 'SELL', lots: 1, type: 'PE', strike: atm - 3 * step, expiry: near, premium: Math.round(step * 0.95 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 3 * step, expiry: far, premium: Math.round(step * 1.7 * ivScale) },
      ];
    },
    whyPoints: [
      'Captures the steepest horizontal time-decay differential between near-term and far-term expiries.',
      'Positive Vega profile profits if low VIX mean-reverts upward while Spot stays inside the dual tent peaks.',
      'Requires ~35% less margin than a standard Iron Condor with smooth overnight theta accrual.',
    ],
    adjustments: [
      'When Spot touches either short OTM strike, roll the untested calendar pair inward by 2 strike steps.',
      'Book profits early at 25%–35% return on debit deployed; never hold into final expiry afternoon pin risk.',
      'Exit immediately if term structure inverts sharply (front IV > back IV by >3 pts).',
    ],
    traps: 'Suffers if VIX crashes from already depressed levels (<10.5) or if index trends >2% in 48 hours.',
    scoreStrategy: ({ adx, vix, termStructure, eventStatus, preset }) => {
      let s = 64;
      if (adx < 20) s += 18;
      if (vix < 15.5) s += 12;
      if (termStructure === 'NORMAL') s += 10;
      if (eventStatus === 'PRE_EVENT') s -= 30;
      if (preset === 'CONSERVATIVE_INCOME') s += 8;
      return s;
    },
  },
  {
    id: 'BATMAN_STRATEGY',
    code: 'BTM-121',
    name: 'Batman Strategy (1x ATM Buy / 2x OTM Sell / 1x Wing Buy)',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • Dual-Peak Tent',
    idealRegime: 'Mild Range / Gentle Drift • Elevated VIX (14–19)',
    maxRiskProfile: 'Strictly Capped Beyond Outer Wings',
    winRateEst: '71%',
    greeks: { delta: 'Neutral (±0.03)', theta: '+Strong', vega: '-Short Vega', gamma: '-Moderate' },
    marginFactor: 0.78,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.8, vix / 14);
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 1 * step, expiry: exp, premium: Math.round(step * 1.9 * ivScale) },
        { side: 'SELL', lots: 2, type: 'CE', strike: atm + 3 * step, expiry: exp, premium: Math.round(step * 1.05 * ivScale) },
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 6 * step, expiry: exp, premium: Math.round(step * 0.35 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 1 * step, expiry: exp, premium: Math.round(step * 1.95 * ivScale) },
        { side: 'SELL', lots: 2, type: 'PE', strike: atm - 3 * step, expiry: exp, premium: Math.round(step * 1.1 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 6 * step, expiry: exp, premium: Math.round(step * 0.38 * ivScale) },
      ];
    },
    whyPoints: [
      'Creates twin profit peaks around ±3 strike steps where 2x short options decay rapidly while 1x inner long hedges protect against small moves.',
      'Outer 1x wings cap tail risk completely, eliminating naked gap exposure.',
      'Excels when VIX is slightly elevated (14–19) and poised to cool off post-consolidation.',
    ],
    adjustments: [
      'If Spot pins dead-center at ATM with 2 days left, close the inner ATM longs to harvest residual value and convert into an Iron Condor.',
      'If Spot pushes past the 2x short strike, roll the untested 4-leg side up/down by 2 strikes to recenter the tent.',
      'Exit if Spot breaches the 5th strike step before expiry day.',
    ],
    traps: 'Dead-flat ATM expiry leaves a shallow center valley; requires active booking if index fails to move at all.',
    scoreStrategy: ({ adx, vix, termStructure, eventStatus, preset }) => {
      let s = 62;
      if (adx >= 16 && adx <= 25) s += 14;
      if (vix >= 14 && vix <= 19.5) s += 16;
      if (termStructure === 'INVERTED') s += 6;
      if (eventStatus === 'POST_EVENT') s += 10;
      if (preset === 'EXPIRY_HIGH_VIX') s += 10;
      return s;
    },
  },
  {
    id: 'BIWEEKLY_IRON_CONDOR',
    code: 'IC-BW',
    name: 'Bi-Weekly Iron Condor (Defined-Risk Core)',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • Non-Directional',
    idealRegime: 'Sideways Consolidation • ADX < 22 • Normal IV',
    maxRiskProfile: 'Strictly Capped (Spread Width - Net Credit)',
    winRateEst: '78%',
    greeks: { delta: 'Neutral (0.00)', theta: '+Consistent', vega: '-Short Vega', gamma: '-Low' },
    marginFactor: 0.52,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'SELL', lots: 1, type: 'CE', strike: atm + 3 * step, expiry: exp, premium: Math.round(step * 1.05 * ivScale) },
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 6 * step, expiry: exp, premium: Math.round(step * 0.35 * ivScale) },
        { side: 'SELL', lots: 1, type: 'PE', strike: atm - 3 * step, expiry: exp, premium: Math.round(step * 1.1 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 6 * step, expiry: exp, premium: Math.round(step * 0.38 * ivScale) },
      ];
    },
    whyPoints: [
      'Highest structural probability of profit (~78%) when ADX < 22 signals absence of directional trend.',
      'Lowest SPAN + Exposure margin among multi-leg selling structures thanks to symmetrical protective wings.',
      'Wide 6-strike profit zone absorbs routine 1% intraday swings without triggering panic adjustments.',
    ],
    adjustments: [
      'Follow the 1:2 Rule: when the untested spread decays to 25% of its initial value, roll it closer by 2 strikes to lock in risk-free credit.',
      'Never widen the losing spread; instead, invert the untested side into an Iron Fly if the short strike is breached.',
      'Close entire structure at 60% max profit or 1.2x net credit stop-loss.',
    ],
    traps: 'Slow theta accrual in the first 40% of duration when VIX is very low (<11); avoid chasing tiny credits.',
    scoreStrategy: ({ adx, vix, termStructure, eventStatus, preset }) => {
      let s = 72;
      if (adx < 21) s += 18;
      if (vix >= 11.5 && vix <= 17.5) s += 10;
      if (eventStatus === 'CLEAN') s += 6;
      if (eventStatus === 'PRE_EVENT') s -= 32;
      if (preset === 'CONSERVATIVE_INCOME' || preset === 'BALANCED') s += 8;
      return s;
    },
  },
  {
    id: 'ATM_IRON_FLY',
    code: 'IF-ATM',
    name: 'ATM Iron Fly (IV Crush & Expiry Harvester)',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • High Theta / IV Crush',
    idealRegime: 'Post-Event IV Crush • High VIX (15–19.5) • Pinning Action',
    maxRiskProfile: 'Capped to Wing Width - Large Net Credit',
    winRateEst: '66%',
    greeks: { delta: 'Neutral (0.00)', theta: '+Maximum', vega: '-High Short Vega', gamma: '-High' },
    marginFactor: 0.56,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.85, vix / 14);
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'SELL', lots: 1, type: 'CE', strike: atm, expiry: exp, premium: Math.round(step * 2.55 * ivScale) },
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 4 * step, expiry: exp, premium: Math.round(step * 0.72 * ivScale) },
        { side: 'SELL', lots: 1, type: 'PE', strike: atm, expiry: exp, premium: Math.round(step * 2.6 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 4 * step, expiry: exp, premium: Math.round(step * 0.75 * ivScale) },
      ];
    },
    whyPoints: [
      'Collects maximum upfront credit right at the ATM straddle peak while capping tail risk with 4-strike wings.',
      'Ideal immediately after major RBI/Fed/earnings announcements (`Post-Event`) when front-month IV crushes rapidly.',
      'High credit-to-margin ratio produces strong ROI within 24–48 hours if Spot hovers near the strike.',
    ],
    adjustments: [
      'If Spot moves >1.5 strike steps away from ATM, roll the untested wing inward by 2 strikes to reduce max loss.',
      'Target 35%–45% of max credit as profit target; do not hold through final 90 minutes of expiry due to gamma risk.',
      'Hard Stop-Loss if Spot breaches either breakeven line.',
    ],
    traps: 'High negative Gamma near expiry means sudden 1.2% trend breakouts can rapidly erase accrued theta.',
    scoreStrategy: ({ adx, vix, termStructure, eventStatus, preset }) => {
      let s = 60;
      if (vix >= 14.5 && vix <= 19.5) s += 18;
      if (eventStatus === 'POST_EVENT') s += 20;
      if (termStructure === 'INVERTED') s += 10;
      if (adx > 25) s -= 15;
      if (preset === 'EXPIRY_HIGH_VIX') s += 12;
      return s;
    },
  },
  {
    id: 'JADE_LIZARD',
    code: 'JL-UP',
    name: 'Jade Lizard (Zero Upside Risk)',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • Bullish-Neutral',
    idealRegime: 'Spot > 20 EMA • Moderate-to-High VIX • Bullish Drift',
    maxRiskProfile: 'Zero Upside Risk • Downside Bull Put Spread',
    winRateEst: '75%',
    greeks: { delta: '+Bullish (+0.22)', theta: '+Strong', vega: '-Short Vega', gamma: '-Moderate' },
    marginFactor: 0.88,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.85, vix / 14);
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'SELL', lots: 1, type: 'PE', strike: atm - 2 * step, expiry: exp, premium: Math.round(step * 1.45 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 5 * step, expiry: exp, premium: Math.round(step * 0.55 * ivScale) },
        { side: 'SELL', lots: 1, type: 'CE', strike: atm + 3 * step, expiry: exp, premium: Math.round(step * 1.05 * ivScale) },
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 5 * step, expiry: exp, premium: Math.round(step * 0.45 * ivScale) },
      ];
    },
    whyPoints: [
      'Total net credit collected exceeds the call spread width, eliminating upside breakout loss completely.',
      'Aligned with bullish structure (Spot trading above 20-day EMA) while harvesting rich put skew.',
      'Protective far-OTM call wing keeps SPAN margin compliant with SEBI hedged-margin rules.',
    ],
    adjustments: [
      'If Spot rallies aggressively through the short Call, let the upside expire harmlessly or roll the Bull Put spread up to lock gains.',
      'If Spot drops below 20 EMA and tests the short Put, roll the Call spread down into an ATM Iron Fly.',
      'Exit if Spot closes below the long Put wing.',
    ],
    traps: 'Sharp downside gap risk if market reverses below 20 EMA on negative macro news.',
    scoreStrategy: ({ spot, ema, adx, vix, eventStatus, preset }) => {
      let s = 62;
      if (spot >= ema) s += 18;
      if (vix >= 13.5 && vix <= 19.5) s += 14;
      if (adx >= 15 && adx <= 26) s += 8;
      if (eventStatus === 'PRE_EVENT') s -= 25;
      if (preset === 'BALANCED' || preset === 'EXPIRY_HIGH_VIX') s += 6;
      return s;
    },
  },
  {
    id: 'REVERSE_JADE_LIZARD',
    code: 'RJL-DN',
    name: 'Reverse Jade Lizard (Zero Crash Risk)',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • Bearish-Neutral',
    idealRegime: 'Spot < 20 EMA • Elevated VIX • Heavy Overhead Resistance',
    maxRiskProfile: 'Zero Downside Crash Risk • Capped Upside',
    winRateEst: '73%',
    greeks: { delta: '-Bearish (-0.22)', theta: '+Strong', vega: '-Short Vega', gamma: '-Moderate' },
    marginFactor: 0.88,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.85, vix / 14);
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'SELL', lots: 1, type: 'CE', strike: atm + 2 * step, expiry: exp, premium: Math.round(step * 1.45 * ivScale) },
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 5 * step, expiry: exp, premium: Math.round(step * 0.55 * ivScale) },
        { side: 'SELL', lots: 1, type: 'PE', strike: atm - 3 * step, expiry: exp, premium: Math.round(step * 1.05 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 5 * step, expiry: exp, premium: Math.round(step * 0.45 * ivScale) },
      ];
    },
    whyPoints: [
      'Protects against sudden market crashes—if the index plunges, total net credit still exceeds the put spread width.',
      'Tailored for weak breadth when Spot trades below the 1D 20 EMA.',
      'Monetizes inflated put IV skew while maintaining a defined-risk upper wing.',
    ],
    adjustments: [
      'On sharp sell-offs, roll the short Call spread lower to lock in guaranteed profit.',
      'On short-covering rallies above 20 EMA, roll the Put spread up to convert into an Iron Fly.',
      'Stop-loss if Spot closes decisively above the upper long Call strike.',
    ],
    traps: 'Vulnerable to violent V-shaped short-covering rallies if oversold sentiment snaps upward.',
    scoreStrategy: ({ spot, ema, adx, vix, eventStatus, preset }) => {
      let s = 60;
      if (spot < ema) s += 20;
      if (vix >= 14 && vix <= 19.5) s += 14;
      if (adx >= 16 && adx <= 27) s += 8;
      if (eventStatus === 'PRE_EVENT') s -= 25;
      if (preset === 'BALANCED' || preset === 'EXPIRY_HIGH_VIX') s += 6;
      return s;
    },
  },
  {
    id: 'DIRECTIONAL_RATIO_1_2',
    code: 'RAT-12',
    name: '1:2 Directional Ratio Spread (With Tail Wing)',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • Trend-Aligned Income',
    idealRegime: 'Mild Trend (ADX 18–26) • High Skew • Controlled Drift',
    maxRiskProfile: 'Capped Beyond Far Wing',
    winRateEst: '72%',
    greeks: { delta: 'Trend-Aligned (±0.15)', theta: '+Strong', vega: '-Short Vega', gamma: '-Moderate' },
    marginFactor: 0.95,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.8, vix / 14);
      const isBull = spot >= ema;
      const type = isBull ? 'CE' : 'PE';
      const dir = isBull ? 1 : -1;
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'BUY', lots: 1, type, strike: atm + dir * 1 * step, expiry: exp, premium: Math.round(step * 1.85 * ivScale) },
        { side: 'SELL', lots: 2, type, strike: atm + dir * 3 * step, expiry: exp, premium: Math.round(step * 1.05 * ivScale) },
        { side: 'BUY', lots: 1, type, strike: atm + dir * 6 * step, expiry: exp, premium: Math.round(step * 0.32 * ivScale) },
      ];
    },
    whyPoints: [
      'Auto-aligns with 1D 20 EMA trend (Call Ratio if Spot >= 20 EMA; Put Ratio if Spot < 20 EMA) for zero risk on the opposite side.',
      'Sweet-spot peak at +3 strike steps yields both directional intrinsic gain and double theta decay.',
      'Includes a 1x far-OTM tail wing so SPAN margin stays controlled without uncapped tail exposure.',
    ],
    adjustments: [
      'If Spot stalls right at the 2x short strike, book 70% of max profit immediately.',
      'If Spot accelerates past the 2x short strike, sell an opposite-side OTM credit spread to finance the squeeze.',
      'Hard exit if Spot crosses the 4.5x strike mark.',
    ],
    traps: 'Runaway breakout >2.5% in the trend direction compresses profits back toward the tail wing floor.',
    scoreStrategy: ({ adx, vix, eventStatus, preset }) => {
      let s = 61;
      if (adx >= 18 && adx <= 26) s += 16;
      if (vix >= 13 && vix <= 19) s += 12;
      if (eventStatus === 'CLEAN') s += 6;
      if (preset === 'EXPIRY_HIGH_VIX' || preset === 'BALANCED') s += 8;
      return s;
    },
  },
  {
    id: 'H12_VERTICAL_CREDIT',
    code: 'H-12',
    name: 'H-12 Vertical Credit Spread (Bull Put / Bear Call)',
    category: 'HEDGED_SELLING',
    categoryLabel: 'Hedged Selling • Clean Directional',
    idealRegime: 'Clear EMA Trend • ADX 18–28 • Moderate VIX',
    maxRiskProfile: 'Strictly Capped (3-Strike Spread - Credit)',
    winRateEst: '74%',
    greeks: { delta: 'Trend-Aligned (±0.28)', theta: '+Positive', vega: '-Short Vega', gamma: '-Low' },
    marginFactor: 0.48,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.8, vix / 14);
      const isBull = spot >= ema;
      const type = isBull ? 'PE' : 'CE';
      const dir = isBull ? -1 : 1;
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'SELL', lots: 1, type, strike: atm + dir * 2 * step, expiry: exp, premium: Math.round(step * 1.25 * ivScale) },
        { side: 'BUY', lots: 1, type, strike: atm + dir * 5 * step, expiry: exp, premium: Math.round(step * 0.45 * ivScale) },
      ];
    },
    whyPoints: [
      'Simple 2-leg execution with ultra-low statutory brokerage/STT footprint and ~50% lower margin than Iron Condors.',
      'Rides the institutional 20 EMA trend while benefiting from daily time decay even if Spot moves sideways.',
      'Ideal foundation strategy for Beginner & Intermediate disciplined systematic traders.',
    ],
    adjustments: [
      'If Spot pulls back to touch the 20 EMA, hold firm as long as the short strike holds on a closing basis.',
      'If short strike is breached, roll out to the next expiry for a net credit or close at 1.5x credit stop-loss.',
      'Trail stop-loss to breakeven once 50% of max profit is achieved.',
    ],
    traps: 'Trend reversal across the 20 EMA turns theta against you; never average down into a broken trend.',
    scoreStrategy: ({ adx, vix, eventStatus, preset }) => {
      let s = 67;
      if (adx >= 17 && adx <= 28) s += 16;
      if (vix >= 11.5 && vix <= 18.5) s += 10;
      if (eventStatus !== 'PRE_EVENT') s += 6;
      if (preset === 'CONSERVATIVE_INCOME' || preset === 'BALANCED') s += 8;
      return s;
    },
  },

  // ================= HEDGED BUYING (7) =================
  {
    id: 'CLASSIC_ATM_DOUBLE_CALENDAR',
    code: 'CAL-ATM',
    name: 'Classic ATM Calendar / Double-Calendar (Net Debit)',
    category: 'HEDGED_BUYING',
    categoryLabel: 'Hedged Buying • Low-VIX Volatility Play',
    idealRegime: 'Low VIX (<13.5) • ADX < 20 • Normal Term Structure',
    maxRiskProfile: 'Strictly Limited to Net Debit Paid',
    winRateEst: '65%',
    greeks: { delta: 'Neutral (0.00)', theta: '+Positive Net', vega: '+Strong Long Vega', gamma: '-Moderate' },
    marginFactor: 0.42,
    expiryAdaptive: true,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const near = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      const far = idx.expiryType === 'MONTHLY_ONLY' ? 'Next-Month' : 'Monthly';
      return [
        { side: 'SELL', lots: 1, type: 'CE', strike: atm + step, expiry: near, premium: Math.round(step * 1.65 * ivScale) },
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + step, expiry: far, premium: Math.round(step * 2.55 * ivScale) },
        { side: 'SELL', lots: 1, type: 'PE', strike: atm - step, expiry: near, premium: Math.round(step * 1.7 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - step, expiry: far, premium: Math.round(step * 2.6 * ivScale) },
      ];
    },
    whyPoints: [
      'Best deployed when India VIX is compressed (<13.5)—acts as a cheap long-volatility vehicle subsidized by front-week theta.',
      'Requires a fraction of option-selling margin while generating positive daily theta inside the ATM zone.',
      'Automatically pairs Front-Month vs Next-Month expiries on BANKNIFTY, FINNIFTY & MIDCPNIFTY.',
    ],
    adjustments: [
      'If Spot drifts 2 strikes away, close the profitable side and roll the tested calendar to the new ATM.',
      'Target 25%–30% ROI on debit paid; exit 24 hours before the near leg expires.',
      'Cut loss if debit value erodes by 35%.',
    ],
    traps: 'Inverted term structure (front IV much higher than back IV) inflates entry debit and causes IV-crush drag.',
    scoreStrategy: ({ adx, vix, termStructure, preset }) => {
      let s = 58;
      if (vix < 13.8) s += 20;
      if (adx < 21) s += 14;
      if (termStructure === 'NORMAL') s += 12;
      if (preset === 'HEDGED_BUYER') s += 14;
      return s;
    },
  },
  {
    id: 'DIRECTIONAL_DIAGONAL_CALENDAR',
    code: 'DIAG-PMCC',
    name: 'Bullish & Bearish Diagonal Calendar (PMCC / PMCP)',
    category: 'HEDGED_BUYING',
    categoryLabel: 'Hedged Buying • Directional + Income',
    idealRegime: 'Trending EMA • Low-to-Moderate VIX • ADX 20–29',
    maxRiskProfile: 'Capped to Net Debit Paid',
    winRateEst: '67%',
    greeks: { delta: 'Directional (±0.35)', theta: '+Mild Positive', vega: '+Long Vega', gamma: 'Neutral' },
    marginFactor: 0.45,
    expiryAdaptive: true,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const isBull = spot >= ema;
      const type = isBull ? 'CE' : 'PE';
      const dir = isBull ? 1 : -1;
      const near = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      const far = idx.expiryType === 'MONTHLY_ONLY' ? 'Next-Month' : 'Monthly';
      return [
        { side: 'BUY', lots: 1, type, strike: atm - dir * 2 * step, expiry: far, premium: Math.round(step * 3.85 * ivScale) },
        { side: 'SELL', lots: 1, type, strike: atm + dir * 2 * step, expiry: near, premium: Math.round(step * 1.25 * ivScale) },
      ];
    },
    whyPoints: [
      'Deep ITM back-month option acts as a stock/futures surrogate while weekly OTM short calls/puts finance time decay.',
      'Auto-switches between Bullish Diagonal (Spot >= 20 EMA) and Bearish Diagonal (Spot < 20 EMA).',
      'Eliminates overnight theta bleed that hurts naked option buyers.',
    ],
    adjustments: [
      'If near-term short option expires worthless, sell the next week OTM leg to lower cost basis further.',
      'If Spot surges past the short strike, roll the short strike up and out for an additional credit.',
      'Exit if Spot breaks back across the 20 EMA on daily close.',
    ],
    traps: 'Do not sell the short leg closer than the net debit paid, or a sudden gap could lock in a small debit loss.',
    scoreStrategy: ({ adx, vix, termStructure, preset }) => {
      let s = 60;
      if (adx >= 19 && adx <= 29) s += 16;
      if (vix < 16) s += 12;
      if (termStructure === 'NORMAL') s += 8;
      if (preset === 'HEDGED_BUYER') s += 16;
      return s;
    },
  },
  {
    id: 'BULL_CALL_DEBIT_SPREAD',
    code: 'BCDS',
    name: 'Bull Call Debit Spread (Defined Upside Momentum)',
    category: 'HEDGED_BUYING',
    categoryLabel: 'Hedged Buying • Bullish Momentum',
    idealRegime: 'Spot > 20 EMA • Rising ADX (20–30) • Clean Upside Trend',
    maxRiskProfile: 'Strictly Capped to Net Debit',
    winRateEst: '62%',
    greeks: { delta: '+Bullish (+0.32)', theta: '-Low Controlled', vega: '+Mild Long', gamma: '+Positive' },
    marginFactor: 0.35,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'BUY', lots: 1, type: 'CE', strike: atm, expiry: exp, premium: Math.round(step * 2.45 * ivScale) },
        { side: 'SELL', lots: 1, type: 'CE', strike: atm + 3 * step, expiry: exp, premium: Math.round(step * 1.05 * ivScale) },
      ];
    },
    whyPoints: [
      'Cuts ATM call cost by ~42% via the OTM short call, neutralizing IV-crush risk while keeping 1:1.2+ reward-to-risk.',
      'Requires minimal capital (~₹6,000–₹10,000 per lot) with zero margin call risk.',
      'Directly captures momentum continuation when Spot holds firmly above 1D 20 EMA.',
    ],
    adjustments: [
      'Book 75% of max spread value if Spot reaches the upper short Call strike early.',
      'Convert into a Bull Call Butterfly by selling another OTM spread if momentum stalls.',
      'Cut loss at 45% of debit paid if Spot closes below 20 EMA.',
    ],
    traps: 'Buying spreads when VIX is >18 overpays for the ATM leg; best entered when VIX < 16.',
    scoreStrategy: ({ spot, ema, adx, vix, preset }) => {
      let s = 54;
      if (spot > ema) s += 20;
      if (adx >= 20 && adx <= 30) s += 16;
      if (vix < 16.5) s += 8;
      if (preset === 'HEDGED_BUYER') s += 16;
      return s;
    },
  },
  {
    id: 'BEAR_PUT_DEBIT_SPREAD',
    code: 'BPDS',
    name: 'Bear Put Debit Spread (Defined Downside Breakdown)',
    category: 'HEDGED_BUYING',
    categoryLabel: 'Hedged Buying • Bearish Breakdown',
    idealRegime: 'Spot < 20 EMA • Rising ADX (20–30) • Breakdown Regime',
    maxRiskProfile: 'Strictly Capped to Net Debit',
    winRateEst: '62%',
    greeks: { delta: '-Bearish (-0.32)', theta: '-Low Controlled', vega: '+Mild Long', gamma: '+Positive' },
    marginFactor: 0.35,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'BUY', lots: 1, type: 'PE', strike: atm, expiry: exp, premium: Math.round(step * 2.5 * ivScale) },
        { side: 'SELL', lots: 1, type: 'PE', strike: atm - 3 * step, expiry: exp, premium: Math.round(step * 1.1 * ivScale) },
      ];
    },
    whyPoints: [
      'Monetizes downward breakdowns below 20 EMA while selling expensive OTM put skew to offset theta decay.',
      'Defined risk avoids getting wiped out by sudden RBI/institutional short-covering bounces.',
      'Low capital footprint preserves 85%+ free cash buffer in volatile markets.',
    ],
    adjustments: [
      'Lock in profits at 70%–80% of max spread width on sharp red days before put IV reverts.',
      'If Spot reclaims 20 EMA on a 1H closing basis, exit immediately at ~40% debit stop.',
      'Roll short put lower only if trend strength ADX exceeds 28.',
    ],
    traps: 'Holding through panic bottoms when VIX spikes >20 often sees violent bounce-backs.',
    scoreStrategy: ({ spot, ema, adx, vix, preset }) => {
      let s = 54;
      if (spot < ema) s += 22;
      if (adx >= 20 && adx <= 30) s += 16;
      if (vix < 18) s += 6;
      if (preset === 'HEDGED_BUYER') s += 16;
      return s;
    },
  },
  {
    id: 'RATIO_BACKSPREAD_1_2',
    code: 'RB-12',
    name: '1:2 Ratio Backspread (Explosive Breakout Convexity)',
    category: 'HEDGED_BUYING',
    categoryLabel: 'Hedged Buying • Gamma / Vega Breakout',
    idealRegime: 'High ADX (>24) or Coiled Low VIX Breakout • Post-Compression',
    maxRiskProfile: 'Capped at Short-to-Long Strike Valley',
    winRateEst: '54%',
    greeks: { delta: 'Convex Trend (±0.38)', theta: '-Moderate', vega: '+High Long Vega', gamma: '+High Positive' },
    marginFactor: 0.62,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const isBull = spot >= ema;
      const type = isBull ? 'CE' : 'PE';
      const dir = isBull ? 1 : -1;
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'SELL', lots: 1, type, strike: atm, expiry: exp, premium: Math.round(step * 2.45 * ivScale) },
        { side: 'BUY', lots: 2, type, strike: atm + dir * 2 * step, expiry: exp, premium: Math.round(step * 1.35 * ivScale) },
      ];
    },
    whyPoints: [
      'Delivers unlimited convex upside/downside gamma acceleration during strong ADX > 24 trend breakouts.',
      'Finances 2x OTM options by selling 1x ATM option, keeping net entry cost near zero or tiny debit.',
      'Benefits simultaneously from directional delta expansion and rising VIX.',
    ],
    adjustments: [
      'Never hold in the "valley of death" (right at the 2x long strike) inside the final 36 hours of expiry.',
      'If Spot moves opposite to the trend, the short ATM option decays to zero, leaving minimal or zero loss.',
      'Scale out 1x long leg on a 1.8%+ breakout move to lock in free runners.',
    ],
    traps: 'Slow, grinding moves that stop exactly at the 2x long strike cause maximum valley loss.',
    scoreStrategy: ({ adx, vix, preset }) => {
      let s = 52;
      if (adx >= 24) s += 24;
      if (vix < 14.5) s += 12;
      if (preset === 'HEDGED_BUYER') s += 18;
      return s;
    },
  },
  {
    id: 'BROKEN_WING_BUTTERFLY',
    code: 'BWB-0R',
    name: 'Broken Wing Butterfly (Zero-Risk One-Side Asymmetric)',
    category: 'HEDGED_BUYING',
    categoryLabel: 'Hedged Buying • Asymmetric Zero-Tail',
    idealRegime: 'Directional Bias + Target Zone • Elevated Skew',
    maxRiskProfile: 'Zero Risk on Non-Target Side • Capped Far Side',
    winRateEst: '68%',
    greeks: { delta: 'Mild Directional (±0.14)', theta: '+Positive Near Pin', vega: '-Mild Short', gamma: 'Mixed' },
    marginFactor: 0.55,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.8, vix / 14);
      const isBull = spot >= ema;
      const type = isBull ? 'CE' : 'PE';
      const dir = isBull ? 1 : -1;
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'BUY', lots: 1, type, strike: atm + dir * 1 * step, expiry: exp, premium: Math.round(step * 1.95 * ivScale) },
        { side: 'SELL', lots: 2, type, strike: atm + dir * 3 * step, expiry: exp, premium: Math.round(step * 1.05 * ivScale) },
        { side: 'BUY', lots: 1, type, strike: atm + dir * 6 * step, expiry: exp, premium: Math.round(step * 0.32 * ivScale) },
      ];
    },
    whyPoints: [
      'Entered for near-zero debit or small net credit—meaning zero loss if the market reverses against your bias.',
      'Creates a high-yield profit tent right at the 20 EMA swing target (+3 strike steps).',
      'Requires ~45% less margin than a Jade Lizard while offering similar asymmetric protection.',
    ],
    adjustments: [
      'Take profit when Spot enters the ±1 strike zone around the 2x body strike.',
      'If Spot overshoots past the 4th strike, close immediately before entering the wider skip-strike risk zone.',
      'No adjustment needed if market drops/rallies away from the structure.',
    ],
    traps: 'Skip-strike wider upper/lower wing creates larger loss only if Spot blows straight through the target zone.',
    scoreStrategy: ({ adx, vix, preset }) => {
      let s = 58;
      if (adx >= 16 && adx <= 25) s += 14;
      if (vix >= 13 && vix <= 18.5) s += 10;
      if (preset === 'HEDGED_BUYER' || preset === 'BALANCED') s += 12;
      return s;
    },
  },
  {
    id: 'PRE_EVENT_LONG_STRANGLE',
    code: 'STRG-EVT',
    name: 'Pre-Event Long Strangle (Gamma Event Catalyst)',
    category: 'HEDGED_BUYING',
    categoryLabel: 'Hedged Buying • Event Catalyst',
    idealRegime: 'Pre-Event (RBI / Budget / Fed) • Compressed VIX (<14)',
    maxRiskProfile: 'Strictly Capped to Combined Debit Paid',
    winRateEst: '48%',
    greeks: { delta: 'Neutral (0.00)', theta: '-High Decay', vega: '+Max Long Vega', gamma: '+Max Positive' },
    marginFactor: 0.32,
    expiryAdaptive: false,
    buildLegs: (idx, spot, ema, vix) => {
      const atm = roundToStrike(spot, idx.strikeStep);
      const step = idx.strikeStep;
      const ivScale = Math.max(0.75, vix / 14);
      const exp = idx.expiryType === 'MONTHLY_ONLY' ? 'Front-Month' : 'Weekly';
      return [
        { side: 'BUY', lots: 1, type: 'CE', strike: atm + 2 * step, expiry: exp, premium: Math.round(step * 1.35 * ivScale) },
        { side: 'BUY', lots: 1, type: 'PE', strike: atm - 2 * step, expiry: exp, premium: Math.round(step * 1.4 * ivScale) },
      ];
    },
    whyPoints: [
      'Captures pre-event IV expansion AND gap breakouts without needing to guess direction.',
      'Strictly defined maximum loss with zero gap-risk margin shock.',
      'Must be exited BEFORE or immediately upon event announcement to avoid post-event IV crush.',
    ],
    adjustments: [
      'Sell the winning leg into the initial event spike and trail a strict stop on the runner.',
      'Never hold both legs overnight after the event outcome is public.',
      'Exit at 40% combined debit stop-loss if pre-event IV fails to expand.',
    ],
    traps: 'Holding through post-event IV crush destroys 50%+ of option value even on a 1% index move.',
    scoreStrategy: ({ vix, eventStatus, preset }) => {
      let s = 42;
      if (eventStatus === 'PRE_EVENT' && vix < 16) s += 38;
      if (vix < 12.5) s += 14;
      if (eventStatus === 'POST_EVENT') s -= 30;
      if (preset === 'HEDGED_BUYER') s += 14;
      return s;
    },
  },
];

/**
- Evaluate Strategy Financial Metrics, Payoff Curve, Resolved Expiries & Margin Buffer
 */
export function evaluateStrategyMetrics(
  strategy,
  indexObj,
  market,
  account,
  multiplier = 1,
  manualExpiryId = 'AUTO',
  presetId = 'BALANCED'
) {
  const { spot, ema, vix } = market;
  const { capital } = account;
  const rawLegs = strategy.buildLegs(indexObj, spot, ema, vix);
  const resolvedExpiries = resolveStrategyExpiries(
    strategy,
    indexObj.code,
    manualExpiryId,
    presetId
  );

  // Stamp concrete exchange expiry dates & DTE onto each leg
  const legs = rawLegs.map((leg) => {
    const isFarLeg = leg.expiry === 'Monthly' || leg.expiry === 'Next-Month';
    const targetExp = isFarLeg ? resolvedExpiries.far : resolvedExpiries.primary;
    return {
      ...leg,
      expiryCategory: leg.expiry,
      expiry: targetExp ? `${targetExp.shortDate} (${targetExp.type})` : leg.expiry,
      expiryDateStr: targetExp?.dateStr || leg.expiry,
      expiryId: targetExp?.id || '',
      dte: targetExp?.dte ?? null,
    };
  });

  const lotSize = indexObj.lotSize;

  let netPointsPerUnit = 0; // + = Net Credit, - = Net Debit
  legs.forEach((leg) => {
    const sign = leg.side === 'SELL' ? 1 : -1;
    netPointsPerUnit += sign * leg.premium * leg.lots;
  });

  const netCashflow = Math.round(netPointsPerUnit * lotSize * multiplier);
  const isCredit = netCashflow >= 0;

  // Realistic SPAN + Exposure Margin
  const rawMargin = Math.round(indexObj.baseSpanPerLot * strategy.marginFactor * multiplier);
  const debitOutlay = isCredit ? 0 : Math.abs(netCashflow);
  const spanExposureMargin = isCredit ? rawMargin : Math.max(Math.round(rawMargin * 0.45), debitOutlay);
  const totalFundsRequired = isCredit ? spanExposureMargin : spanExposureMargin + debitOutlay;
  const remainingFreeBuffer = capital - totalFundsRequired;

  // FY27 Statutory Taxes (Entry + Default Exit)
  const taxes = calculateFY27StatutoryCharges(legs, lotSize, multiplier);

  // Payoff evaluator at any simulated spot price
  const calcPnlAtSpot = (simSpot) => {
    let totalPts = 0;
    legs.forEach((leg) => {
      const intrinsic =
        leg.type === 'CE' ? Math.max(0, simSpot - leg.strike) : Math.max(0, leg.strike - simSpot);
      if (leg.side === 'BUY') {
        totalPts += (intrinsic - leg.premium) * leg.lots;
      } else {
        totalPts += (leg.premium - intrinsic) * leg.lots;
      }
    });
    return Math.round(totalPts * lotSize * multiplier - taxes.totalCharges);
  };

  // Scan -1200 to +1200 pts around spot to compute Max Profit, Max Loss, and Tax-Adjusted Breakevens
  let maxProfit = -Infinity;
  let maxLoss = Infinity;
  const scanStep = Math.max(10, Math.round(indexObj.strikeStep / 2));
  const points = [];
  for (let delta = -1200; delta <= 1200; delta += scanStep) {
    const s = spot + delta;
    const pnl = calcPnlAtSpot(s);
    if (pnl > maxProfit) maxProfit = pnl;
    if (pnl < maxLoss) maxLoss = pnl;
    if (delta >= -600 && delta <= 600) {
      points.push({ delta, spot: s, pnl });
    }
  }

  // Approximate lower and upper tax-adjusted breakevens
  const sortedBySpot = [...points].sort((a, b) => a.spot - b.spot);
  let lowerBe = null;
  let upperBe = null;
  for (let i = 1; i < sortedBySpot.length; i++) {
    const prev = sortedBySpot[i - 1];
    const curr = sortedBySpot[i];
    if ((prev.pnl < 0 && curr.pnl >= 0) || (prev.pnl >= 0 && curr.pnl < 0)) {
      if (curr.spot <= spot && lowerBe === null) lowerBe = curr.spot;
      if (curr.spot > spot) upperBe = curr.spot;
    }
  }

  return {
    legs,
    resolvedExpiries,
    netPointsPerUnit: Number(netPointsPerUnit.toFixed(1)),
    netCashflow,
    isCredit,
    spanExposureMargin,
    totalFundsRequired,
    remainingFreeBuffer,
    taxes,
    maxProfit,
    maxLoss,
    lowerBe,
    upperBe,
    payoffPoints: points,
    calcPnlAtSpot,
  };
}

/**
- Regime Edge Score & Safety Gatekeeper
 */
export function evaluateRegime(market, presetId) {
  const { spot, ema, adx, vix, termStructure, eventStatus } = market;
  const vixDanger = vix > 19.5;
  const adxDanger = adx > 30;
  const eventDanger = eventStatus === 'PRE_EVENT';

  const standAside = vixDanger || adxDanger || eventDanger;
  const reasons = [];
  if (vixDanger) reasons.push(`India VIX (${vix}) > 19.5 extreme volatility ceiling`);
  if (adxDanger) reasons.push(`14-ADX (${adx}) > 30 runaway trend regime`);
  if (eventDanger) reasons.push('3-Star Pre-Event binary gap risk active');

  let edgeScore = 76;
  if (vix >= 11.5 && vix <= 17.5) edgeScore += 12;
  else if (vix > 19.5) edgeScore -= 42;
  else if (vix < 10.5) edgeScore -= 10;

  if (adx < 22) edgeScore += 10;
  else if (adx > 30) edgeScore -= 38;

  if (termStructure === 'NORMAL') edgeScore += 5;
  else edgeScore -= 6;

  if (eventStatus === 'CLEAN') edgeScore += 4;
  else if (eventStatus === 'POST_EVENT') edgeScore += 6;
  else if (eventStatus === 'PRE_EVENT') edgeScore -= 40;

  edgeScore = Math.max(8, Math.min(98, edgeScore));

  const trendDirection = spot >= ema ? 'BULLISH (Spot ≥ 20 EMA)' : 'BEARISH (Spot < 20 EMA)';
  const ranked = STRATEGIES.map((st) => ({
    ...st,
    score: st.scoreStrategy({ spot, ema, adx, vix, termStructure, eventStatus, preset: presetId }),
  })).sort((a, b) => b.score - a.score);

  return {
    standAside,
    reasons,
    edgeScore,
    trendDirection,
    top3: ranked.slice(0, 3),
    allRanked: ranked,
  };
}

/**
- Mid-Trade Repair Doctor Engine
 */
export function diagnoseMidTrade({ indexCode, spot, shortCall, shortPut, hedgeCall, hedgePut, lots }) {
  const idx = INDICES[indexCode] || INDICES.NIFTY;
  const step = idx.strikeStep;
  const qty = idx.lotSize * (lots || 1);

  const callTested = shortCall > 0 && spot >= shortCall - step * 0.5;
  const callBreached = shortCall > 0 && spot > shortCall;
  const putTested = shortPut > 0 && spot <= shortPut + step * 0.5;
  const putBreached = shortPut > 0 && spot < shortPut;

  if (!callTested && !putTested) {
    const callDist = shortCall > 0 ? shortCall - spot : null;
    const putDist = shortPut > 0 ? spot - shortPut : null;
    return {
      severity: 'GREEN',
      headline: 'Position Safe Inside Profit Zone — Hold & Harvest Theta',
      summary: `Spot (${spot}) sits comfortably away from short strikes. ${
        callDist !== null ? `Call buffer: +${callDist} pts. ` : ''
      }${putDist !== null ? `Put buffer: -${putDist} pts.` : ''}`,
      steps: [
        'Do NOT over-adjust while Spot remains >1.5 strike steps away from both short legs.',
        'Check if the untested side has decayed >70%; if yes, roll it inward by 2 strike steps to lock extra credit.',
        `Set automated GTT Stop-Loss alerts at ${shortCall || 'N/A'} CE and ${shortPut || 'N/A'} PE.`,
      ],
    };
  }

  if (callBreached || putBreached) {
    const side = callBreached ? 'CALL' : 'PUT';
    const breachedStrike = callBreached ? shortCall : shortPut;
    const breachPts = Math.abs(spot - breachedStrike);
    const rollTarget = callBreached
      ? roundToStrike(spot + 2 * step, step)
      : roundToStrike(spot - 2 * step, step);
    const untestedRoll = callBreached
      ? roundToStrike(spot - step, step)
      : roundToStrike(spot + step, step);

    return {
      severity: 'RED',
      headline: `CRITICAL: Short ${side} (${breachedStrike}) Breached by ${breachPts} pts`,
      summary: `Delta is accelerating against your ${side} leg (${qty} qty). Execute immediate defensive surgery to neutralize gamma.`,
      steps: [
        `Step 1 (Roll Untested Side): Roll your untested ${
          callBreached ? `Put (${shortPut})` : `Call (${shortCall})`
        } aggressively to ${untestedRoll} to collect immediate credit & offset delta.`,
        `Step 2 (Roll Breached Leg Out & Away): Roll Short ${breachedStrike} ${side} out to Next Expiry at ${rollTarget} ${side} for net zero/credit.`,
        `Step 3 (Wing Check): Ensure outer hedge wing (${
          callBreached ? hedgeCall || breachedStrike + 3 * step : hedgePut || breachedStrike - 3 * step
        }) stays intact so SEBI margin does not spike.`,
        'Step 4 (Circuit Breaker): If breach exceeds 3x strike steps, close entire position immediately—never fight runaway trends.',
      ],
    };
  }

  // Yellow Warning (Tested within 0.5 step)
  const testedSide = callTested ? 'CALL' : 'PUT';
  const testedStrike = callTested ? shortCall : shortPut;
  const untestedStrike = callTested ? shortPut : shortCall;
  const newUntested = callTested
    ? roundToStrike(untestedStrike + 2 * step, step)
    : roundToStrike(untestedStrike - 2 * step, step);

  return {
    severity: 'YELLOW',
    headline: `WARNING: Spot Testing Short ${testedSide} (${testedStrike}) Zone`,
    summary: `Spot (${spot}) is within half a strike step of your short ${testedSide}. Prepare proactive delta-neutralization.`,
    steps: [
      `Step 1: Roll the untested ${callTested ? 'Put' : 'Call'} (${untestedStrike}) closer to ${newUntested} to collect fresh credit.`,
      `Step 2: Keep Short ${testedStrike} ${testedSide} open ONLY until Spot closes above/below ${testedStrike} on a 15-min candle.`,
      'Step 3: Do NOT add fresh naked lots—maintain strict 1x risk discipline.',
    ],
  };
}