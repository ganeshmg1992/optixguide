// src/Components/StrategyOptionCard.jsx
import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ExternalLink,
  Share2,
  ShieldAlert,
  Sliders,
  Sparkles,
  Minus,
  Plus,
  CheckSquare,
  Square,
  AlertTriangle,
  Info,
  Wrench,
  Activity,
  Calendar,
} from 'lucide-react';
import { CREATOR_INFO, evaluateStrategyMetrics } from '../config/rulesConfig';

export default function StrategyOptionCard({
  strategy,
  rank = 1,
  indexObj,
  market = { spot: 24350, ema: 24300, adx: 18, vix: 14 },
  account = { capital: 500000, maxDrawdownPct: 4 },
  manualExpiryId = 'AUTO',
  presetId = 'BALANCED',
  cooldownActive = false,
  shareUrl = typeof window !== 'undefined' ? window.location.href : '',
}) {
  const [multiplier, setMultiplier] = useState(1); // Sensibull-style 1x default
  const [expanded, setExpanded] = useState(rank === 1);
  const [activeSubTab, setActiveSubTab] = useState('PAYOFF'); // PAYOFF | WHY | STRESS | PLAYBOOK
  const [spotMovePts, setSpotMovePts] = useState(0);
  const [copied, setCopied] = useState(false);
  const [preflightChecks, setPreflightChecks] = useState({
    wingsFirst: false,
    slippageLimit: false,
    hardStopAlert: false,
  });

  const activeExpiryId = manualExpiryId || market.manualExpiryId || 'AUTO';
  const activePresetId = presetId || market.presetId || 'BALANCED';

  const metrics = useMemo(
    () =>
      evaluateStrategyMetrics(
        strategy,
        indexObj,
        market,
        account,
        multiplier,
        activeExpiryId,
        activePresetId
      ),
    [strategy, indexObj, market, account, multiplier, activeExpiryId, activePresetId]
  );

  // Auto-Fit Multiplier respecting Account Max Capital & Tilt Guard Cooldown Mode
  const handleAutoFitCapital = () => {
    const singleUnitMetrics = evaluateStrategyMetrics(
      strategy,
      indexObj,
      market,
      account,
      1,
      activeExpiryId,
      activePresetId
    );
    const maxBudget = account.capital * 0.85; // Keep 15% cash reserve
    let fitMult = Math.max(
      1,
      Math.floor(maxBudget / Math.max(1, singleUnitMetrics.totalFundsRequired))
    );
    if (cooldownActive) {
      fitMult = Math.max(1, Math.floor(fitMult / 2));
    }
    setMultiplier(Math.min(50, fitMult));
  };

  // Resolved Expiry Display Summary for Builder Header
  const resolvedExp = metrics.resolvedExpiries;
  const isMultiExpiry =
    resolvedExp?.primary &&
    resolvedExp?.far &&
    resolvedExp.primary.id !== resolvedExp.far.id;

  const expiryBadgeText = useMemo(() => {
    if (!resolvedExp?.primary) return null;
    if (isMultiExpiry) {
      return `Near: ${resolvedExp.primary.shortDate} (${resolvedExp.primary.dte}d) | Far: ${resolvedExp.far.shortDate} (${resolvedExp.far.dte}d)`;
    }
    return `Expiry: ${resolvedExp.primary.dateStr} (${resolvedExp.primary.type} • ${resolvedExp.primary.dte} DTE)`;
  }, [resolvedExp, isMultiExpiry]);

  // Simulated Spot Move Status
  const simulatedSpot = market.spot + spotMovePts;
  const simulatedPnl = metrics.calcPnlAtSpot(simulatedSpot);
  const step = indexObj.strikeStep;
  const absMove = Math.abs(spotMovePts);

  let simAlert = {
    zone: 'GREEN HOLD',
    color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40',
    message: 'Position inside optimal theta zone. Hold structure and let time decay work.',
  };
  if (absMove >= step * 4.5 || simulatedPnl < -Math.abs(metrics.totalFundsRequired) * 0.03) {
    simAlert = {
      zone: 'RED STOP-LOSS',
      color: 'text-rose-400 bg-rose-500/15 border-rose-500/40',
      message: 'Breakeven/Hard SL zone breached! Execute hard exit or immediate roll-out surgery.',
    };
  } else if (absMove >= step * 2.5) {
    simAlert = {
      zone: 'YELLOW ADJUSTMENT',
      color: 'text-amber-400 bg-amber-500/15 border-amber-500/40',
      message: 'Short strike zone approached. Roll untested side inward to lock extra credit.',
    };
  }

  // Build Leg Text & WhatsApp Trade Card
  const formatLegsText = () =>
    metrics.legs
      .map(
        (l) =>
          `${l.side} ${l.lots * multiplier}x ${indexObj.code} ${l.strike} ${l.type} (${l.expiry}) @ ₹${l.premium}`
      )
      .join('\n');

  const handleCopyLegs = () => {
    const expSummary = expiryBadgeText ? ` | ${expiryBadgeText}` : '';
    const text = `${strategy.name} [${indexObj.code} | ${multiplier}x = ${
      indexObj.lotSize * multiplier
    } Qty${expSummary}]\n${formatLegsText()}\nNet ${metrics.isCredit ? 'Credit' : 'Debit'}: ₹${Math.abs(
      metrics.netCashflow
    ).toLocaleString('en-IN')} | Est FY27 Taxes: ₹${metrics.taxes.totalCharges}\n${
      CREATOR_INFO.creditLine
    }`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppShare = () => {
    const msg =
      `*OptixGuide Trade Card (#${rank} Match)*\n` +
      `Index: *${indexObj.code}* (Spot: ${market.spot} | VIX: ${market.vix} | ADX: ${market.adx})\n` +
      `Strategy: *${strategy.name}*\n` +
      (expiryBadgeText ? `${expiryBadgeText} [${resolvedExp?.mode || 'AUTO'}]\n` : '') +
      `Multiplier: *${multiplier}x* (${indexObj.lotSize * multiplier} Qty)\n\n` +
      `*Legs:*\n${formatLegsText()}\n\n` +
      `Margin Req: ₹${metrics.spanExposureMargin.toLocaleString('en-IN')}\n` +
      `FY27 Est. Entry+Exit Charges: ₹${metrics.taxes.totalCharges.toLocaleString('en-IN')}\n` +
      `Live Setup Link: ${shareUrl}\n\n` +
      `_${CREATOR_INFO.creditLine}_`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  // Pass resolved primary expiry (YYYY-MM-DD) to Sensibull Builder URL
  const primaryExpiryParam = resolvedExp?.primary?.id || '';
  const sensibullBuilderUrl = `https://web.sensibull.com/option-strategy-builder?instrument_symbol=${
    indexObj.sensibullSymbol
  }${primaryExpiryParam ? `&expiry=${primaryExpiryParam}` : ''}`;

  // SVG Payoff Chart Generator
  const renderPayoffSvg = () => {
    const pts = metrics.payoffPoints;
    if (!pts.length) return null;
    const width = 560;
    const height = 185;
    const padX = 36;
    const padY = 22;

    const pnls = pts.map((p) => p.pnl);
    const minY = Math.min(...pnls, -1000);
    const maxY = Math.max(...pnls, 1000);
    const rangeY = Math.max(1, maxY - minY);

    const toX = (delta) => padX + ((delta + 600) / 1200) * (width - 2 * padX);
    const toY = (pnl) => height - padY - ((pnl - minY) / rangeY) * (height - 2 * padY);

    const zeroY = toY(0);
    const spotX = toX(0);
    const simX = toX(spotMovePts);
    const simY = toY(simulatedPnl);

    const polyPoints = pts.map((p) => `${toX(p.delta).toFixed(1)},${toY(p.pnl).toFixed(1)}`).join(' ');

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 bg-slate-950 rounded-lg border border-slate-800"
      >
        {/* Zero Line */}
        <line
          x1={padX}
          y1={zeroY}
          x2={width - padX}
          y2={zeroY}
          stroke="#475569"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        {/* Current Spot Vertical */}
        <line
          x1={spotX}
          y1={padY}
          x2={spotX}
          y2={height - padY}
          stroke="#3b82f6"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        {/* Payoff Curve */}
        <polyline fill="none" stroke="#10b981" strokeWidth="2.5" points={polyPoints} />
        {/* Simulated Spot Marker */}
        <line
          x1={simX}
          y1={padY}
          x2={simX}
          y2={height - padY}
          stroke="#f59e0b"
          strokeWidth="1.5"
        />
        <circle
          cx={simX}
          cy={simY}
          r="5"
          fill={simulatedPnl >= 0 ? '#10b981' : '#f43f5e'}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
        {/* Labels */}
        <text x={padX} y={14} fill="#94a3b8" fontSize="10">
          Max Profit: +₹{metrics.maxProfit.toLocaleString('en-IN')}
        </text>
        <text x={width - padX} y={14} textAnchor="end" fill="#f87171" fontSize="10">
          Max Risk: ₹{metrics.maxLoss.toLocaleString('en-IN')}
        </text>
        <text x={spotX} y={height - 6} textAnchor="middle" fill="#60a5fa" fontSize="10">
          Spot {market.spot}
        </text>
        <text x={padX} y={height - 6} fill="#64748b" fontSize="9">
          -600 pts
        </text>
        <text x={width - padX} y={height - 6} textAnchor="end" fill="#64748b" fontSize="9">
          +600 pts
        </text>
      </svg>
    );
  };

  // 4-Scenario Stress Test Rows
  const stressScenarios = [
    {
      label: 'Mild Drift (±0.75% Spot)',
      deltaPts: Math.round(market.spot * 0.0075),
      vixNote: 'VIX Flat (±0.5)',
      pnl: metrics.calcPnlAtSpot(market.spot + Math.round(market.spot * 0.0075)),
    },
    {
      label: 'Sharp Swing (±1.50% Spot)',
      deltaPts: Math.round(market.spot * 0.015),
      vixNote: 'VIX +2.0 pts',
      pnl: Math.round(metrics.calcPnlAtSpot(market.spot + Math.round(market.spot * 0.015)) * 1.08),
    },
    {
      label: 'Overnight Gap (±3.00% + VIX Spike)',
      deltaPts: Math.round(market.spot * 0.03),
      vixNote: 'VIX +4.5 pts',
      pnl: Math.round(metrics.calcPnlAtSpot(market.spot + Math.round(market.spot * 0.03)) * 1.15),
    },
    {
      label: 'Disciplined Hard SL Triggered',
      deltaPts: indexObj.strikeStep * 4,
      vixNote: 'Automated Exit',
      pnl: -Math.min(Math.abs(metrics.maxLoss), Math.round(metrics.totalFundsRequired * 0.028)),
    },
  ];

  const rankBadge =
    rank === 1
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      : rank === 2
      ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
      : 'bg-slate-800 text-slate-300 border-slate-700';

  const rankTitle = rank === 1 ? '#1 Best Match' : rank === 2 ? '#2 Alternative' : '#3 Alternative';

  return (
    <div
      className={`rounded-2xl border transition-all ${
        rank === 1
          ? 'bg-slate-900/95 border-emerald-500/40 shadow-xl shadow-emerald-950/20'
          : 'bg-slate-900/80 border-slate-800'
      }`}
    >
      {/* Top Card Header */}
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${rankBadge}`}>
                {rankTitle}
              </span>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {strategy.categoryLabel}
              </span>
              <span className="text-xs font-semibold text-emerald-400">
                Fit Score: {Math.min(99, strategy.score)}% • Win Est: {strategy.winRateEst}
              </span>
              {expiryBadgeText && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/35">
                  <Calendar className="w-3 h-3 text-blue-400" />
                  <span>{expiryBadgeText}</span>
                  <span className="text-[10px] uppercase opacity-75">
                    [{resolvedExp?.mode === 'MANUAL' ? 'Manual' : 'Auto'}]
                  </span>
                </span>
              )}
              {strategy.expiryAdaptive && indexObj.expiryType === 'MONTHLY_ONLY' && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Monthly-Only Adapted
                </span>
              )}
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white">{strategy.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{strategy.idealRegime}</p>
          </div>

          {/* Sensibull-Style 1x Multiplier Stepper + Auto-Fit */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-950/90 p-2 rounded-xl border border-slate-800">
            <div className="text-right mr-1">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Multiplier (1x = {indexObj.lotSize} Qty)
              </div>
              <div className="text-xs font-bold text-emerald-400">
                {multiplier}x = {indexObj.lotSize * multiplier} Qty
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMultiplier((m) => Math.max(1, m - 1))}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="Decrease Multiplier"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 py-1 text-sm font-bold text-white bg-slate-900 rounded border border-slate-700">
              {multiplier}x
            </span>
            <button
              type="button"
              onClick={() => setMultiplier((m) => Math.min(50, m + 1))}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="Increase Multiplier"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleAutoFitCapital}
              className="ml-1 px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-semibold flex items-center gap-1"
              title="Auto-calculate safe multiplier based on your Total Capital"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Fit{cooldownActive ? ' (½ Tilt)' : ''}
            </button>
          </div>
        </div>

        {/* Option Legs Strip */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2">
          {metrics.legs.map((leg, i) => (
            <div
              key={i}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800/90 text-xs"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                    leg.side === 'BUY'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  }`}
                >
                  {leg.side} {leg.lots * multiplier}L
                </span>
                <span className="font-semibold text-slate-100">
                  {leg.strike} {leg.type}
                </span>
                <span className="text-emerald-300/90 font-medium">
                  ({leg.expiry}{leg.dte != null ? ` • ${leg.dte}d` : ''})
                </span>
              </div>
              <span className="font-mono font-semibold text-slate-200">₹{leg.premium}</span>
            </div>
          ))}
        </div>

        {/* Capital, Margin & FY27 Exit Tax Transparency Grid */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[11px] text-slate-400">SPAN + Exposure</div>
            <div className="text-sm font-bold text-white mt-0.5">
              ₹{metrics.spanExposureMargin.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[11px] text-slate-400">
              {metrics.isCredit ? 'Net Credit Inflow' : 'Net Debit Outlay'}
            </div>
            <div
              className={`text-sm font-bold mt-0.5 ${
                metrics.isCredit ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {metrics.isCredit ? '+' : '-'}₹{Math.abs(metrics.netCashflow).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[11px] text-slate-400">Total Funds Req.</div>
            <div className="text-sm font-bold text-blue-300 mt-0.5">
              ₹{metrics.totalFundsRequired.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="text-[11px] text-slate-400">Remaining Buffer</div>
            <div
              className={`text-sm font-bold mt-0.5 ${
                metrics.remainingFreeBuffer >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              ₹{metrics.remainingFreeBuffer.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-400">FY27 Entry+Exit Tax</div>
            <div className="text-sm font-bold text-amber-300 mt-0.5">
              ₹{metrics.taxes.totalCharges.toLocaleString('en-IN')}{' '}
              <span className="text-[10px] font-normal text-slate-400">
                (-{metrics.taxes.breakevenTaxDragPts} pts)
              </span>
            </div>
          </div>
        </div>

        {/* FY27 Statutory Breakdown Strip */}
        <div className="mt-2.5 px-3 py-2 rounded-lg bg-slate-950/50 border border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            <strong className="text-slate-300">FY27 Statutory Breakdown (Entry + Default Exit):</strong>{' '}
            0.15% Sell STT: ₹{metrics.taxes.totalStt} • Brokerage: ₹{metrics.taxes.brokerage} • Exch/SEBI: ₹
            {metrics.taxes.exchangeAndSebi} • Stamp: ₹{metrics.taxes.stampDuty} • 18% GST: ₹
            {metrics.taxes.gst}
          </span>
          <span className="text-slate-300 font-medium">
            Tax-Adj Breakevens: {metrics.lowerBe || 'Open'} / {metrics.upperBe || 'Open'}
          </span>
        </div>

        {/* Action Buttons Row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={sensibullBuilderUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCopyLegs}
              title={`Opens Sensibull for ${indexObj.sensibullSymbol} (${
                resolvedExp?.primary?.dateStr || 'Next Expiry'
              }) & copies legs to clipboard`}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <span>Open Sensibull Builder</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={handleCopyLegs}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Legs Copied!' : 'Copy Legs'}</span>
            </button>
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-medium flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Trade Card</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-semibold flex items-center gap-1.5"
          >
            <span>{expanded ? 'Hide Deep Details' : 'View Deep Details & Payoff'}</span>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Stage 4: Expandable 4-Tab Deep Engine */}
      {expanded && (
        <div className="border-t border-slate-800 bg-slate-950/60 p-4 sm:p-5 rounded-b-2xl">
          {/* Sub-Tab Selector */}
          <div className="flex flex-wrap gap-1.5 mb-4 border-b border-slate-800 pb-3">
            {[
              { id: 'PAYOFF', label: 'A. Payoff & Spot Simulator', icon: Activity },
              { id: 'WHY', label: 'B. Why This Trade & Greeks', icon: Info },
              { id: 'STRESS', label: 'C. Overnight Gap Stress-Test', icon: ShieldAlert },
              { id: 'PLAYBOOK', label: 'D. Adjustment Playbook & Check', icon: Wrench },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    activeSubTab === tab.id
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB A: SVG Payoff Shape + Interactive Spot Move Simulator */}
          {activeSubTab === 'PAYOFF' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7">{renderPayoffSvg()}</div>
              <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-amber-400" />
                    Simulate Spot Move (-600 to +600 pts)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSpotMovePts(0)}
                    className="text-[11px] text-blue-400 hover:underline"
                  >
                    Reset (0)
                  </button>
                </div>

                <input
                  type="range"
                  min={-600}
                  max={600}
                  step={indexObj.strikeStep / 2 || 25}
                  value={spotMovePts}
                  onChange={(e) => setSpotMovePts(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />

                <div className="flex justify-between text-xs mt-2">
                  <span className="text-slate-400">
                    Simulated Spot: <strong className="text-white">{simulatedSpot}</strong> (
                    {spotMovePts >= 0 ? `+${spotMovePts}` : spotMovePts} pts)
                  </span>
                  <span
                    className={`font-bold ${
                      simulatedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    Est. Net P&L: {simulatedPnl >= 0 ? '+' : ''}₹
                    {simulatedPnl.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className={`mt-3 p-3 rounded-lg border text-xs ${simAlert.color}`}>
                  <div className="font-bold uppercase tracking-wider mb-0.5">{simAlert.zone}</div>
                  <p className="opacity-90 leading-relaxed">{simAlert.message}</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB B: Why This Trade + Net Greek Profile */}
          {activeSubTab === 'WHY' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2.5">
                  Why This Trade Fits Current {indexObj.code} Regime
                </h4>
                <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                  {strategy.whyPoints.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center shrink-0 text-[11px]">
                        {i + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 pt-2.5 border-t border-slate-800 text-xs text-amber-300">
                  <strong>Key Trap to Avoid:</strong> {strategy.traps}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-2.5">
                  Net Greek Exposure Profile
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Net Delta (Direction)</span>
                    <span className="font-semibold text-white">{strategy.greeks.delta}</span>
                  </div>
                  <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Net Theta (Time Decay)</span>
                    <span className="font-semibold text-emerald-400">{strategy.greeks.theta}</span>
                  </div>
                  <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Net Vega (IV Sensitivity)</span>
                    <span className="font-semibold text-blue-300">{strategy.greeks.vega}</span>
                  </div>
                  <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Net Gamma (Curvature)</span>
                    <span className="font-semibold text-amber-300">{strategy.greeks.gamma}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB C: 4-Scenario Overnight Gap Stress-Test + SEBI 2% ELM Warning */}
          {activeSubTab === 'STRESS' && (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-slate-300 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Overnight Shock Scenario</th>
                      <th className="py-2.5 px-3">Spot Move</th>
                      <th className="py-2.5 px-3">VIX Assumption</th>
                      <th className="py-2.5 px-3">Projected Net MTM</th>
                      <th className="py-2.5 px-3">% of Capital</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-950/80">
                    {stressScenarios.map((sc, idx) => {
                      const pctCap = ((sc.pnl / Math.max(1, account.capital)) * 100).toFixed(2);
                      return (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 font-medium text-slate-100">{sc.label}</td>
                          <td className="py-2.5 px-3 text-slate-300">±{sc.deltaPts} pts</td>
                          <td className="py-2.5 px-3 text-slate-400">{sc.vixNote}</td>
                          <td
                            className={`py-2.5 px-3 font-bold ${
                              sc.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {sc.pnl >= 0 ? '+' : ''}₹{sc.pnl.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-3 text-slate-300">{pctCap}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong>SEBI Expiry-Day 2% Additional ELM Margin Warning:</strong> On expiry day,
                  exchanges levy an additional <strong>2% Extreme Loss Margin (ELM)</strong> on short
                  option contracts (~₹
                  {Math.round(market.spot * indexObj.lotSize * multiplier * 0.02).toLocaleString(
                    'en-IN'
                  )}{' '}
                  extra block). Ensure your Remaining Free Buffer stays above this threshold to avoid
                  auto-square-off penalties.
                </div>
              </div>
            </div>
          )}

          {/* TAB D: Step-by-Step Adjustment Playbook + 3 Pre-Flight Checkboxes */}
          {activeSubTab === 'PLAYBOOK' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2.5">
                  Step-by-Step Adjustment Playbook
                </h4>
                <ol className="space-y-2 text-xs text-slate-200 list-decimal list-inside leading-relaxed">
                  {strategy.adjustments.map((adj, i) => (
                    <li key={i}>{adj}</li>
                  ))}
                </ol>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2.5">
                  Interactive Pre-Flight Execution Checklist
                </h4>
                <div className="space-y-2.5 text-xs">
                  {[
                    {
                      key: 'wingsFirst',
                      label:
                        'Execute BUY (hedge) legs FIRST in basket order to unlock SEBI SPAN margin benefit.',
                    },
                    {
                      key: 'slippageLimit',
                      label:
                        'Use Limit Orders within ₹0.50–₹1.50 of bid/ask mid-price; never fire market orders in illiquid strikes.',
                    },
                    {
                      key: 'hardStopAlert',
                      label: `Place GTT Stop-Loss / Alert at Max Monthly Drawdown cap (${account.maxDrawdownPct}% = ₹${Math.round(
                        (account.capital * account.maxDrawdownPct) / 100
                      ).toLocaleString('en-IN')}).`,
                    },
                  ].map((item) => {
                    const checked = preflightChecks[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setPreflightChecks((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                        }
                        className={`w-full text-left p-2.5 rounded-lg border flex items-start gap-2.5 transition-colors ${
                          checked
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}