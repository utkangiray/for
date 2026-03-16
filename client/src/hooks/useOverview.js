import { useState, useEffect, useCallback, useRef } from "react";
import { fetchLatestSignals, fetchCurrentPrices } from "../services/api";

const POLL_MS = 60_000; // 1 minute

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
