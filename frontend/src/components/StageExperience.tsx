import { Suspense, lazy, memo, useEffect, useState } from "react";
import type {
  AISource,
  ExperienceFeedback,
  ExperienceScenario,
  ExperienceType,
} from "../types/polaris";
import { CelestialLoader } from "./CelestialIcons";
import { SourceNotice } from "./SourceNotice";

const DesignPlanningSim = lazy(() =>
  import("./experience/DesignPlanningSim").then((m) => ({
    default: m.DesignPlanningSim,
  }))
);
const HumanDecisionSim = lazy(() =>
  import("./experience/HumanDecisionSim").then((m) => ({
    default: m.HumanDecisionSim,
  }))
);
const LogicPuzzleSim = lazy(() =>
  import("./experience/LogicPuzzleSim").then((m) => ({
    default: m.LogicPuzzleSim,
  }))
);
const PatternInterpretationSim = lazy(() =>
  import("./experience/PatternInterpretationSim").then((m) => ({
    default: m.PatternInterpretationSim,
  }))
);
const ResourceAllocationSim = lazy(() =>
  import("./experience/ResourceAllocationSim").then((m) => ({
    default: m.ResourceAllocationSim,
  }))
);
import type { SimulationOutcome } from "./experience/types";

interface StageExperienceProps {
  scenario?: ExperienceScenario;
  source?: AISource;
  fallbackReason?: string;
  loading: boolean;
  errorMessage: string | null;
  completedCount: number;
  onSwitchType: (type: ExperienceType) => void;
  onSubmitFeedback: (feedback: ExperienceFeedback) => void;
  onBack: () => void;
  onContinueToReflection: () => void;
}

const EXPERIENCE_MODE_LABELS: Array<{
  type: ExperienceType;
  label: string;
  studioName: string;
}> = [
  { type: "design-planning", label: "Design Studio", studioName: "Blueprint Sandbox" },
  { type: "logic-puzzle", label: "Logic Pipeline", studioName: "Signal Sequencer" },
  { type: "resource-allocation", label: "Resource Balance", studioName: "Orbital Budget" },
  { type: "pattern-interpretation", label: "Pattern Scope", studioName: "Telemetry Lab" },
  { type: "human-decision", label: "Human Choices", studioName: "Stakeholder Orbit" },
];

type TriChoice = "yes" | "no" | "not-sure";

export const StageExperience = memo(function StageExperience({
  scenario,
  source,
  fallbackReason,
  loading,
  errorMessage,
  completedCount,
  onSwitchType,
  onSubmitFeedback,
  onBack,
  onContinueToReflection,
}: StageExperienceProps) {
  const [showContextNote, setShowContextNote] = useState(false);
  const [simulationOutcome, setSimulationOutcome] =
    useState<SimulationOutcome | null>(null);
  const [enjoyed, setEnjoyed] = useState<TriChoice>("yes");
  const [learnMore, setLearnMore] = useState<TriChoice>("yes");
  const [challengingInGoodWay, setChallengingInGoodWay] =
    useState<TriChoice>("yes");
  const [interestedAspect, setInterestedAspect] = useState("");
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  useEffect(() => {
    setShowContextNote(false);
    setSimulationOutcome(null);
    setInterestedAspect("");
    setFeedbackSaved(false);
    setEnjoyed("yes");
    setLearnMore("yes");
    setChallengingInGoodWay("yes");
  }, [scenario]);

  const handleSaveFeedback = () => {
    if (!scenario || !simulationOutcome) {
      return;
    }
    onSubmitFeedback({
      experienceId: scenario.id,
      type: scenario.type,
      title: scenario.title,
      completed: simulationOutcome.completed,
      skipped: simulationOutcome.skipped,
      demonstratedSkills: simulationOutcome.skills,
      enjoyed: simulationOutcome.skipped ? "skipped" : enjoyed,
      learnMore: simulationOutcome.skipped ? "skipped" : learnMore,
      challengingInGoodWay: simulationOutcome.skipped
        ? "skipped"
        : challengingInGoodWay,
      interestedAspect: interestedAspect.trim() || undefined,
      outcomeSummary: simulationOutcome.summary,
    });
    setFeedbackSaved(true);
  };

  const activeStudio = EXPERIENCE_MODE_LABELS.find(
    (m) => m.type === scenario?.type
  );

  return (
    <section className="stage-enter">
      <div className="section-heading-row stagger-1">
        <div>
          <p className="eyebrow">
            Step 4 · {activeStudio ? activeStudio.studioName : "Play Before Deciding"}
          </p>
          <h1 className="section-title">
            {scenario ? scenario.title : "Try a hands-on career simulation"}
          </h1>
        </div>
        <span
          key={completedCount}
          className={`text-muted tabular-nums${completedCount > 0 ? " completion-confirm" : ""}`}
          style={{ fontSize: "0.82rem" }}
        >
          Explored: {completedCount}
        </span>
      </div>

      <div
        className="segmented-bar stagger-2"
        role="group"
        aria-label="Experience mode"
        style={{ marginBottom: "0.9rem" }}
      >
        {EXPERIENCE_MODE_LABELS.map((mode) => (
          <button
            key={mode.type}
            type="button"
            disabled={loading}
            className={`segmented-btn${scenario?.type === mode.type ? " is-active" : ""}`}
            onClick={() => onSwitchType(mode.type)}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <div className="stagger-2">
        <SourceNotice source={source} reason={fallbackReason} />
      </div>

      {errorMessage && (
        <div className="banner-notice stagger-2" role="alert">
          <span>{errorMessage}</span>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onSwitchType(scenario?.type ?? "design-planning")}
          >
            Retry
          </button>
        </div>
      )}

      {loading || !scenario ? (
        <CelestialLoader label="Opening your interactive sandbox..." />
      ) : simulationOutcome ? (
        <div className="exp-outcome-reveal stage-enter">
          <p className="eyebrow">
            {simulationOutcome.skipped ? "Skipped" : "Simulation Complete"}
          </p>
          <h2 className="exp-outcome-title">
            {simulationOutcome.skipped
              ? "Notice what doesn't pull you—that's useful too."
              : "How did this kind of thinking feel?"}
          </h2>
          <p
            className="text-muted"
            style={{ margin: "0 0 0.75rem", fontSize: "0.92rem" }}
          >
            {simulationOutcome.summary}
          </p>
          {simulationOutcome.skills.length > 0 && (
            <div className="meta-line" style={{ marginBottom: "1.25rem" }}>
              <span style={{ color: "var(--accent-secondary)" }}>Practiced:</span>
              <span>{simulationOutcome.skills.join(" · ")}</span>
            </div>
          )}

          {!simulationOutcome.skipped && (
            <div className="exp-reflection-form">
              <div>
                <div className="exp-reflection-label">
                  Did you enjoy this kind of problem?
                </div>
                <div className="segmented-bar">
                  {(["yes", "not-sure", "no"] as const).map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      className={`segmented-btn${enjoyed === choice ? " is-active" : ""}`}
                      onClick={() => setEnjoyed(choice)}
                    >
                      {choice === "yes"
                        ? "Yes"
                        : choice === "no"
                          ? "Not really"
                          : "Not sure"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="exp-reflection-label">
                  Would you explore fields that work like this?
                </div>
                <div className="segmented-bar">
                  {(["yes", "not-sure", "no"] as const).map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      className={`segmented-btn${learnMore === choice ? " is-active" : ""}`}
                      onClick={() => setLearnMore(choice)}
                    >
                      {choice === "yes"
                        ? "Yes"
                        : choice === "no"
                          ? "No"
                          : "Maybe"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="exp-reflection-label">
                  How did the challenge feel?
                </div>
                <div className="segmented-bar">
                  {(["yes", "not-sure", "no"] as const).map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      className={`segmented-btn${challengingInGoodWay === choice ? " is-active" : ""}`}
                      onClick={() => setChallengingInGoodWay(choice)}
                    >
                      {choice === "yes"
                        ? "Energizing"
                        : choice === "no"
                          ? "Felt draining"
                          : "In between"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="exp-aspect"
                  className="exp-reflection-label"
                  style={{ display: "block" }}
                >
                  What stood out to you? (Optional)
                </label>
                <input
                  id="exp-aspect"
                  type="text"
                  className="text-input"
                  maxLength={140}
                  value={interestedAspect}
                  onChange={(e) => setInterestedAspect(e.target.value)}
                  placeholder="e.g., balancing trade-offs, spotting the shift"
                />
              </div>
            </div>
          )}

          <div className="stage-footer">
            {!feedbackSaved ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleSaveFeedback}
              >
                Save Reaction
              </button>
            ) : (
              <span
                className="completion-confirm"
                style={{ color: "var(--accent-secondary)", fontSize: "0.86rem" }}
              >
                ✓ Saved to your reflection map.
              </span>
            )}
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  if (!feedbackSaved) {
                    handleSaveFeedback();
                  }
                  const nextIdx =
                    (EXPERIENCE_MODE_LABELS.findIndex(
                      (m) => m.type === scenario.type
                    ) +
                      1) %
                    EXPERIENCE_MODE_LABELS.length;
                  onSwitchType(EXPERIENCE_MODE_LABELS[nextIdx].type);
                }}
              >
                Try Another Sandbox
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  if (!feedbackSaved) {
                    handleSaveFeedback();
                  }
                  onContinueToReflection();
                }}
              >
                See Your Reflection
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div key={scenario.id} className="exp-open-workspace stagger-3">
          <div className="exp-objective-bar">
            <div className="exp-objective-text">
              <span className="exp-objective-tag">{scenario.subtitle}</span>
              <p className="exp-objective-goal">{scenario.goal}</p>
            </div>
            {scenario.context && (
              <button
                type="button"
                className="nav-quiet-btn"
                aria-expanded={showContextNote}
                onClick={() => setShowContextNote((prev) => !prev)}
              >
                {showContextNote ? "Hide note" : "Scenario note"}
              </button>
            )}
          </div>

          {scenario.context && (
            <div
              className={`accordion-panel${showContextNote ? " is-open" : ""}`}
              aria-hidden={!showContextNote}
            >
              <div className="accordion-panel-inner">
                <p className="exp-context-note">{scenario.context}</p>
              </div>
            </div>
          )}

          <hr
            className="hairline-divider"
            style={{ margin: "0.95rem 0 1.2rem" }}
          />

          <Suspense
            fallback={<CelestialLoader label="Preparing interactive sandbox..." />}
          >
            {scenario.type === "design-planning" && (
              <DesignPlanningSim
                key={scenario.id}
                scenario={scenario}
                onComplete={setSimulationOutcome}
              />
            )}
            {scenario.type === "logic-puzzle" && (
              <LogicPuzzleSim
                key={scenario.id}
                scenario={scenario}
                onComplete={setSimulationOutcome}
              />
            )}
            {scenario.type === "resource-allocation" && (
              <ResourceAllocationSim
                key={scenario.id}
                scenario={scenario}
                onComplete={setSimulationOutcome}
              />
            )}
            {scenario.type === "pattern-interpretation" && (
              <PatternInterpretationSim
                key={scenario.id}
                scenario={scenario}
                onComplete={setSimulationOutcome}
              />
            )}
            {scenario.type === "human-decision" && (
              <HumanDecisionSim
                key={scenario.id}
                scenario={scenario}
                onComplete={setSimulationOutcome}
              />
            )}
          </Suspense>
        </div>
      )}

      <div className="stage-footer stagger-4">
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back to Intersections
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={loading}
          onClick={onContinueToReflection}
        >
          Go to Reflection
        </button>
      </div>
    </section>
  );
});
