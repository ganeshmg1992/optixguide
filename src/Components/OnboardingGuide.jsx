// src/components/OnboardingGuide.jsx
import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  LineChart,
  CheckCircle2,
  Compass,
} from 'lucide-react';

export default function OnboardingGuide({ selectedIndex = 'NIFTY' }) {
  const [isOpen, setIsOpen] = useState(false);

  const quickLinks = [
    {
      name: 'Sensibull Strategy Builder',
      url: `https://web.sensibull.com/option-strategy-builder?instrument_symbol=${selectedIndex}`,
      badge: 'Live Payoff & Margin',
    },
    {
      name: 'NSE Option Chain',
      url: 'https://www.nseindia.com/option-chain',
      badge: 'Official OI & IV',
    },
    {
      name: 'TradingView India VIX',
      url: 'https://in.tradingview.com/chart/?symbol=NSE%3AINDIAVIX',
      badge: 'Volatility Gauge',
    },
    {
      name: 'Zerodha Kite Web',
      url: 'https://kite.zerodha.com/',
      badge: 'Execution Terminal',
    },
  ];

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-800/60 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-semibold text-slate-100">
              60-Second Chart & Execution Setup Guide
            </span>
            <span className="hidden sm:inline-block ml-2 text-xs text-slate-400">
              (Kite / TradingView 1D 20-EMA + 14-ADX + Sensibull Quick Links)
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
          <span>{isOpen ? 'Hide Guide' : 'Open Setup'}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {isOpen && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-800/80 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Step 1 */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3.5">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider mb-2">
              <LineChart className="w-4 h-4" />
              1. Kite / TradingView 1D Chart
            </div>
            <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Open <strong className="text-white">{selectedIndex} Spot</strong> on{' '}
                  <strong className="text-white">1-Day (1D)</strong> timeframe.
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Add <strong className="text-blue-400">Moving Average Exponential (Length: 20)</strong>{' '}
                  to read trend bias (`Spot ≥ 20 EMA` = Bullish).
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Add <strong className="text-amber-400">ADX (Length: 14)</strong> and read the{' '}
                  <strong className="text-white">White ADX Line</strong> (`&lt;22` = Range, `&gt;30` = Stand Aside).
                </span>
              </li>
            </ul>
          </div>

          {/* Step 2 */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3.5">
            <div className="flex items-center gap-2 text-blue-400 font-semibold text-xs uppercase tracking-wider mb-2">
              <BookOpen className="w-4 h-4" />
              2. VIX, IV Term & Event Check
            </div>
            <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Check <strong className="text-white">INDIA VIX</strong>: Optimal selling band is{' '}
                  <strong className="text-emerald-400">11.5 – 18.5</strong>. Above 19.5 triggers Cash Shield.
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Compare Current Expiry ATM IV vs Next Expiry ATM IV in Sensibull (`Normal` if Far IV ≥ Near IV).
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Flag <strong className="text-amber-400">3-Star Events</strong> (RBI Policy, Union Budget, US Fed/CPI).
                </span>
              </li>
            </ul>
          </div>

          {/* Step 3: Quick Terminal Links */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3.5">
            <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2">
              3. One-Click Desk Launchers
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {quickLinks.map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/50 transition-all"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-medium text-slate-100 group-hover:text-emerald-400 truncate">
                      {item.name}
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-emerald-400 shrink-0" />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5">{item.badge}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}