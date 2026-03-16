const BASE = "/api";

export async function fetchCandles(pair, range = "1d") {
  const res = await fetch(`${BASE}/candles?pair=${encodeURIComponent(pair)}&range=${range}`);
  if (!res.ok) throw new Error(`Failed to fetch candles: ${res.status}`);
  return res.json();
}

export async function fetchSignals(pair, limit = 50) {
  const res = await fetch(`${BASE}/signals?pair=${encodeURIComponent(pair)}&limit=${limit}`);
  if (!res.ok) throw new Error(`Failed to fetch signals: ${res.status}`);
  return res.json();
}

export async function fetchPairs() {
  const res = await fetch(`${BASE}/pairs`);
  if (!res.ok) throw new Error(`Failed to fetch pairs: ${res.status}`);
  return res.json();
}

export async function fetchLatestSignals() {
  const res = await fetch(`${BASE}/latest-signals`);
  if (!res.ok) throw new Error(`Failed to fetch latest signals: ${res.status}`);
  return res.json();
}

export async function fetchCurrentPrices() {
  const res = await fetch(`${BASE}/current-prices`);
  if (!res.ok) throw new Error(`Failed to fetch current prices: ${res.status}`);
  return res.json();
}
