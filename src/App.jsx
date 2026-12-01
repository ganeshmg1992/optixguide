// src/App.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  PhoneCall,
  MessageCircle,
  Sparkles,
  AlertOctagon,
  Sliders,
  ChevronDown,
  ChevronUp,
  Share2,
  Check,
  Search,
  Stethoscope,
  BookOpen,
  BookMarked,
  Compass,
  Download,
  PlusCircle,
  Trash2,
  Flame,
  TrendingUp,
  TrendingDown,
  Users,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  CREATOR_INFO,
  INDICES,
  FRAMEWORK_PRESETS,
  STRATEGIES,
  getIndexExpiries,
  evaluateRegime,
  diagnoseMidTrade,
} from './config/rulesConfig';
import OnboardingGuide from './Components/OnboardingGuide';
import StrategyOptionCard from './Components/StrategyOptionCard';

const STORAGE_KEYS = {
  STATE: 'optixguide_state_v1',
  JOURNAL: 'optixguide_journal_v1',
};

const LIVE_PROXY_BASE = import.meta.env.VITE_PROXY_URL || 'http://localhost:4000';

// Format current time in Indian Standard Time (Asia/Kolkata)
function formatNowIst() {
  return (
    new Date().toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

// Check if NSE/BSE is currently in live trading hours (Mon–Fri, 09:15–15:30 IST)
function isNseMarketOpen() {
  const now = new Date();
  const istParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const getPart = (type) => istParts.find((p) => p.type === type)?.value;
  const weekday = getPart('weekday'); // Mon, Tue, Wed, Thu, Fri, Sat, Sun
  if (weekday === 'Sat' || weekday === 'Sun') return false;

  const hour = Number(getPart('hour'));
  const minute = Number(getPart('minute'));
  const totalMins = hour * 60 + minute;

  // 09:15 (555 mins) to 15:30 (930 mins) IST
  return totalMins >= 555 && totalMins <= 930;
}

// Auto-detect scheduled Indian macro events (RBI MPC & Union Budget)
function detectMacroEvent() {
  const istDateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date()); // YYYY-MM-DD in IST

  const today = new Date(`${istDateStr}T00:00:00+05:30`);

  const MACRO_EVENTS = [
    // RBI MPC FY26-27 Schedule (flag 2 days before through policy day)
    { start: '2026-11-30', end: '2026-12-04', type: 'RBI_FED', label: 'RBI MPC (Dec 2–4)' },
    { start: '2027-01-29', end: '2027-02-01', type: 'BUDGET_ELECTION', label: 'Union Budget' },
    { start: '2027-02-02', end: '2027-02-05', type: 'RBI_FED', label: 'RBI MPC (Feb 3–5)' },
  ];

  for (const ev of MACRO_EVENTS) {
    const s = new Date(`${ev.start}T00:00:00+05:30`);
    const e = new Date(`${ev.end}T23:59:59+05:30`);
    if (today >= s && today <= e) {
      return { status: ev.type, label: ev.label };
    }
  }
  return { status: 'CLEAN', label: 'No Major Event' };
}

// Infer VIX Term Structure from live India VIX & event proximity
function inferTermStructure(liveVix, vixChangePct = 0, eventType = 'CLEAN') {
  const v = Number(liveVix) || 13.8;
  const chg = Number(vixChangePct) || 0;
  if (v >= 20 || chg >= 8) return 'INVERTED';
  if (v >= 16 || eventType !== 'CLEAN') return 'FLAT';
  return 'NORMAL';
}

export default function App() {
  // Top Workspace Navigation Tabs
  const [workspaceTab, setWorkspaceTab] = useState('DESK'); // DESK | REPAIR | ENCYCLOPEDIA | JOURNAL

  const detectedMacro = useMemo(() => detectMacroEvent(), []);

  // Load initial state from URL params -> Smart Auto-Detect -> localStorage -> Defaults
  const getInitialState = () => {
    const params = new URLSearchParams(window.location.search);
    const savedRaw = localStorage.getItem(STORAGE_KEYS.STATE);
    const saved = savedRaw ? JSON.parse(savedRaw) : {};

    const idxCode =
      params.get('idx') && INDICES[params.get('idx').toUpperCase()]
        ? params.get('idx').toUpperCase()
        : saved.selectedIndex || 'NIFTY';
    const idxDefaults = INDICES[idxCode];

    const autoEv = detectMacroEvent();
    const initialVix = Number(params.get('vix')) || saved.vix || 13.8;
    const initialEvent = params.get('event') || autoEv.status;
    const initialTerm =
      params.get('term') || inferTermStructure(initialVix, 0, initialEvent);

    // Validate saved/URL expiry against active expiries for the selected index
    const validExpiries = getIndexExpiries(idxCode);
    const candidateExpiry = params.get('exp') || saved.selectedExpiry || 'AUTO';
    const isValidExpiry =
      candidateExpiry === 'AUTO' ||
      validExpiries.some((e) => e.id === candidateExpiry);

    return {
      selectedIndex: idxCode,
      presetId: params.get('preset') || saved.presetId || 'BALANCED',
      selectedExpiry: isValidExpiry ? candidateExpiry : 'AUTO',
      spot: Number(params.get('spot')) || saved.spot || idxDefaults.defaultSpot,
      ema: Number(params.get('ema')) || saved.ema || idxDefaults.defaultEma,
      adx: Number(params.get('adx')) || saved.adx || 18.5,
      vix: initialVix,
      termStructure: initialTerm,
      eventStatus: initialEvent,
      capital: saved.capital || 500000,
      maxDrawdownPct: saved.maxDrawdownPct || 4,
      experience: saved.experience || 'Intermediate',
    };
  };

  const initial = useMemo(() => getInitialState(), []);

  const [selectedIndex, setSelectedIndex] = useState(initial.selectedIndex);
  const [presetId, setPresetId] = useState(initial.presetId);
  const [selectedExpiry, setSelectedExpiry] = useState(initial.selectedExpiry);
  const [spot, setSpot] = useState(initial.spot);
  const [ema, setEma] = useState(initial.ema);
  const [adx, setAdx] = useState(initial.adx);
  const [vix, setVix] = useState(initial.vix);
  const [termStructure, setTermStructure] = useState(initial.termStructure);
  const [eventStatus, setEventStatus] = useState(initial.eventStatus);

  // Track if user manually overrode Term Structure or Event Calendar during session
  const [manualTermOverride, setManualTermOverride] = useState(false);
  const [manualEventOverride, setManualEventOverride] = useState(false);

  // Live Market Feed & Ticker Bar State
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [tickerData, setTickerData] = useState(null);
  const [marketOpen, setMarketOpen] = useState(() => isNseMarketOpen());

  // Collapsible Account Governance Settings
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [capital, setCapital] = useState(initial.capital);
  const [maxDrawdownPct, setMaxDrawdownPct] = useState(initial.maxDrawdownPct);
  const [experience, setExperience] = useState(initial.experience);

  // Share & Collaborate Modal states
  const [linkCopied, setLinkCopied] = useState(false);
  const [showCollabModal, setShowCollabModal] = useState(false);
  const [collabName, setCollabName] = useState('');
  const [collabHandle, setCollabHandle] = useState('');
  const [collabIdea, setCollabIdea] = useState('');

  // Mid-Trade Repair Doctor State
  const [repairForm, setRepairForm] = useState({
    indexCode: 'NIFTY',
    spot: 24350,
    shortCall: 24500,
    hedgeCall: 24700,
    shortPut: 24200,
    hedgePut: 24000,
    lots: 1,
  });

  // 16-Strategy Encyclopedia Filter State
  const [encycSearch, setEncycSearch] = useState('');
  const [encycCat, setEncycCat] = useState('ALL');

  // Risk Journal & Tilt Guard State
  const [journal, setJournal] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.JOURNAL);
    return raw
      ? JSON.parse(raw)
      : [
          {
            id: 1,
            date: '2026-11-24',
            index: 'NIFTY',
            strategy: 'Bi-Weekly Iron Condor',
            lots: 1,
            pnl: 4250,
            notes: 'Clean sideways expiry, booked at 65% max profit.',
          },
          {
            id: 2,
            date: '2026-11-27',
            index: 'BANKNIFTY',
            strategy: 'Adapted H-17',
            lots: 1,
            pnl: -2800,
            notes: 'Unexpected RBI liquidity commentary spike; respected hard SL.',
          },
        ];
  });

  const [tradeEntry, setTradeEntry] = useState({
    date: new Date().toISOString().slice(0, 10),
    index: 'NIFTY',
    strategy: 'Bi-Weekly Iron Condor',
    lots: 1,
    pnl: '',
    notes: '',
  });

  // Active NSE/BSE exchange expiries for the selected index
  const availableExpiries = useMemo(
    () => getIndexExpiries(selectedIndex),
    [selectedIndex]
  );

  // Persist inputs to localStorage
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.STATE,
      JSON.stringify({
        selectedIndex,
        presetId,
        selectedExpiry,
        spot,
        ema,
        adx,
        vix,
        termStructure,
        eventStatus,
        capital,
        maxDrawdownPct,
        experience,
      })
    );
  }, [
    selectedIndex,
    presetId,
    selectedExpiry,
    spot,
    ema,
    adx,
    vix,
    termStructure,
    eventStatus,
    capital,
    maxDrawdownPct,
    experience,
  ]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.JOURNAL, JSON.stringify(journal));
  }, [journal]);

  const indexObj = INDICES[selectedIndex];

  // Fetch all 5 indices + India VIX for the top Live Ticker Bar
  const fetchAllTickerQuotes = async () => {
    try {
      const res = await fetch(`${LIVE_PROXY_BASE}/api/market/all`);
      if (!res.ok) return;
      const data = await res.json();
      setTickerData(data);

      // Update inferred term structure with live VIX % change if not manually overridden
      if (!manualTermOverride && data?.vix?.vix != null) {
        const activeEv = manualEventOverride ? eventStatus : detectMacroEvent().status;
        setTermStructure(
          inferTermStructure(data.vix.vix, data.vix.changePct || 0, activeEv)
        );
      }
    } catch {
      // Silently ignore if proxy is offline
    }
  };

  // Fetch live Spot, 20 EMA, ADX(14), and India VIX for Stage 2
  const handleFetchLiveMarket = async (targetCode = selectedIndex) => {
    setLiveLoading(true);
    try {
      const res = await fetch(`${LIVE_PROXY_BASE}/api/market/${targetCode}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Live feed unavailable');
      setSpot(data.spot);
      setEma(data.ema);
      setAdx(data.adx);
      setVix(data.vix);

      const autoEv = detectMacroEvent();
      const effectiveEvent = manualEventOverride ? eventStatus : autoEv.status;
      if (!manualEventOverride) {
        setEventStatus(autoEv.status);
      }
      if (!manualTermOverride) {
        const vixChgPct = tickerData?.vix?.changePct || 0;
        setTermStructure(inferTermStructure(data.vix, vixChgPct, effectiveEvent));
      }

      const openNow = isNseMarketOpen();
      setMarketOpen(openNow);
      const syncIst = formatNowIst();
      setLiveStatus(
        openNow
          ? `Live sync @ ${syncIst}`
          : `Closing data synced @ ${syncIst}`
      );
    } catch {
      setLiveStatus('Offline mode (run node server.js for live feed)');
    } finally {
      setLiveLoading(false);
    }
  };

  // Initial load: fetch once (even after 3:30 PM / weekends for closing prices),
  // then poll every 30s ONLY during Mon–Fri 09:15–15:30 IST while tab is visible.
  useEffect(() => {
    handleFetchLiveMarket(selectedIndex);
    fetchAllTickerQuotes();

    const timer = setInterval(() => {
      const openNow = isNseMarketOpen();
      setMarketOpen(openNow);
      if (document.visibilityState === 'visible' && openNow) {
        fetchAllTickerQuotes();
      }
    }, 30000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch index pill (from Stage 1 or Top Ticker) and sync data + reset expiry to Auto
  const handleSelectIndex = (code) => {
    setSelectedIndex(code);
    setSelectedExpiry('AUTO');
    const cached = tickerData?.indices?.[code];
    if (cached && !cached.error) {
      setSpot(cached.spot);
      setEma(cached.ema);
      setAdx(cached.adx);
      setVix(cached.vix);
      const syncIst = formatNowIst();
      setLiveStatus(
        isNseMarketOpen()
          ? `Live sync @ ${syncIst}`
          : `Closing data synced @ ${syncIst}`
      );
    } else {
      const nextIdx = INDICES[code];
      setSpot(nextIdx.defaultSpot);
      setEma(nextIdx.defaultEma);
    }
    handleFetchLiveMarket(code);
  };

  // URL-Encoded Shareable Link
  const shareUrl = useMemo(() => {
    const base = `${window.location.origin}${window.location.pathname}`;
    const q = new URLSearchParams({
      idx: selectedIndex,
      spot: String(spot),
      ema: String(ema),
      adx: String(adx),
      vix: String(vix),
      term: termStructure,
      event: eventStatus,
      preset: presetId,
      exp: selectedExpiry,
    });
    return `${base}?${q.toString()}`;
  }, [
    selectedIndex,
    spot,
    ema,
    adx,
    vix,
    termStructure,
    eventStatus,
    presetId,
    selectedExpiry,
  ]);

  const handleCopyShareLink = () => {
    const payload = `${shareUrl}\n${CREATOR_INFO.creditLine}`;
    navigator.clipboard.writeText(payload);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2200);
  };

  // 1. Tilt Guard & Monthly Drawdown Metrics (declared BEFORE accountData)
  const tiltMetrics = useMemo(() => {
    const netMonthlyPnl = journal.reduce((acc, t) => acc + Number(t.pnl || 0), 0);
    const maxDrawdownRupees = Math.round((capital * maxDrawdownPct) / 100);
    const drawdownUsed = netMonthlyPnl < 0 ? Math.abs(netMonthlyPnl) : 0;
    const drawdownPctUsed = Math.min(
      100,
      Math.round((drawdownUsed / Math.max(1, maxDrawdownRupees)) * 100)
    );

    const recent = [...journal].slice(-2);
    const twoConsecutiveLosses =
      recent.length === 2 && Number(recent[0].pnl) < 0 && Number(recent[1].pnl) < 0;

    return {
      netMonthlyPnl,
      maxDrawdownRupees,
      drawdownUsed,
      drawdownPctUsed,
      cooldownActive: twoConsecutiveLosses || drawdownPctUsed >= 80,
    };
  }, [journal, capital, maxDrawdownPct]);

  // 2. Market & Account Objects for StrategyOptionCard
  const marketData = useMemo(
    () => ({
      spot: Number(spot) || indexObj.defaultSpot,
      ema: Number(ema) || indexObj.defaultEma,
      adx: Number(adx) || 18,
      vix: Number(vix) || 14,
      termStructure,
      eventStatus,
      manualExpiryId: selectedExpiry,
      presetId,
    }),
    [spot, ema, adx, vix, termStructure, eventStatus, selectedExpiry, presetId, indexObj]
  );

  const accountData = useMemo(
    () => ({
      capital: Number(capital) || 500000,
      maxDrawdownPct: Number(maxDrawdownPct) || 4,
      experience,
      cooldownActive: tiltMetrics.cooldownActive,
    }),
    [capital, maxDrawdownPct, experience, tiltMetrics.cooldownActive]
  );

  // 3. Regime Evaluation
  const regime = useMemo(
    () => evaluateRegime(marketData, presetId),
    [marketData, presetId]
  );

  const handleAddJournalTrade = (e) => {
    e.preventDefault();
    if (tradeEntry.pnl === '') return;
    setJournal((prev) => [
      ...prev,
      {
        id: Date.now(),
        ...tradeEntry,
        lots: Number(tradeEntry.lots) || 1,
        pnl: Number(tradeEntry.pnl),
      },
    ]);
    setTradeEntry((prev) => ({ ...prev, pnl: '', notes: '' }));
  };

  const handleDeleteJournalTrade = (id) => {
    setJournal((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportCsv = () => {
    const headers = ['Date,Index,Strategy,Lots,Net_PnL_INR,Notes'];
    const rows = journal.map(
      (t) =>
        `${t.date},${t.index},"${t.strategy.replace(/"/g, '""')}",${t.lots},${t.pnl},"${(
          t.notes || ''
        ).replace(/"/g, '""')}"`
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `OptixGuide_Risk_Journal_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCollabSubmit = (e) => {
    e.preventDefault();
    const text =
      `Hi Ganesh MG! I'd like to collaborate / suggest a framework for *OptixGuide*.\n` +
      `Name: ${collabName || 'Trader/Educator'}\n` +
      `Channel/Handle: ${collabHandle || 'N/A'}\n` +
      `Framework Idea: ${collabIdea}`;
    window.open(
      `${CREATOR_INFO.whatsappUrl}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
    setShowCollabModal(false);
  };

  const repairDiagnosis = useMemo(() => diagnoseMidTrade(repairForm), [repairForm]);

  const filteredStrategies = useMemo(() => {
    return STRATEGIES.filter((s) => {
      const matchesCat = encycCat === 'ALL' || s.category === encycCat;
      const q = encycSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.idealRegime || '').toLowerCase().includes(q) ||
        (s.code || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    }).map((s, idx) => ({
      ...s,
      score: typeof s.score === 'number' ? s.score : Math.max(70, 95 - idx * 2),
    }));
  }, [encycSearch, encycCat]);

  const presetList = Array.isArray(FRAMEWORK_PRESETS)
    ? FRAMEWORK_PRESETS
    : Object.values(FRAMEWORK_PRESETS || {});

  const strategyCategories = useMemo(() => {
    const cats = new Set(STRATEGIES.map((s) => s.category).filter(Boolean));
    return ['ALL', ...Array.from(cats)];
  }, []);

  const matchedDeskStrategies = useMemo(() => {
    const rawList =
      regime?.strategies ||
      regime?.ranked ||
      regime?.matches ||
      regime?.recommendations;

    if (Array.isArray(rawList) && rawList.length > 0) {
      return rawList.map((s, idx) => ({
        ...s,
        score: typeof s.score === 'number' ? s.score : Math.max(75, 96 - idx * 5),
      }));
    }

    if (Array.isArray(regime?.recommendedCodes) && regime.recommendedCodes.length > 0) {
      return STRATEGIES.filter((s) => regime.recommendedCodes.includes(s.code)).map(
        (s, idx) => ({
          ...s,
          score: typeof s.score === 'number' ? s.score : Math.max(75, 96 - idx * 5),
        })
      );
    }

    return STRATEGIES.slice(0, 6).map((s, idx) => ({
      ...s,
      score: typeof s.score === 'number' ? s.score : Math.max(75, 96 - idx * 5),
    }));
  }, [regime]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30">
      {/* ================= TOP BRAND HEADER ================= */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* App Identity */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center shadow-lg shadow-emerald-950/40">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                  {CREATOR_INFO.appName}
                </h1>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  FY27 Engine
                </span>
              </div>
              <p className="text-xs text-slate-400">{CREATOR_INFO.tagline}</p>
            </div>
          </div>

          {/* Creator Attribution + Direct 1-Click WhatsApp, Call & Collaborate */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden xl:inline-block text-xs text-slate-400 mr-1">
              Created by <strong className="text-slate-200">{CREATOR_INFO.creator}</strong>
            </span>
            <a
              href={CREATOR_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <a
              href={CREATOR_INFO.callUrl}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5 text-blue-400" />
              <span>{CREATOR_INFO.phoneDisplay}</span>
            </a>
            <button
              type="button"
              onClick={() => setShowCollabModal(true)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Collaborate / Suggest Framework</span>
              <span className="sm:hidden">Collaborate</span>
            </button>
          </div>
        </div>

        {/* ================= LIVE INDICES & INDIA VIX TICKER STRIP ================= */}
        <div className="border-t border-b border-slate-800/80 bg-slate-900/75">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-2.5 overflow-x-auto">
            <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-slate-800">
              <span className="relative flex h-2 w-2">
                {marketOpen && tickerData && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    !tickerData
                      ? 'bg-amber-400'
                      : marketOpen
                      ? 'bg-emerald-500'
                      : 'bg-slate-500'
                  }`}
                />
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  !tickerData
                    ? 'text-amber-400'
                    : marketOpen
                    ? 'text-emerald-400'
                    : 'text-slate-400'
                }`}
              >
                {!tickerData ? 'SYNCING' : marketOpen ? 'LIVE FEED' : 'MARKET CLOSED'}
              </span>
            </div>

            {Object.keys(INDICES).map((code) => {
              const item = tickerData?.indices?.[code];
              const displaySpot = item?.spot ?? INDICES[code].defaultSpot;
              const change = item?.change ?? 0;
              const changePct = item?.changePct ?? 0;
              const isPositive = change >= 0;
              const isSelected = selectedIndex === code;

              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelectIndex(code)}
                  className={`flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs shrink-0 transition-colors border ${
                    isSelected
                      ? 'bg-slate-800 border-emerald-500/50 shadow-sm'
                      : 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <span className="font-bold text-slate-200">{code}</span>
                  <span className="font-mono font-semibold text-white">
                    {Number(displaySpot).toLocaleString('en-IN')}
                  </span>
                  {item && !item.error && (
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        isPositive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {change.toFixed(1)} ({isPositive ? '+' : ''}
                      {changePct.toFixed(2)}%)
                    </span>
                  )}
                </button>
              );
            })}

            {/* India VIX Pill */}
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs shrink-0 ml-auto">
              <span className="font-bold text-amber-300">INDIA VIX</span>
              <span className="font-mono font-semibold text-white">
                {tickerData?.vix?.vix ?? vix}
              </span>
              {tickerData?.vix && (
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    tickerData.vix.change >= 0 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {tickerData.vix.change >= 0 ? '+' : ''}
                  {tickerData.vix.changePct.toFixed(2)}%
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Top Workspace Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'DESK', label: '1. Strategy Desk', icon: Compass },
            { id: 'REPAIR', label: '2. Mid-Trade Repair Doctor', icon: Stethoscope },
            { id: 'ENCYCLOPEDIA', label: '3. 16-Strategy Encyclopedia', icon: BookOpen },
            {
              id: 'JOURNAL',
              label: `4. Risk Journal & Tilt Guard${tiltMetrics.cooldownActive ? ' (COOLDOWN)' : ''}`,
              icon: BookMarked,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = workspaceTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorkspaceTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-950/40'
                    : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* ================= MAIN WORKSPACE CONTENT ================= */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Active Tilt Guard Banner across workspace */}
        {tiltMetrics.cooldownActive && (
          <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <strong className="text-amber-300 uppercase tracking-wider">
                  Tilt Guard Cooldown Mode Active:
                </strong>{' '}
                2 consecutive losses or ≥80% monthly drawdown limit reached. Position sizing
                Auto-Fit is automatically halved to protect capital.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setWorkspaceTab('JOURNAL')}
              className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 font-semibold"
            >
              Inspect Journal
            </button>
          </div>
        )}

        {/* ============================================================
            TAB 1: STRATEGY DESK (4-STAGE PROGRESSIVE DISCLOSURE ENGINE)
           ============================================================ */}
        {workspaceTab === 'DESK' && (
          <>
            <OnboardingGuide selectedIndex={selectedIndex} />

            {/* STAGE 1: Index Pill Selector + Framework Preset */}
            <section className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Stage 1 • Instrument &amp; Framework Mandate
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Select Indian Index &amp; Strategy Persona
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  {linkCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Setup Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-blue-400" />
                      <span>Share Desk Setup</span>
                    </>
                  )}
                </button>
              </div>

              {/* Index Pills */}
              <div className="flex flex-wrap gap-2">
                {Object.keys(INDICES).map((code) => {
                  const active = selectedIndex === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleSelectIndex(code)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                        active
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                          : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>

              {/* Framework Preset Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {presetList.map((preset) => {
                  const id = preset.id || preset.code;
                  const active = presetId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPresetId(id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        active
                          ? 'bg-blue-500/15 border-blue-500/50 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">{preset.label || preset.name || id}</span>
                        {active && <Sparkles className="w-3.5 h-3.5 text-blue-400" />}
                      </div>
                      {preset.description && (
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                          {preset.description}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Collapsible Account Governance Settings */}
              <div className="pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setShowAccountSettings((v) => !v)}
                  className="flex items-center justify-between w-full text-xs font-semibold text-slate-300 hover:text-white"
                >
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      Account Governance &amp; Auto-Fit Sizing (₹
                      {Number(capital).toLocaleString('en-IN')} • Max DD {maxDrawdownPct}% •{' '}
                      {experience})
                    </span>
                  </span>
                  {showAccountSettings ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {showAccountSettings && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-800/60">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Deployed Capital (₹)
                      </label>
                      <input
                        type="number"
                        value={capital}
                        onChange={(e) => setCapital(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Monthly Max Drawdown (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={maxDrawdownPct}
                        onChange={(e) => setMaxDrawdownPct(Number(e.target.value) || 1)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Trader Experience Tier
                      </label>
                      <select
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Pro">Pro / Systematic</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* STAGE 2: Market Regime Inputs (Auto-Synced + Smart Macro Prefill + Expiry Selector) */}
            <section className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                    Stage 2 • Live Telemetry, Volatility &amp; Contract Expiry
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Market Regime Inputs ({selectedIndex})
                  </h2>
                </div>

                <div className="flex items-center gap-2.5">
                  {liveStatus && (
                    <span
                      className={`text-[11px] font-medium ${
                        liveStatus.startsWith('Live sync') ||
                        liveStatus.startsWith('Closing data')
                          ? 'text-emerald-400'
                          : 'text-amber-400/90'
                      }`}
                    >
                      {liveStatus}
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={liveLoading}
                    onClick={() => {
                      setManualTermOverride(false);
                      setManualEventOverride(false);
                      handleFetchLiveMarket(selectedIndex);
                      fetchAllTickerQuotes();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${liveLoading ? 'animate-spin' : ''}`}
                    />
                    <span>{liveLoading ? 'Syncing...' : 'Refresh Data'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Spot Price</label>
                  <input
                    type="number"
                    value={spot}
                    onChange={(e) => setSpot(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">20 EMA Level</label>
                  <input
                    type="number"
                    value={ema}
                    onChange={(e) => setEma(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">ADX (14)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={adx}
                    onChange={(e) => setAdx(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">India VIX</label>
                  <input
                    type="number"
                    step="0.1"
                    value={vix}
                    onChange={(e) => setVix(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Contract Expiry{' '}
                    <span className="text-emerald-400">
                      ({selectedExpiry === 'AUTO' ? 'Auto' : 'Manual'})
                    </span>
                  </label>
                  <select
                    value={selectedExpiry}
                    onChange={(e) => setSelectedExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value="AUTO">
                      Auto (Strategy Optimal • {availableExpiries[0]?.shortDate || 'Front'})
                    </option>
                    {availableExpiries.map((exp) => (
                      <option key={exp.id} value={exp.id}>
                        {exp.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Term Structure{' '}
                    <span className="text-blue-400">
                      ({manualTermOverride ? 'Manual' : 'VIX Auto'})
                    </span>
                  </label>
                  <select
                    value={termStructure}
                    onChange={(e) => {
                      setManualTermOverride(true);
                      setTermStructure(e.target.value);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value="NORMAL">Normal (Contango)</option>
                    <option value="FLAT">Flat</option>
                    <option value="INVERTED">Inverted (Backwardation)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Event Calendar{' '}
                    <span className="text-amber-400">
                      ({manualEventOverride ? 'Manual' : detectedMacro.label})
                    </span>
                  </label>
                  <select
                    value={eventStatus}
                    onChange={(e) => {
                      setManualEventOverride(true);
                      setEventStatus(e.target.value);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value="CLEAN">Clean / No Major Event</option>
                    <option value="RBI_FED">RBI / Fed Policy</option>
                    <option value="BUDGET_ELECTION">Budget / Election / Macro</option>
                  </select>
                </div>
              </div>
            </section>

            {/* STAGE 3 & 4: Regime Verdict + Filtered Strategy Cards */}
            <section className="space-y-4">
              <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Stage 3 • Regime Diagnosis
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {regime?.label || regime?.regime || `EDGE SCORE ${regime?.edgeScore}/100`}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300">
                    {regime?.summary ||
                      regime?.description ||
                      `Matched option structures calibrated to ${indexObj.name} (${indexObj.expiryRule}), volatility, and capital governance.`}
                  </p>
                </div>
                {Number(spot) >= Number(ema) ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/30">
                    <TrendingUp className="w-4 h-4" /> Spot Above 20 EMA
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400 bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/30">
                    <TrendingDown className="w-4 h-4" /> Spot Below 20 EMA
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {matchedDeskStrategies.map((strategy, idx) => (
                  <StrategyOptionCard
                    key={strategy.code || strategy.id || strategy.name || idx}
                    strategy={strategy}
                    rank={idx + 1}
                    indexObj={indexObj}
                    market={marketData}
                    account={accountData}
                    manualExpiryId={selectedExpiry}
                    presetId={presetId}
                    cooldownActive={tiltMetrics.cooldownActive}
                    shareUrl={shareUrl}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        {/* ============================================================
            TAB 2: MID-TRADE REPAIR DOCTOR
           ============================================================ */}
        {workspaceTab === 'REPAIR' && (
          <section className="bg-slate-900/85 border border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex items-center gap-2.5">
              <Stethoscope className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="text-lg font-bold text-white">Mid-Trade Repair Doctor</h2>
                <p className="text-xs text-slate-400">
                  Enter your active short strikes and hedges to evaluate breach stress and defensive
                  adjustments.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Index</label>
                <select
                  value={repairForm.indexCode}
                  onChange={(e) => setRepairForm({ ...repairForm, indexCode: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  {Object.keys(INDICES).map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Current Spot</label>
                <input
                  type="number"
                  value={repairForm.spot}
                  onChange={(e) => setRepairForm({ ...repairForm, spot: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Short Call</label>
                <input
                  type="number"
                  value={repairForm.shortCall}
                  onChange={(e) =>
                    setRepairForm({ ...repairForm, shortCall: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Hedge Call</label>
                <input
                  type="number"
                  value={repairForm.hedgeCall}
                  onChange={(e) =>
                    setRepairForm({ ...repairForm, hedgeCall: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Short Put</label>
                <input
                  type="number"
                  value={repairForm.shortPut}
                  onChange={(e) =>
                    setRepairForm({ ...repairForm, shortPut: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Hedge Put</label>
                <input
                  type="number"
                  value={repairForm.hedgePut}
                  onChange={(e) =>
                    setRepairForm({ ...repairForm, hedgePut: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Lots</label>
                <input
                  type="number"
                  min="1"
                  value={repairForm.lots}
                  onChange={(e) => setRepairForm({ ...repairForm, lots: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase">
                <AlertOctagon className="w-4 h-4" />
                <span>{repairDiagnosis?.severity || 'Diagnostic Protocol'}</span>
              </div>
              <p className="text-sm font-semibold text-white">
                {repairDiagnosis?.headline || 'Monitor tested strike buffer'}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {repairDiagnosis?.summary}
              </p>
              {Array.isArray(repairDiagnosis?.steps) && (
                <ul className="list-disc list-inside text-xs text-slate-300 space-y-1 pt-1">
                  {repairDiagnosis.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {/* ============================================================
            TAB 3: 16-STRATEGY ENCYCLOPEDIA
           ============================================================ */}
        {workspaceTab === 'ENCYCLOPEDIA' && (
          <section className="space-y-4">
            <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={encycSearch}
                  onChange={(e) => setEncycSearch(e.target.value)}
                  placeholder="Search strategy name, code, or regime..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {strategyCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEncycCat(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      encycCat === cat
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredStrategies.map((strategy, idx) => (
                <StrategyOptionCard
                  key={strategy.code || strategy.id || strategy.name || idx}
                  strategy={strategy}
                  rank={idx + 1}
                  indexObj={indexObj}
                  market={marketData}
                  account={accountData}
                  manualExpiryId={selectedExpiry}
                  presetId={presetId}
                  cooldownActive={tiltMetrics.cooldownActive}
                  shareUrl={shareUrl}
                />
              ))}
            </div>
          </section>
        )}

        {/* ============================================================
            TAB 4: RISK JOURNAL & TILT GUARD
           ============================================================ */}
        {workspaceTab === 'JOURNAL' && (
          <section className="space-y-5">
            {/* Metrics Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4">
                <span className="text-xs text-slate-400">Net Monthly P&amp;L</span>
                <p
                  className={`text-xl font-extrabold mt-1 ${
                    tiltMetrics.netMonthlyPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {tiltMetrics.netMonthlyPnl >= 0 ? '+' : ''}₹
                  {tiltMetrics.netMonthlyPnl.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4">
                <span className="text-xs text-slate-400">Monthly Drawdown Cap</span>
                <p className="text-xl font-extrabold text-white mt-1">
                  ₹{tiltMetrics.maxDrawdownRupees.toLocaleString('en-IN')}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    ({tiltMetrics.drawdownPctUsed}% used)
                  </span>
                </p>
              </div>
              <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400">Tilt Guard Status</span>
                  <p
                    className={`text-base font-bold mt-1 ${
                      tiltMetrics.cooldownActive ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {tiltMetrics.cooldownActive ? 'COOLDOWN (0.5x Size)' : 'GREEN (Full Size)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Log New Trade Form */}
            <form
              onSubmit={handleAddJournalTrade}
              className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Date</label>
                <input
                  type="date"
                  value={tradeEntry.date}
                  onChange={(e) => setTradeEntry({ ...tradeEntry, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Index</label>
                <select
                  value={tradeEntry.index}
                  onChange={(e) => setTradeEntry({ ...tradeEntry, index: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  {Object.keys(INDICES).map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Strategy</label>
                <input
                  type="text"
                  value={tradeEntry.strategy}
                  onChange={(e) => setTradeEntry({ ...tradeEntry, strategy: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Net P&amp;L (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="-2500 or 4000"
                  value={tradeEntry.pnl}
                  onChange={(e) => setTradeEntry({ ...tradeEntry, pnl: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Execution Notes</label>
                <input
                  type="text"
                  placeholder="Rule adherence / SL note"
                  value={tradeEntry.notes}
                  onChange={(e) => setTradeEntry({ ...tradeEntry, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Log Trade</span>
              </button>
            </form>

            {/* Journal Ledger Table */}
            <div className="bg-slate-900/85 border border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="p-3">Date</th>
                    <th className="p-3">Index</th>
                    <th className="p-3">Strategy</th>
                    <th className="p-3">Lots</th>
                    <th className="p-3">Net P&amp;L</th>
                    <th className="p-3">Notes</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {journal.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-950/40">
                      <td className="p-3 text-slate-300 whitespace-nowrap">{item.date}</td>
                      <td className="p-3 font-semibold text-white">{item.index}</td>
                      <td className="p-3 text-slate-200">{item.strategy}</td>
                      <td className="p-3 text-slate-300">{item.lots}</td>
                      <td
                        className={`p-3 font-bold whitespace-nowrap ${
                          Number(item.pnl) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {Number(item.pnl) >= 0 ? '+' : ''}₹
                        {Number(item.pnl).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 text-slate-400">{item.notes}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteJournalTrade(item.id)}
                          className="text-slate-500 hover:text-rose-400 p-1"
                          title="Delete Entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* ================= COLLABORATE MODAL ================= */}
      {showCollabModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Collaborate / Suggest Framework
              </h3>
              <button
                type="button"
                onClick={() => setShowCollabModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCollabSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={collabName}
                  onChange={(e) => setCollabName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Channel / Handle</label>
                <input
                  type="text"
                  value={collabHandle}
                  onChange={(e) => setCollabHandle(e.target.value)}
                  placeholder="@handle or YouTube URL"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Strategy / Rule Idea
                </label>
                <textarea
                  rows={3}
                  required
                  value={collabIdea}
                  onChange={(e) => setCollabIdea(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                Send via WhatsApp
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-slate-800/80 py-4 px-4 sm:px-6 text-center text-xs text-slate-500">
        {CREATOR_INFO.creditLine} • Educational &amp; Risk Governance Framework Only
      </footer>
    </div>
  );
}