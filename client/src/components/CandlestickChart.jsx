import { useEffect, useRef } from "react";
import { createChart, ColorType, CandlestickSeries, LineSeries, createSeriesMarkers } from "lightweight-charts";

const TZ_OFFSET = 3 * 3600; // Istanbul UTC+3

const CHART_COLORS = {
  background: "#131722",
  text: "#d1d4dc",
  grid: "#1e222d",
  upColor: "#26a69a",
  downColor: "#ef5350",
  buyMarker: "#26a69a",
  sellMarker: "#ef5350",
  bbUpper: "rgba(100, 149, 237, 0.6)",
  bbMiddle: "rgba(100, 149, 237, 0.9)",
  bbLower: "rgba(100, 149, 237, 0.6)",
};

function computeBollingerBands(candles, period = 20, multiplier = 2) {
  const result = [];
  for (let i = period - 1; i < candles.length; i++) {
    const slice = candles.slice(i - period + 1, i + 1);
    const closes = slice.map((c) => c.close);
    const mean = closes.reduce((a, b) => a + b, 0) / period;
    const variance = closes.reduce((a, b) => a + (b - mean) ** 2, 0) / period;
    const std = Math.sqrt(variance);
    result.push({
      time: candles[i].time,
      upper: mean + multiplier * std,
      middle: mean,
      lower: mean - multiplier * std,
    });
  }
  return result;
}

export default function CandlestickChart({ candles, signals }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const bbUpperRef = useRef(null);
  const bbMiddleRef = useRef(null);
  const bbLowerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: CHART_COLORS.background },
        textColor: CHART_COLORS.text,
      },
      grid: {
        vertLines: { color: CHART_COLORS.grid },
        horzLines: { color: CHART_COLORS.grid },
      },
      width: containerRef.current.clientWidth,
      height: 500,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 5,
      },
      localization: { dateFormat: "yyyy-MM-dd" },
      crosshair: { mode: 0 },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: CHART_COLORS.upColor,
      downColor: CHART_COLORS.downColor,
      borderDownColor: CHART_COLORS.downColor,
      borderUpColor: CHART_COLORS.upColor,
      wickDownColor: CHART_COLORS.downColor,
      wickUpColor: CHART_COLORS.upColor,
      priceFormat: { type: "price", precision: 5, minMove: 0.00001 },
    });

    const bbUpper = chart.addSeries(LineSeries, {
      color: CHART_COLORS.bbUpper,
      lineWidth: 1,
      lineStyle: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      priceFormat: { type: "price", precision: 5, minMove: 0.00001 },
    });
    const bbMiddle = chart.addSeries(LineSeries, {
      color: CHART_COLORS.bbMiddle,
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      priceFormat: { type: "price", precision: 5, minMove: 0.00001 },
    });
    const bbLower = chart.addSeries(LineSeries, {
      color: CHART_COLORS.bbLower,
      lineWidth: 1,
      lineStyle: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      priceFormat: { type: "price", precision: 5, minMove: 0.00001 },
    });

    chartRef.current = chart;
    seriesRef.current = series;
    bbUpperRef.current = bbUpper;
    bbMiddleRef.current = bbMiddle;
    bbLowerRef.current = bbLower;

    const handleResize = () => {
      chart.applyOptions({ width: containerRef.current.clientWidth });
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      bbUpperRef.current = null;
      bbMiddleRef.current = null;
      bbLowerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return;

    const chartData = candles.map((c) => ({
      time: Number(c.time) + TZ_OFFSET,
      open: parseFloat(c.open),
      high: parseFloat(c.high),
      low: parseFloat(c.low),
      close: parseFloat(c.close),
    }));

    seriesRef.current.setData(chartData);

    const bb = computeBollingerBands(chartData);
    bbUpperRef.current?.setData(bb.map((b) => ({ time: b.time, value: b.upper })));
    bbMiddleRef.current?.setData(bb.map((b) => ({ time: b.time, value: b.middle })));
    bbLowerRef.current?.setData(bb.map((b) => ({ time: b.time, value: b.lower })));

    if (signals.length > 0) {
      const markers = signals
        .map((s) => ({
          time: Number(s.time) + TZ_OFFSET,
          position: s.direction === "BUY" ? "belowBar" : "aboveBar",
          color: s.direction === "BUY" ? CHART_COLORS.buyMarker : CHART_COLORS.sellMarker,
          shape: s.direction === "BUY" ? "arrowUp" : "arrowDown",
          text: s.direction,
        }))
        .sort((a, b) => a.time - b.time);

      createSeriesMarkers(seriesRef.current, markers);
    }

    chartRef.current?.timeScale().fitContent();
  }, [candles, signals]);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", borderRadius: "8px", overflow: "hidden" }}
    />
  );
}
