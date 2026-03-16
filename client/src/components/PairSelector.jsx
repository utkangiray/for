const RANGES = [
  { label: "1W",  value: "1w" },
  { label: "1M",  value: "1m" },
  { label: "3M",  value: "3m" },
  { label: "6M",  value: "6m" },
  { label: "ALL", value: "all" },
];

export default function PairSelector({ pairs, activePair, onPairChange, activeRange, onRangeChange }) {
  return (
    <div className="pair-selector">
      <div className="pair-tabs">
        {pairs.map((p) => (
          <button
            key={p}
            className={`tab ${p === activePair ? "active" : ""}`}
            onClick={() => onPairChange(p)}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="range-tabs">
        {RANGES.map((r) => (
          <button
            key={r.value}
            className={`tab tab-sm ${r.value === activeRange ? "active" : ""}`}
            onClick={() => onRangeChange(r.value)}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}
