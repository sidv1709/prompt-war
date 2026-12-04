import { useEffect, useState } from "react";
import type {
  AISource,
  ExperienceFeedback,
  ExperienceScenario,
  ExperienceType,
} from "../types/polaris";
import { SourceNotice } from "./SourceNotice";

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

const ALLOCATION_COLORS = [
  "#BCA4F5",
  "#A2BFE8",
  "#7FD1B9",
  "#E5B98A",
  "#D99CE0",
];

type TriChoice = "yes" | "no" | "not-sure";

export function StageExperience({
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

  // Design-planning state
  const [selectedFeatureIds, setSelectedFeatureIds] = useState<string[]>([]);

  // Logic-puzzle state
  const [orderedStepIds, setOrderedStepIds] = useState<string[]>([]);
  const [armedStepId, setArmedStepId] = useState<string | null>(null);
  const [showLogicClues, setShowLogicClues] = useState(false);
  const [logicChecked, setLogicChecked] = useState(false);

  // Resource-allocation state
  const [allocations, setAllocations] = useState<Record<string, number>>({});

  // Pattern-interpretation state
  const [activePointIdx, setActivePointIdx] = useState<number>(0);
  const [selectedPatternOptionId, setSelectedPatternOptionId] = useState<string | null>(null);

  // Human-decision state
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);

  // Completion + feedback state
  const [simulationOutcome, setSimulationOutcome] = useState<{
    completed: boolean;
    skipped: boolean;
    skills: string[];
    summary: string;
  } | null>(null);

  const [enjoyed, setEnjoyed] = useState<TriChoice>("yes");
  const [learnMore, setLearnMore] = useState<TriChoice>("yes");
  const [challengingInGoodWay, setChallengingInGoodWay] = useState<TriChoice>("yes");
  const [interestedAspect, setInterestedAspect] = useState("");
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  useEffect(() => {
    setShowContextNote(false);
    setSelectedFeatureIds([]);
    setArmedStepId(null);
    setShowLogicClues(false);
    setLogicChecked(false);
    setActivePointIdx(0);
    setSelectedPatternOptionId(null);
    setSelectedDecisionId(null);
    setSimulationOutcome(null);
    setInterestedAspect("");
    setFeedbackSaved(false);
    setEnjoyed("yes");
    setLearnMore("yes");
    setChallengingInGoodWay("yes");

    if (scenario?.logicPuzzle) {
      setOrderedStepIds(scenario.logicPuzzle.steps.map((s) => s.id));
    } else {
      setOrderedStepIds([]);
    }

    if (scenario?.resourceAllocation) {
      const initial: Record<string, number> = {};
      const cats = scenario.resourceAllocation.categories;
      const evenShare = Math.floor(
        scenario.resourceAllocation.totalBudget / Math.max(1, cats.length)
      );
      cats.forEach((cat, idx) => {
        initial[cat.id] =
          idx === 0
            ? scenario.resourceAllocation!.totalBudget -
              evenShare * (cats.length - 1)
            : evenShare;
      });
      setAllocations(initial);
    } else {
      setAllocations({});
    }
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

  /* -------------------------------------------------------------------------- */
  /* 1. Design Planning — Interactive Blueprint Canvas & Live Energy Preview     */
  /* -------------------------------------------------------------------------- */
  const renderDesignPlanning = (sc: ExperienceScenario) => {
    const dc = sc.designChallenge;
    if (!dc) return null;

    const selectedFeatures = dc.features.filter((f) =>
      selectedFeatureIds.includes(f.id)
    );
    const usedBudget = selectedFeatures.reduce((acc, f) => acc + f.cost, 0);
    const remaining = dc.budgetPoints - usedBudget;
    const energyRatio = dc.budgetPoints > 0 ? Math.min(1, usedBudget / dc.budgetPoints) : 0;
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
          {/* Live interactive spatial blueprint preview */}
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

                {/* Subtle architectural coordinate rings */}
                <circle
                  cx={previewCx}
                  cy={previewCy}
                  r={orbitR}
                  fill="none"
                  stroke="rgba(162, 191, 232, 0.14)"
                  strokeDasharray="3 5"
                />
                <circle cx={previewCx} cy={previewCy} r={62} fill="url(#bpCoreGlow)" />

                {/* Energy ring gauge around core */}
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
                  style={{ transition: "stroke-dashoffset 0.34s var(--ease-cinematic), stroke 0.25s ease" }}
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

                {/* Live beams to active slots */}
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
                      style={{ transition: "all 0.28s ease" }}
                    />
                  );
                })}
              </svg>

              {/* Interactive slot zones overlaid on orbit */}
              {Array.from({ length: slotCount }).map((_, idx) => {
                const angle =
                  (idx / Math.max(1, slotCount)) * Math.PI * 2 - Math.PI / 2;
                const leftPct = ((previewCx + Math.cos(angle) * orbitR) / 380) * 100;
                const topPct = ((previewCy + Math.sin(angle) * orbitR) / 300) * 100;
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
                        <span className="exp-blueprint-node-tag">{feat.impactTag}</span>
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

          {/* Selectable modules */}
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
              setSimulationOutcome({
                completed: false,
                skipped: true,
                skills: [],
                summary: `Skipped ${sc.title}.`,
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
              setSimulationOutcome({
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
  };

  /* -------------------------------------------------------------------------- */
  /* 2. Logic Puzzle — Interactive Signal Pipeline with Click-to-Swap            */
  /* -------------------------------------------------------------------------- */
  const renderLogicPuzzle = (sc: ExperienceScenario) => {
    const lp = sc.logicPuzzle;
    if (!lp) return null;

    const stepMap = new Map(lp.steps.map((s) => [s.id, s]));

    const moveStep = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= orderedStepIds.length) return;
      setLogicChecked(false);
      setArmedStepId(null);
      setOrderedStepIds((prev) => {
        const next = [...prev];
        [next[idx], next[target]] = [next[target], next[idx]];
        return next;
      });
    };

    const handleNodeTap = (id: string) => {
      setLogicChecked(false);
      if (!armedStepId) {
        setArmedStepId(id);
        return;
      }
      if (armedStepId === id) {
        setArmedStepId(null);
        return;
      }
      setOrderedStepIds((prev) => {
        const next = [...prev];
        const a = next.indexOf(armedStepId);
        const b = next.indexOf(id);
        if (a !== -1 && b !== -1) {
          [next[a], next[b]] = [next[b], next[a]];
        }
        return next;
      });
      setArmedStepId(null);
    };

    const matchesCount = orderedStepIds.filter(
      (id, idx) => lp.correctOrderIds[idx] === id
    ).length;
    const allCorrect =
      orderedStepIds.length === lp.correctOrderIds.length &&
      matchesCount === lp.correctOrderIds.length;

    return (
      <div>
        <div className="exp-logic-topbar">
          <p className="exp-logic-rule">
            <strong style={{ color: "var(--accent-secondary)", fontWeight: 500 }}>
              Rule:
            </strong>{" "}
            {lp.scenarioRule}
          </p>
          <button
            type="button"
            className="nav-quiet-btn"
            aria-expanded={showLogicClues}
            onClick={() => setShowLogicClues((prev) => !prev)}
          >
            {showLogicClues ? "Hide clues" : "Show clues"}
          </button>
        </div>

        <p className="text-muted" style={{ fontSize: "0.78rem", margin: "0 0 0.85rem" }}>
          {armedStepId
            ? "Now tap another stage to swap positions."
            : "Tap any two stages to swap them, or use arrows to reorder."}
        </p>

        <div className="exp-pipeline">
          {orderedStepIds.map((id, idx) => {
            const step = stepMap.get(id);
            if (!step) return null;
            const inRightSpot = lp.correctOrderIds[idx] === id;
            const isArmed = armedStepId === id;
            const nextInRightSpot =
              idx < orderedStepIds.length - 1 &&
              lp.correctOrderIds[idx + 1] === orderedStepIds[idx + 1];
            const linkLit = logicChecked && inRightSpot && nextInRightSpot;

            return (
              <div key={id}>
                <div
                  className={`exp-logic-node${logicChecked && inRightSpot ? " is-aligned" : ""}${logicChecked && !inRightSpot ? " is-off" : ""}${isArmed ? " is-armed" : ""}`}
                >
                  <button
                    type="button"
                    className="exp-logic-node-main"
                    aria-pressed={isArmed}
                    onClick={() => handleNodeTap(id)}
                  >
                    <span className="exp-logic-index tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="exp-logic-body">
                      <span className="exp-logic-label">{step.label}</span>
                      {(showLogicClues || isArmed) && (
                        <span className="exp-logic-clue">{step.hint}</span>
                      )}
                    </span>
                    {logicChecked && (
                      <span
                        className={`exp-logic-state${inRightSpot ? " is-ok" : ""}`}
                      >
                        {inRightSpot ? "Aligned" : "Shift order"}
                      </span>
                    )}
                  </button>

                  <div className="exp-logic-arrows">
                    <button
                      type="button"
                      className="exp-arrow-btn"
                      disabled={idx === 0}
                      aria-label={`Move ${step.label} earlier`}
                      onClick={() => moveStep(idx, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="exp-arrow-btn"
                      disabled={idx === orderedStepIds.length - 1}
                      aria-label={`Move ${step.label} later`}
                      onClick={() => moveStep(idx, 1)}
                    >
                      ↓
                    </button>
                  </div>
                </div>

                {idx < orderedStepIds.length - 1 && (
                  <div className="exp-logic-link" aria-hidden="true">
                    <span className={`exp-logic-filament${linkLit ? " is-lit" : ""}`} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {logicChecked && (
          <div className="exp-feedback-inline" role="status">
            {allCorrect
              ? "Signal flows cleanly from start to finish."
              : `${matchesCount} of ${lp.correctOrderIds.length} stages align. Tap any two stages to test another flow.`}
          </div>
        )}

        <div className="stage-footer">
          <button
            type="button"
            className="btn-ghost"
            onClick={() =>
              setSimulationOutcome({
                completed: false,
                skipped: true,
                skills: [],
                summary: `Skipped ${sc.title}.`,
              })
            }
          >
            Skip Simulation
          </button>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setLogicChecked(true)}
            >
              Test Signal Flow
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() =>
                setSimulationOutcome({
                  completed: true,
                  skipped: false,
                  skills: [
                    "Systems sequencing",
                    "Dependency reasoning",
                    "Debugging logic",
                  ],
                  summary: allCorrect
                    ? `Aligned the full ${sc.title} pipeline from end to end.`
                    : `Tested a ${lp.steps.length}-stage sequence for ${sc.title}.`,
                })
              }
            >
              Save Sequence
            </button>
          </div>
        </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------- */
  /* 3. Resource Allocation — Dynamic Orbital Ring & Visual Trade-off Sliders    */
  /* -------------------------------------------------------------------------- */
  const renderResourceAllocation = (sc: ExperienceScenario) => {
    const ra = sc.resourceAllocation;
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

    // Build SVG donut ring segments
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
      const adjusted = Math.max(0, Math.min(ra.totalBudget, currentVal + remaining));
      next[target.id] = adjusted;
      setAllocations(next);
    };

    return (
      <div>
        <div className="exp-resource-grid">
          {/* Dynamic orbital ring + proportional spectrum */}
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
                    style={{ transition: "stroke-dasharray 0.25s ease, stroke-dashoffset 0.25s ease" }}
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
                  ra.totalBudget > 0 ? Math.max(0, (val / ra.totalBudget) * 100) : 0;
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

          {/* Sliders with floor markers & trade-off feedback */}
          <div className="exp-slider-list">
            {ra.categories.map((cat, idx) => {
              const val = allocations[cat.id] ?? 0;
              const meetsMin = val >= cat.recommendedMin;
              const accentColor =
                ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length];
              const pct = ra.totalBudget > 0 ? (val / ra.totalBudget) * 100 : 0;
              const minPct =
                ra.totalBudget > 0 ? (cat.recommendedMin / ra.totalBudget) * 100 : 0;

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
              setSimulationOutcome({
                completed: false,
                skipped: true,
                skills: [],
                summary: `Skipped ${sc.title}.`,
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
              setSimulationOutcome({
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
  };

  /* -------------------------------------------------------------------------- */
  /* 4. Pattern Interpretation — Interactive Cosmic Signal Telemetry Scope       */
  /* -------------------------------------------------------------------------- */
  const renderPatternInterpretation = (sc: ExperienceScenario) => {
    const pi = sc.patternInterpretation;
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
    const activePoint = coords[activePointIdx] ?? coords[0];
    const chosenOption = pi.options.find(
      (o) => o.id === selectedPatternOptionId
    );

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
            viewBox={`0 0 ${width} ${height}`}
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
              x1={leftPad}
              y1={topPad}
              x2={leftPad}
              y2={topPad + plotH}
              stroke="rgba(245,243,250,0.14)"
            />
            <line
              x1={leftPad}
              y1={topPad + plotH / 2}
              x2={width - rightPad}
              y2={topPad + plotH / 2}
              stroke="rgba(245,243,250,0.06)"
              strokeDasharray="4 4"
            />
            <line
              x1={leftPad}
              y1={topPad + plotH}
              x2={width - rightPad}
              y2={topPad + plotH}
              stroke="rgba(245,243,250,0.14)"
            />

            {/* Vertical crosshair on inspected point */}
            <line
              x1={activePoint.x}
              y1={topPad}
              x2={activePoint.x}
              y2={topPad + plotH}
              stroke="rgba(188, 164, 245, 0.35)"
              strokeDasharray="3 3"
              style={{ transition: "x1 0.2s ease, x2 0.2s ease" }}
            />

            {areaPoints && <polygon points={areaPoints} fill="url(#telemetryFill)" />}

            <polyline
              fill="none"
              stroke="#A2BFE8"
              strokeWidth="2.2"
              points={polylinePoints}
            />

            {coords.map((pt) => {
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
                    y={height - 10}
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
              x={leftPad - 8}
              y={topPad + 9}
              textAnchor="end"
              fill="#A5A2B2"
              fontSize="10.5"
            >
              {maxVal}
            </text>
            <text
              x={leftPad - 8}
              y={topPad + plotH}
              textAnchor="end"
              fill="#A5A2B2"
              fontSize="10.5"
            >
              {minVal}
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
              setSimulationOutcome({
                completed: false,
                skipped: true,
                skills: [],
                summary: `Skipped ${sc.title}.`,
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
              setSimulationOutcome({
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
  };

  /* -------------------------------------------------------------------------- */
  /* 5. Human-Centered Decisions — Responsive Stakeholder Orbit & Consequences  */
  /* -------------------------------------------------------------------------- */
  const renderHumanDecision = (sc: ExperienceScenario) => {
    const hd = sc.humanDecision;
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
                style={{ transition: "all 0.28s ease" }}
              />
              {hd.stakeholders.slice(0, 5).map((person, idx, list) => {
                const angle = (idx / list.length) * Math.PI * 2 - Math.PI / 2;
                const x = 140 + Math.cos(angle) * 56;
                const y = 90 + Math.sin(angle) * 56;
                const labelX = 140 + Math.cos(angle) * 76;
                const labelY = 90 + Math.sin(angle) * 70;
                const emphasized =
                  chosenIdx >= 0 && (idx === chosenIdx % list.length || idx === (chosenIdx + 1) % list.length);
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
                      style={{ transition: "all 0.28s ease" }}
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r={emphasized ? 6 : 4.2}
                      fill={emphasized ? "#BCA4F5" : "#A2BFE8"}
                      style={{ transition: "all 0.28s ease" }}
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
                  <strong style={{ color: "var(--accent-secondary)", fontWeight: 500 }}>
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
              setSimulationOutcome({
                completed: false,
                skipped: true,
                skills: [],
                summary: `Skipped ${sc.title}.`,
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
              setSimulationOutcome({
                completed: true,
                skipped: false,
                skills: [
                  "Stakeholder empathy",
                  "Trade-off analysis",
                  "Decision judgment",
                ],
                summary: `Weighed competing human needs in ${sc.title} and chose: "${chosen!.label}".`,
              })
            }
          >
            Confirm Approach
          </button>
        </div>
      </div>
    );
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
            onClick={() =>
              onSwitchType(scenario?.type ?? "design-planning")
            }
          >
            Retry
          </button>
        </div>
      )}

      {loading || !scenario ? (
        <div className="exp-loader-open stagger-3" aria-live="polite">
          <div className="celestial-loader" aria-hidden="true">
            <span className="celestial-loader-ring-outer" />
            <span className="celestial-loader-ring" />
            <svg
              className="celestial-loader-star"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
                fill="#BCA4F5"
              />
            </svg>
          </div>
          <span>Opening your interactive sandbox...</span>
        </div>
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
          <p className="text-muted" style={{ margin: "0 0 0.75rem", fontSize: "0.92rem" }}>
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

          <hr className="hairline-divider" style={{ margin: "0.95rem 0 1.2rem" }} />

          {scenario.type === "design-planning" && renderDesignPlanning(scenario)}
          {scenario.type === "logic-puzzle" && renderLogicPuzzle(scenario)}
          {scenario.type === "resource-allocation" &&
            renderResourceAllocation(scenario)}
          {scenario.type === "pattern-interpretation" &&
            renderPatternInterpretation(scenario)}
          {scenario.type === "human-decision" && renderHumanDecision(scenario)}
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
}
