import { useState, type ReactNode } from "react";
import { STAGE_ORDER } from "../services/storage";
import type { JourneyStage } from "../types/polaris";

interface StarfieldShellProps {
  currentStage: JourneyStage;
  highestStageIndex: number;
  isDemoMode: boolean;
  animateStarfieldIntro?: boolean;
  isTransitioning?: boolean;
  onNavigate: (stage: JourneyStage) => void;
  onExitDemo: () => void;
  onResetJourney: () => void;
  children: ReactNode;
}

const JOURNEY_STAGES: JourneyStage[] = STAGE_ORDER.filter(
  (s) => s !== "arrival"
);

const STAGE_LABELS: Record<JourneyStage, string> = {
  arrival: "Arrival",
  understand: "Understand",
  constellation: "Constellation",
  intersection: "Intersections",
  experience: "Experience",
  reflection: "Reflection",
  pathways: "Pathways",
  trajectory: "Trajectory",
};

const STARS = Array.from({ length: 54 }, (_, idx) => {
  const left = ((idx * 41 + 7) % 98) + 1;
  const top = ((idx * 59 + 13) % 96) + 2;
  const layer = idx % 7 === 0 ? "is-near" : idx % 3 === 0 ? "is-mid" : "is-far";
  const size = layer === "is-near" ? 2.5 : layer === "is-mid" ? 1.8 : 1.2;
  const duration = 5 + (idx % 6);
  const delay = (idx % 7) * 0.55;
  return { id: idx, left, top, layer, size, duration, delay };
});

export function StarfieldShell({
  currentStage,
  highestStageIndex,
  isDemoMode,
  animateStarfieldIntro = false,
  isTransitioning = false,
  onNavigate,
  onExitDemo,
  onResetJourney,
  children,
}: StarfieldShellProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const isArrival = currentStage === "arrival";
  const isWideSky =
    currentStage === "constellation" || currentStage === "intersection";

  return (
    <div className="polaris-shell">
      <div
        className={`polaris-ambient${animateStarfieldIntro ? " is-intro-fade" : ""}`}
        aria-hidden="true"
      />
      <div
        className={`polaris-starfield${animateStarfieldIntro ? " is-intro-fade" : ""}`}
        aria-hidden="true"
      >
        {STARS.map((star) => (
          <span
            key={star.id}
            className={`polaris-star ${star.layer}`}
            style={
              {
                left: `${star.left}%`,
                top: `${star.top}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                "--twinkle-duration": `${star.duration}s`,
                "--twinkle-delay": `${star.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {!isArrival && (
        <header className="journey-nav">
          <div className="journey-nav-inner">
            <button
              type="button"
              className="nav-brand"
              onClick={() => onNavigate("arrival")}
              title="Return to Arrival"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
                  fill="#BCA4F5"
                />
              </svg>
              <span className="nav-brand-text">Polaris</span>
            </button>

            <nav className="journey-track" aria-label="Exploration journey">
              {JOURNEY_STAGES.map((stage, i) => {
                const fullIdx = STAGE_ORDER.indexOf(stage);
                const unlocked = fullIdx <= highestStageIndex;
                const isActive = stage === currentStage;
                const isCompleted = fullIdx < highestStageIndex;

                return (
                  <div key={stage} className="journey-node-group">
                    {i > 0 && (
                      <span
                        aria-hidden="true"
                        className={`journey-connector${fullIdx <= highestStageIndex ? " is-lit" : ""}`}
                      />
                    )}
                    <button
                      type="button"
                      disabled={!unlocked}
                      title={
                        unlocked
                          ? STAGE_LABELS[stage]
                          : `${STAGE_LABELS[stage]} (upcoming)`
                      }
                      aria-label={STAGE_LABELS[stage]}
                      aria-current={isActive ? "step" : undefined}
                      className={`journey-node-btn${isActive ? " is-active" : ""}${isCompleted ? " is-completed" : ""}`}
                      onClick={() => onNavigate(stage)}
                    >
                      <span className="journey-pip" aria-hidden="true" />
                      <span className="journey-node-label">
                        {STAGE_LABELS[stage]}
                      </span>
                    </button>
                  </div>
                );
              })}
            </nav>

            <div className="nav-actions">
              {isDemoMode ? (
                <button
                  type="button"
                  className="nav-quiet-btn"
                  onClick={onExitDemo}
                >
                  Exit Sample
                </button>
              ) : (
                <button
                  type="button"
                  className="nav-quiet-btn"
                  onClick={() => setConfirmResetOpen(true)}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      <main
        className={`stage-container${isArrival ? " is-arrival" : ""}${isWideSky ? " is-constellation" : ""}`}
      >
        <div
          key={currentStage}
          className={`stage-transition${isTransitioning ? " is-exiting" : ""}`}
        >
          {children}
        </div>
      </main>

      {confirmResetOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="modal-card">
            <h2 id="reset-dialog-title" className="section-title" style={{ fontSize: "1.35rem" }}>
              Start from a blank sky?
            </h2>
            <p className="text-muted" style={{ margin: "0 0 1.25rem" }}>
              This clears your saved interests, simulations, and weekly plan on
              this device.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setConfirmResetOpen(false)}
              >
                Keep Progress
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setConfirmResetOpen(false);
                  onResetJourney();
                }}
              >
                Reset Journey
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
