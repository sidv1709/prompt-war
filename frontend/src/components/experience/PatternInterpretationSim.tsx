import { memo, useMemo, useState } from "react";
import type { ExperienceScenario } from "../../types/polaris";
import type { SimulationOutcome } from "./types";

interface PatternInterpretationSimProps {
  scenario: ExperienceScenario;
  onComplete: (outcome: SimulationOutcome) => void;
}

export const PatternInterpretationSim = memo(function PatternInterpretationSim({
  scenario,
  onComplete,
}: PatternInterpretationSimProps) {
  const [activePointIdx, setActivePointIdx] = useState(0);
  const [selectedPatternOptionId, setSelectedPatternOptionId] = useState<
    string | null
  >(null);

  const pi = scenario.patternInterpretation;

  const chart = useMemo(() => {
    if (!pi) return null;
    const values = pi.points.map((p) => p.value);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const pad = Math.max(1, (maxVal - minVal) * 0.28);
    const yMin = minVal - pad;
    const yMax = maxVal + pad;
    const width = 640;
    const height = 225;
    const leftPad = 52;
    const rightPad = 26;
    const topPad = 24;
    const bottomPad = 36;
    const plotW = width - leftPad - rightPad;
    const plotH = height - topPad - bottomPad;

    const coords = pi.points.map((pt, idx) => {
      const x =
        leftPad +
        (pi.points.length === 1
          ? plotW / 2
          : (idx / (pi.points.length - 1)) * plotW);
      const ratio = yMax === yMin ? 0.5 : (pt.value - yMin) / (yMax - yMin);
      const y = topPad + plotH - ratio * plotH;
      return { ...pt, x, y, idx };
    });

    const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(" ");
    const areaPoints =
      coords.length > 0
        ? `${coords[0].x},${topPad + plotH} ${polylinePoints} ${coords[coords.length - 1].x},${topPad + plotH}`
        : "";

    return {
      minVal,
      maxVal,
      width,
      height,
      leftPad,
      rightPad,
      topPad,
      plotH,
      coords,
      polylinePoints,
      areaPoints,
    };
  }, [pi]);

  if (!pi || !chart) return null;

  const activePoint = chart.coords[activePointIdx] ?? chart.coords[0];
  const chosenOption = pi.options.find((o) => o.id === selectedPatternOptionId);

  return (
    <div>
      <div className="exp-scope-wrap">
        <div className="exp-scope-header">
          <span className="exp-scope-title">{pi.datasetTitle}</span>
          <span className="exp-scope-readout tabular-nums">
            {activePoint.label} · <strong>{activePoint.value}</strong>
            {activePoint.note ? ` (${activePoint.note})` : ""}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          className="exp-scope-svg"
          role="img"
          aria-label={pi.datasetTitle}
        >
          <defs>
            <linearGradient id="telemetryFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BCA4F5" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#BCA4F5" stopOpacity="0" />
            </linearGradient>
          </defs>

          <line
            x1={chart.leftPad}
            y1={chart.topPad}
            x2={chart.leftPad}
            y2={chart.topPad + chart.plotH}
            stroke="rgba(245,243,250,0.14)"
          />
          <line
            x1={chart.leftPad}
            y1={chart.topPad + chart.plotH / 2}
            x2={chart.width - chart.rightPad}
            y2={chart.topPad + chart.plotH / 2}
            stroke="rgba(245,243,250,0.06)"
            strokeDasharray="4 4"
          />
          <line
            x1={chart.leftPad}
            y1={chart.topPad + chart.plotH}
            x2={chart.width - chart.rightPad}
            y2={chart.topPad + chart.plotH}
            stroke="rgba(245,243,250,0.14)"
          />

          <line
            x1={activePoint.x}
            y1={chart.topPad}
            x2={activePoint.x}
            y2={chart.topPad + chart.plotH}
            stroke="rgba(188, 164, 245, 0.35)"
            strokeDasharray="3 3"
            style={{ transition: "x1 0.2s ease, x2 0.2s ease" }}
          />

          {chart.areaPoints && (
            <polygon points={chart.areaPoints} fill="url(#telemetryFill)" />
          )}

          <polyline
            fill="none"
            stroke="#A2BFE8"
            strokeWidth="2.2"
            points={chart.polylinePoints}
          />

          {chart.coords.map((pt) => {
            const isSelected = pt.idx === activePointIdx;
            const hasNote = Boolean(pt.note);
            return (
              <g
                key={pt.label}
                style={{ cursor: "pointer" }}
                onClick={() => setActivePointIdx(pt.idx)}
                onMouseEnter={() => setActivePointIdx(pt.idx)}
              >
                <circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />
                {hasNote && !isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={9.5}
                    fill="none"
                    stroke="rgba(162, 191, 232, 0.36)"
                    strokeDasharray="2 2"
                  />
                )}
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={13}
                    fill="rgba(188, 164, 245, 0.22)"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 6.5 : 4.4}
                  fill={isSelected ? "#BCA4F5" : "#A2BFE8"}
                  stroke="#030305"
                  strokeWidth="1.8"
                />
                <text
                  x={pt.x}
                  y={chart.height - 10}
                  textAnchor="middle"
                  fill={isSelected ? "#F5F3FA" : "#A5A2B2"}
                  fontSize="11.5"
                  fontWeight={isSelected ? "600" : "400"}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}

          <text
            x={chart.leftPad - 8}
            y={chart.topPad + 9}
            textAnchor="end"
            fill="#A5A2B2"
            fontSize="10.5"
          >
            {chart.maxVal}
          </text>
          <text
            x={chart.leftPad - 8}
            y={chart.topPad + chart.plotH}
            textAnchor="end"
            fill="#A5A2B2"
            fontSize="10.5"
          >
            {chart.minVal}
          </text>
        </svg>

        <div className="segmented-bar" style={{ marginTop: "0.7rem" }}>
          {pi.points.map((pt, idx) => (
            <button
              key={pt.label}
              type="button"
              className={`segmented-btn tabular-nums${idx === activePointIdx ? " is-active" : ""}`}
              onClick={() => setActivePointIdx(idx)}
            >
              {pt.label}: {pt.value}
            </button>
          ))}
        </div>
      </div>

      <hr className="hairline-divider" />

      <p className="exp-prompt-question">{pi.question}</p>
      <div className="exp-choice-stack">
        {pi.options.map((opt) => {
          const isChosen = selectedPatternOptionId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={isChosen}
              className={`exp-game-choice${isChosen ? " is-selected" : ""}`}
              onClick={() => setSelectedPatternOptionId(opt.id)}
            >
              <div className="exp-choice-title">{opt.label}</div>
              {isChosen && (
                <p className="exp-choice-feedback">
                  <strong style={{ color: "var(--accent-secondary)", fontWeight: 500 }}>
                    {opt.isReasonable
                      ? "Fits the signal: "
                      : "Look closer at the curve: "}
                  </strong>
                  {opt.feedback}
                </p>
              )}
            </button>
          );
        })}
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
          disabled={!chosenOption}
          onClick={() =>
            onComplete({
              completed: true,
              skipped: false,
              skills: [
                "Pattern recognition",
                "Evidence-based reasoning",
                "Data literacy",
              ],
              summary: `Explored ${pi.datasetTitle} and tested hypothesis: "${chosenOption!.label}".`,
            })
          }
        >
          Record Observation
        </button>
      </div>
    </div>
  );
});
