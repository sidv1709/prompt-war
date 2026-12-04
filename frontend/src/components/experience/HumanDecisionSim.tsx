import { memo, useState } from "react";
import type { ExperienceScenario } from "../../types/polaris";
import type { SimulationOutcome } from "./types";

interface HumanDecisionSimProps {
  scenario: ExperienceScenario;
  onComplete: (outcome: SimulationOutcome) => void;
}

export const HumanDecisionSim = memo(function HumanDecisionSim({
  scenario,
  onComplete,
}: HumanDecisionSimProps) {
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(
    null
  );
  const hd = scenario.humanDecision;
  if (!hd) return null;

  const chosen = hd.options.find((o) => o.id === selectedDecisionId);
  const chosenIdx = hd.options.findIndex((o) => o.id === selectedDecisionId);

  return (
    <div>
      <div className="exp-human-grid">
        <div className="exp-human-orbit">
          <svg
            viewBox="0 0 280 180"
            style={{ width: "100%", height: "auto", display: "block" }}
            role="img"
            aria-label={`Stakeholders: ${hd.stakeholders.join(", ")}`}
          >
            <circle
              cx="140"
              cy="90"
              r="56"
              fill="none"
              stroke={
                chosen
                  ? "rgba(188, 164, 245, 0.34)"
                  : "rgba(188, 164, 245, 0.16)"
              }
              strokeDasharray="3 4"
              style={{ transition: "stroke 0.3s ease" }}
            />
            {chosen && (
              <circle
                cx="140"
                cy="90"
                r="24"
                fill="rgba(188, 164, 245, 0.14)"
                stroke="rgba(188, 164, 245, 0.4)"
                strokeWidth="1"
              />
            )}
            <circle
              cx="140"
              cy="90"
              r={chosen ? 9 : 7}
              fill={chosen ? "#F5F3FA" : "#BCA4F5"}
              style={{ transition: "fill 0.28s ease" }}
            />
            {hd.stakeholders.slice(0, 5).map((person, idx, list) => {
              const angle = (idx / list.length) * Math.PI * 2 - Math.PI / 2;
              const x = 140 + Math.cos(angle) * 56;
              const y = 90 + Math.sin(angle) * 56;
              const labelX = 140 + Math.cos(angle) * 76;
              const labelY = 90 + Math.sin(angle) * 70;
              const emphasized =
                chosenIdx >= 0 &&
                (idx === chosenIdx % list.length ||
                  idx === (chosenIdx + 1) % list.length);
              return (
                <g key={person}>
                  <line
                    x1="140"
                    y1="90"
                    x2={x}
                    y2={y}
                    stroke={
                      emphasized
                        ? "rgba(188, 164, 245, 0.8)"
                        : "rgba(162, 191, 232, 0.32)"
                    }
                    strokeWidth={emphasized ? 1.6 : 1}
                    style={{ transition: "stroke 0.28s ease, stroke-width 0.28s ease" }}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={emphasized ? 6 : 4.2}
                    fill={emphasized ? "#BCA4F5" : "#A2BFE8"}
                    style={{ transition: "fill 0.28s ease" }}
                  />
                  <text
                    x={labelX}
                    y={labelY + 4}
                    textAnchor={
                      Math.cos(angle) > 0.25
                        ? "start"
                        : Math.cos(angle) < -0.25
                          ? "end"
                          : "middle"
                    }
                    fill={emphasized ? "#F5F3FA" : "#A5A2B2"}
                    fontSize="10.5"
                    fontWeight={emphasized ? "600" : "400"}
                  >
                    {person}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div>
          <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>
            Dilemma
          </p>
          <p className="exp-dilemma-copy">{hd.dilemma}</p>

          {chosen && (
            <div className="exp-consequence-reveal" role="status">
              <div>
                <strong
                  style={{ color: "var(--accent-secondary)", fontWeight: 500 }}
                >
                  Trade-off:{" "}
                </strong>
                <span className="text-muted">{chosen.tradeoff}</span>
              </div>
              <div style={{ marginTop: "0.35rem" }}>
                <strong style={{ color: "var(--accent-primary)", fontWeight: 500 }}>
                  Impact:{" "}
                </strong>
                <span>{chosen.insight}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="exp-choice-stack">
        {hd.options.map((opt) => {
          const isChosen = selectedDecisionId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={isChosen}
              className={`exp-game-choice${isChosen ? " is-selected" : ""}`}
              onClick={() => setSelectedDecisionId(opt.id)}
            >
              <div className="exp-choice-title">{opt.label}</div>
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
          disabled={!chosen}
          onClick={() =>
            onComplete({
              completed: true,
              skipped: false,
              skills: [
                "Stakeholder empathy",
                "Trade-off analysis",
                "Decision judgment",
              ],
              summary: `Weighed competing human needs in ${scenario.title} and chose: "${chosen!.label}".`,
            })
          }
        >
          Confirm Approach
        </button>
      </div>
    </div>
  );
});
