import { memo, useMemo, useState } from "react";
import type { ExperienceScenario } from "../../types/polaris";
import type { SimulationOutcome } from "./types";

interface DesignPlanningSimProps {
  scenario: ExperienceScenario;
  onComplete: (outcome: SimulationOutcome) => void;
}

export const DesignPlanningSim = memo(function DesignPlanningSim({
  scenario,
  onComplete,
}: DesignPlanningSimProps) {
  const [selectedFeatureIds, setSelectedFeatureIds] = useState<string[]>([]);
  const dc = scenario.designChallenge;

  const selectedFeatures = useMemo(
    () => (dc ? dc.features.filter((f) => selectedFeatureIds.includes(f.id)) : []),
    [dc, selectedFeatureIds]
  );

  if (!dc) return null;
  const usedBudget = selectedFeatures.reduce((acc, f) => acc + f.cost, 0);
  const remaining = dc.budgetPoints - usedBudget;
  const energyRatio =
    dc.budgetPoints > 0 ? Math.min(1, usedBudget / dc.budgetPoints) : 0;
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - energyRatio);

  const toggleFeature = (id: string, cost: number) => {
    if (selectedFeatureIds.includes(id)) {
      setSelectedFeatureIds((prev) => prev.filter((item) => item !== id));
      return;
    }
    if (
      selectedFeatureIds.length >= dc.maxSlots ||
      usedBudget + cost > dc.budgetPoints
    ) {
      return;
    }
    setSelectedFeatureIds((prev) => [...prev, id]);
  };

  const activeQualities = Array.from(
    new Set(selectedFeatures.map((f) => f.impactTag))
  );

  const slotCount = dc.maxSlots;
  const previewCx = 190;
  const previewCy = 150;
  const orbitR = 96;

  return (
    <div>
      <div className="exp-design-grid">
        <div className="exp-preview-stage">
          <div className="exp-preview-hud">
            <span className="tabular-nums">
              Energy <strong>{usedBudget}</strong> / {dc.budgetPoints} pts
            </span>
            <span className="tabular-nums text-muted">
              {selectedFeatureIds.length} / {dc.maxSlots} modules
            </span>
          </div>

          <div className="exp-blueprint-canvas">
            <svg
              viewBox="0 0 380 300"
              className="exp-blueprint-svg"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="bpCoreGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#BCA4F5" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#BCA4F5" stopOpacity="0" />
                </radialGradient>
              </defs>

              <circle
                cx={previewCx}
                cy={previewCy}
                r={orbitR}
                fill="none"
                stroke="rgba(162, 191, 232, 0.14)"
                strokeDasharray="3 5"
              />
              <circle cx={previewCx} cy={previewCy} r={62} fill="url(#bpCoreGlow)" />

              <circle
                cx={previewCx}
                cy={previewCy}
                r={ringRadius}
                fill="rgba(8, 8, 14, 0.85)"
                stroke="rgba(188, 164, 245, 0.16)"
                strokeWidth="3.5"
              />
              <circle
                cx={previewCx}
                cy={previewCy}
                r={ringRadius}
                fill="none"
                stroke={remaining === 0 ? "#7FD1B9" : "#BCA4F5"}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                transform={`rotate(-90 ${previewCx} ${previewCy})`}
                style={{
                  transition:
                    "stroke-dashoffset 0.34s var(--ease-cinematic), stroke 0.25s ease",
                }}
              />

              <text
                x={previewCx}
                y={previewCy - 2}
                textAnchor="middle"
                fill="#F5F3FA"
                fontSize="15"
                fontWeight="600"
                className="tabular-nums"
              >
                {remaining}
              </text>
              <text
                x={previewCx}
                y={previewCy + 14}
                textAnchor="middle"
                fill="#A5A2B2"
                fontSize="9.5"
              >
                pts left
              </text>

              {Array.from({ length: slotCount }).map((_, idx) => {
                const angle =
                  (idx / Math.max(1, slotCount)) * Math.PI * 2 - Math.PI / 2;
                const sx = previewCx + Math.cos(angle) * orbitR;
                const sy = previewCy + Math.sin(angle) * orbitR;
                const feat = selectedFeatures[idx];
                return (
                  <line
                    key={idx}
                    x1={previewCx + Math.cos(angle) * (ringRadius + 4)}
                    y1={previewCy + Math.sin(angle) * (ringRadius + 4)}
                    x2={sx}
                    y2={sy}
                    stroke={
                      feat
                        ? "rgba(188, 164, 245, 0.72)"
                        : "rgba(162, 191, 232, 0.14)"
                    }
                    strokeWidth={feat ? 1.8 : 1}
                    strokeDasharray={feat ? undefined : "3 4"}
                    style={{ transition: "stroke 0.28s ease, stroke-width 0.28s ease" }}
                  />
                );
              })}
            </svg>

            {Array.from({ length: slotCount }).map((_, idx) => {
              const angle =
                (idx / Math.max(1, slotCount)) * Math.PI * 2 - Math.PI / 2;
              const leftPct =
                ((previewCx + Math.cos(angle) * orbitR) / 380) * 100;
              const topPct =
                ((previewCy + Math.sin(angle) * orbitR) / 300) * 100;
              const feat = selectedFeatures[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!feat}
                  aria-label={
                    feat
                      ? `Remove ${feat.name} from blueprint`
                      : `Empty slot ${idx + 1}`
                  }
                  className={`exp-blueprint-node${feat ? " is-filled" : ""}`}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                  }}
                  onClick={() => feat && toggleFeature(feat.id, feat.cost)}
                >
                  {feat ? (
                    <>
                      <span className="exp-blueprint-node-tag">
                        {feat.impactTag}
                      </span>
                      <span className="exp-blueprint-node-name">{feat.name}</span>
                    </>
                  ) : (
                    <span className="exp-blueprint-node-empty">
                      + Slot {idx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="exp-qualities-line">
            {activeQualities.length > 0 ? (
              <>
                <span className="text-muted">Live profile:</span>
                <span>{activeQualities.join(" · ")}</span>
              </>
            ) : (
              <span className="text-muted">
                Pick modules to illuminate your live blueprint.
              </span>
            )}
          </div>
        </div>

        <div className="exp-module-list">
          {dc.features.map((feat) => {
            const isSelected = selectedFeatureIds.includes(feat.id);
            const blocked =
              !isSelected &&
              (selectedFeatureIds.length >= dc.maxSlots ||
                usedBudget + feat.cost > dc.budgetPoints);
            return (
              <button
                key={feat.id}
                type="button"
                aria-pressed={isSelected}
                disabled={blocked}
                className={`exp-game-choice${isSelected ? " is-selected" : ""}`}
                onClick={() => toggleFeature(feat.id, feat.cost)}
              >
                <div className="exp-game-choice-top">
                  <span className="exp-choice-title">{feat.name}</span>
                  <span className="exp-choice-metric tabular-nums">
                    {feat.cost} pts
                  </span>
                </div>
                <div className="exp-choice-meta">
                  <span style={{ color: "var(--accent-secondary)" }}>
                    {feat.impactTag}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-muted">{feat.description}</span>
                </div>
              </button>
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
          disabled={selectedFeatureIds.length === 0}
          onClick={() => {
            const chosenNames = selectedFeatures.map((f) => f.name);
            const skills = Array.from(
              new Set(selectedFeatures.map((f) => f.impactTag))
            );
            onComplete({
              completed: true,
              skipped: false,
              skills: ["Constraint balancing", ...skills].slice(0, 4),
              summary: `Assembled a ${usedBudget}/${dc.budgetPoints} pt blueprint combining ${chosenNames.join(", ")}.`,
            });
          }}
        >
          Lock In Blueprint
        </button>
      </div>
    </div>
  );
});
