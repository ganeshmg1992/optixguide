// server.js
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Primary + fallback symbols for all 5 Indian F&O indices
const INDEX_SYMBOLS = {
  NIFTY: ['^NSEI'],
  SENSEX: ['^BSESN'],
  BANKNIFTY: ['^NSEBANK'],
  FINNIFTY: ['NIFTY_FIN_SERVICE.NS', '^CNXFIN'],
  MIDCPNIFTY: ['NIFTY_MID_SELECT.NS', 'NIFTY_MIDCAP_100.NS', '^NSEMDCP50'],
};

async function fetchYahooChart(symbol, range = '3mo', interval = '1d') {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?range=${range}&interval=${interval}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${symbol}`);
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result || !result.indicators?.quote?.[0]?.close?.length) {
    throw new Error(`No chart data for ${symbol}`);
  }
  return result;
}

async function fetchFirstAvailable(symbols, range = '3mo', interval = '1d') {
  let lastErr;
  for (const sym of symbols) {
    try {
      return await fetchYahooChart(sym, range, interval);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

function calcEMA(closes, period = 20) {
  if (!closes.length) return 0;
  const k = 2 / (period + 1);
  let ema = closes[0];
  for (let i = 1; i < closes.length; i++) {
    ema = closes[i] * k + ema * (1 - k);
  }
  return Number(ema.toFixed(2));
}

function calcADX(highs, lows, closes, period = 14) {
  if (closes.length < period * 2) return 18.5;
  const tr = [];
  const plusDM = [];
  const minusDM = [];

  for (let i = 1; i < closes.length; i++) {
    const upMove = highs[i] - highs[i - 1];
    const downMove = lows[i - 1] - lows[i];
    plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    tr.push(
      Math.max(
        highs[i] - lows[i],
        Math.abs(highs[i] - closes[i - 1]),
        Math.abs(lows[i] - closes[i - 1])
      )
    );
  }

  let atr = tr.slice(0, period).reduce((a, b) => a + b, 0);
  let pDM = plusDM.slice(0, period).reduce((a, b) => a + b, 0);
  let mDM = minusDM.slice(0, period).reduce((a, b) => a + b, 0);
  const dxList = [];

  for (let i = period; i < tr.length; i++) {
    atr = atr - atr / period + tr[i];
    pDM = pDM - pDM / period + plusDM[i];
    mDM = mDM - mDM / period + minusDM[i];
    const pDI = (pDM / Math.max(1e-9, atr)) * 100;
    const mDI = (mDM / Math.max(1e-9, atr)) * 100;
    const dx = (Math.abs(pDI - mDI) / Math.max(1e-9, pDI + mDI)) * 100;
    dxList.push(dx);
  }

  let adx = dxList.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < dxList.length; i++) {
    adx = (adx * (period - 1) + dxList[i]) / period;
  }
  return Number(adx.toFixed(1));
}

async function getLiveVix() {
  try {
    const vixData = await fetchFirstAvailable(['^INDIAVIX'], '5d', '1d');
    const vixCloses = vixData.indicators.quote[0].close.filter((v) => v != null);
    const liveVix =
      vixData.meta?.regularMarketPrice || vixCloses[vixCloses.length - 1] || 13.8;
    const prevVix =
      vixData.meta?.previousClose ||
      (vixCloses.length >= 2 ? vixCloses[vixCloses.length - 2] : liveVix);
    const change = Number((liveVix - prevVix).toFixed(2));
    const changePct = Number(((change / Math.max(0.01, prevVix)) * 100).toFixed(2));
    return { vix: Number(liveVix.toFixed(2)), change, changePct };
  } catch {
    return { vix: 13.8, change: 0, changePct: 0 };
  }
}

async function buildIndexPayload(code, vixObj) {
  const symbols = INDEX_SYMBOLS[code];
  const idxData = await fetchFirstAvailable(symbols, '3mo', '1d');
  const quote = idxData.indicators.quote[0];
  const valid = quote.close
    .map((c, i) => ({
      h: quote.high[i],
      l: quote.low[i],
      c,
    }))
    .filter((row) => row.h != null && row.l != null && row.c != null);

  const closes = valid.map((r) => r.c);
  const highs = valid.map((r) => r.h);
  const lows = valid.map((r) => r.l);

  const liveSpot = idxData.meta?.regularMarketPrice || closes[closes.length - 1];
  const prevClose =
    idxData.meta?.previousClose ||
    (closes.length >= 2 ? closes[closes.length - 2] : liveSpot);

  const change = Number((liveSpot - prevClose).toFixed(2));
  const changePct = Number(((change / Math.max(1, prevClose)) * 100).toFixed(2));

  return {
    index: code,
    spot: Number(liveSpot.toFixed(2)),
    change,
    changePct,
    ema: calcEMA(closes, 20),
    adx: calcADX(highs, lows, closes, 14),
    vix: vixObj.vix,
    updatedAt: new Date().toLocaleTimeString('en-IN'),
  };
}

// Fetch all 5 indices + VIX in parallel (powers the Live Ticker Strip)
app.get('/api/market/all', async (req, res) => {
  try {
    const vixObj = await getLiveVix();
    const codes = Object.keys(INDEX_SYMBOLS);
    const entries = await Promise.all(
      codes.map(async (code) => {
        try {
          return [code, await buildIndexPayload(code, vixObj)];
        } catch (err) {
          return [code, { error: err.message }];
        }
      })
    );
    res.json({
      vix: vixObj,
      indices: Object.fromEntries(entries),
      updatedAt: new Date().toLocaleTimeString('en-IN'),
    });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Fetch single index + VIX (powers Stage 2 auto-sync)
app.get('/api/market/:indexCode', async (req, res) => {
  const code = req.params.indexCode.toUpperCase();
  if (!INDEX_SYMBOLS[code]) {
    return res.status(400).json({ error: `Unsupported index: ${code}` });
  }
  try {
    const vixObj = await getLiveVix();
    const payload = await buildIndexPayload(code, vixObj);
    res.json(payload);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`OptixGuide Live Feed Proxy running at http://localhost:${PORT}`);
});