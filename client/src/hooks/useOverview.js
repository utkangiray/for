import { useState, useEffect, useCallback, useRef } from "react";
import { fetchLatestSignals, fetchCurrentPrices } from "../services/api";

const POLL_MS = 60_000; // 1 minute

function playSignalSound(direction) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const frequencies = direction === "BUY" ? [523, 659, 784] : [784, 659, 523];
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.3);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.3);
    });
  } catch (_) {}
}

export function useOverview() {
  const [signals, setSignals] = useState([]);
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const prevSignalIds = useRef({});

  const load = useCallback(async () => {
    try {
      const [sigs, priceList] = await Promise.all([
        fetchLatestSignals(),
        fetchCurrentPrices(),
      ]);

      // Browser notifications for new signals
      if (Notification.permission === "granted") {
        for (const s of sigs) {
          const prev = prevSignalIds.current[s.pair];
          if (prev !== undefined && prev !== s.id) {
            new Notification(`Forex Signal: ${s.pair}`, {
              body: `${s.direction} @ ${Number(s.price).toFixed(5)} | Strength: ${"★".repeat(s.strength || 1)}`,
            });
            playSignalSound(s.direction);
          }
          prevSignalIds.current[s.pair] = s.id;
        }
      } else {
        for (const s of sigs) {
          prevSignalIds.current[s.pair] = s.id;
        }
      }

      setSignals(sigs);
      const priceMap = {};
      for (const p of priceList) priceMap[p.pair] = Number(p.price);
      setPrices(priceMap);
    } catch (err) {
      console.error("[useOverview] fetch failed:", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  return { signals, prices, loading, refresh: load };
}
