import { memo, useState } from "react";
import type { ExperienceScenario } from "../../types/polaris";
import type { SimulationOutcome } from "./types";

const ALLOCATION_COLORS = [
  "#BCA4F5",
  "#A2BFE8",
  "#7FD1B9",
  "#E5B98A",
  "#D99CE0",
];

interface ResourceAllocationSimProps {
  scenario: ExperienceScenario;
  onComplete: (outcome: SimulationOutcome) => void;
}

export const ResourceAllocationSim = memo(function ResourceAllocationSim({
  scenario,
  onComplete,
}: ResourceAllocationSimProps) {
  const ra = scenario.resourceAllocation;

  const [allocations, setAllocations] = useState<Record<string, number>>(() => {
    if (!ra) return {};
    const initial: Record<string, number> = {};
    const cats = ra.categories;
    const evenShare = Math.floor(ra.totalBudget / Math.max(1, cats.length));
    cats.forEach((cat, idx) => {
      initial[cat.id] =
        idx === 0
          ? ra.totalBudget - evenShare * (cats.length - 1)
          : evenShare;
    });
    return initial;
  });

  if (!ra) return null;

  const totalAllocated = ra.categories.reduce(
    (sum, cat) => sum + (allocations[cat.id] ?? 0),
    0
  );
  const remaining = ra.totalBudget - totalAllocated;
  const allAboveMin = ra.categories.every(
    (cat) => (allocations[cat.id] ?? 0) >= cat.recommendedMin
  );
  const validTotal = totalAllocated === ra.totalBudget;

  const r = 46;
  const c = 2 * Math.PI * r;
  let offsetAcc = 0;
  const ringSegments = ra.categories.map((cat, idx) => {
    const val = allocations[cat.id] ?? 0;
    const frac = ra.totalBudget > 0 ? Math.max(0, val / ra.totalBudget) : 0;
    const dashLen = Math.min(c, frac * c);
    const seg = {
      id: cat.id,
      color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
      dashArray: `${dashLen} ${Math.max(0, c - dashLen)}`,
      dashOffset: -offsetAcc,
    };
    offsetAcc += dashLen;
    return seg;
  });

  const handleAutoBalance = () => {
    if (ra.categories.length === 0 || remaining === 0) return;
    const next = { ...allocations };
    const sorted = [...ra.categories].sort((a, b) => {
      const aGap = a.recommendedMin - (next[a.id] ?? 0);
      const bGap = b.recommendedMin - (next[b.id] ?? 0);
      return remaining > 0 ? bGap - aGap : aGap - bGap;
    });
    const target = sorted[0];
    const currentVal = next[target.id] ?? 0;
    next[target.id] = Math.max(
      0,
      Math.min(ra.totalBudget, currentVal + remaining)
    );
    setAllocations(next);
  };

  return (
    <div>
      <div className="exp-resource-grid">
        <div className="exp-resource-visual">
          <div className="exp-ring-wrap">
            <svg viewBox="0 0 120 120" className="exp-ring-svg" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke="rgba(255,255,255,0.07)"
                strokeWidth="8"
              />
              {ringSegments.map((seg) => (
                <circle
                  key={seg.id}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="8"
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  transform="rotate(-90 60 60)"
                  style={{
                    transition:
                      "stroke-dasharray 0.25s ease, stroke-dashoffset 0.25s ease",
                  }}
                />
              ))}
              <text
                x="60"
                y="57"
                textAnchor="middle"
                fill="#F5F3FA"
                fontSize="16"
                fontWeight="600"
                className="tabular-nums"
              >
                {totalAllocated}
              </text>
              <text
                x="60"
                y="72"
                textAnchor="middle"
                fill="#A5A2B2"
                fontSize="9"
                className="tabular-nums"
              >
                / {ra.totalBudget} {ra.unitLabel}
              </text>
            </svg>

            <div className="exp-ring-status">
              <span
                className="tabular-nums"
                style={{
                  fontSize: "0.84rem",
                  color:
                    remaining === 0
                      ? "var(--accent-secondary)"
                      : remaining < 0
                        ? "#e89cb2"
                        : "var(--text-primary)",
                }}
              >
                {remaining === 0
                  ? "Orbit balanced"
                  : remaining > 0
                    ? `${remaining} ${ra.unitLabel} unassigned`
                    : `Over by ${Math.abs(remaining)} ${ra.unitLabel}`}
              </span>
              {remaining !== 0 && (
                <button
                  type="button"
                  className="nav-quiet-btn"
                  style={{ padding: "0.2rem 0", color: "var(--accent-primary)" }}
                  onClick={handleAutoBalance}
                >
                  Auto-balance remaining
                </button>
              )}
            </div>
          </div>

          <div className="stacked-allocation" aria-hidden="true">
            {ra.categories.map((cat, idx) => {
              const val = allocations[cat.id] ?? 0;
              const widthPct =
                ra.totalBudget > 0
                  ? Math.max(0, (val / ra.totalBudget) * 100)
                  : 0;
              return (
                <div
                  key={cat.id}
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor:
                      ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
                    transition: "width 0.22s ease",
                  }}
                />
              );
            })}
          </div>
        </div>

        <div className="exp-slider-list">
          {ra.categories.map((cat, idx) => {
            const val = allocations[cat.id] ?? 0;
            const meetsMin = val >= cat.recommendedMin;
            const accentColor =
              ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length];
            const pct = ra.totalBudget > 0 ? (val / ra.totalBudget) * 100 : 0;
            const minPct =
              ra.totalBudget > 0
                ? (cat.recommendedMin / ra.totalBudget) * 100
                : 0;

            return (
              <div key={cat.id} className="exp-slider-row">
                <div className="exp-slider-head">
                  <label htmlFor={`slider-${cat.id}`} className="exp-slider-name">
                    <span
                      className="stacked-swatch"
                      style={{ backgroundColor: accentColor }}
                    />
                    <span>{cat.name}</span>
                  </label>
                  <span className="tabular-nums exp-slider-readout">
                    <strong>{val}</strong> {ra.unitLabel}
                    <span aria-hidden="true"> · </span>
                    <span
                      style={{
                        color: meetsMin
                          ? "var(--accent-secondary)"
                          : "var(--text-secondary)",
                      }}
                    >
                      {meetsMin ? "Covered" : `Floor ${cat.recommendedMin}`}
                    </span>
                  </span>
                </div>

                <p className="exp-slider-desc">
                  {cat.impactArea} — {cat.description}
                </p>

                <div className="exp-slider-track-wrap">
                  <input
                    id={`slider-${cat.id}`}
                    type="range"
                    min={0}
                    max={ra.totalBudget}
                    step={5}
                    value={val}
                    className="range-slider"
                    style={{ accentColor }}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setAllocations((prev) => ({ ...prev, [cat.id]: nextVal }));
                    }}
                  />
                  <div className="exp-floor-bar" aria-hidden="true">
                    <span
                      className="exp-floor-fill"
                      style={{
                        width: `${Math.min(100, pct)}%`,
                        backgroundColor: accentColor,
                      }}
                    />
                    <span
                      className="exp-floor-tick"
                      style={{ left: `${Math.min(100, minPct)}%` }}
                      title={`Suggested floor: ${cat.recommendedMin}`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="stage-footer">
        <button
          type="button"
          className="btn-ghost"
          onClick={() =>
            onComplete({
              completed: false,
              skipped: true,
              skills: [],
              summary: `Skipped ${scenario.title}.`,
            })
          }
        >
          Skip Simulation
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={!validTotal}
          onClick={() =>
            onComplete({
              completed: true,
              skipped: false,
              skills: [
                "Trade-off prioritization",
                "Resource planning",
                "Systems stewardship",
              ],
              summary: `Balanced ${ra.totalBudget} ${ra.unitLabel} across ${ra.categories.length} priorities${allAboveMin ? " while keeping every baseline covered." : "."}`,
            })
          }
        >
          Lock In Allocation
        </button>
      </div>
    </div>
  );
});
