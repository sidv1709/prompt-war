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
  { type: "design-planning", label: "Design Planning", studioName: "Blueprint Studio" },
  { type: "logic-puzzle", label: "Logic Pipeline", studioName: "Sequence Workbench" },
  { type: "resource-allocation", label: "Resource Budget", studioName: "Balance Console" },
  { type: "pattern-interpretation", label: "Data Patterns", studioName: "Signal Telemetry" },
  { type: "human-decision", label: "Human Trade-offs", studioName: "Stakeholder Lens" },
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
  // Design-planning state
  const [selectedFeatureIds, setSelectedFeatureIds] = useState<string[]>([]);

  // Logic-puzzle state
  const [orderedStepIds, setOrderedStepIds] = useState<string[]>([]);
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
    setSelectedFeatureIds([]);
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

  const renderDesignPlanning = (sc: ExperienceScenario) => {
    const dc = sc.designChallenge;
    if (!dc) return null;

    const selectedFeatures = dc.features.filter((f) =>
      selectedFeatureIds.includes(f.id)
    );
    const usedBudget = selectedFeatures.reduce((acc, f) => acc + f.cost, 0);
    const remaining = dc.budgetPoints - usedBudget;
    const pct = Math.min(100, Math.round((usedBudget / dc.budgetPoints) * 100));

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

    return (
      <div>
        <div style={{ marginBottom: "1.25rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "1rem",
              flexWrap: "wrap",
              marginBottom: "0.55rem",
              fontSize: "0.9rem",
            }}
          >
            <span className="tabular-nums">
              Energy budget: <strong>{usedBudget}</strong> / {dc.budgetPoints} pts{" "}
              <span className="text-muted">({remaining} available)</span>
            </span>
            <span className="tabular-nums text-muted">
              Blueprint slots: {selectedFeatureIds.length} / {dc.maxSlots}
            </span>
          </div>
          <div className="budget-meter" aria-hidden="true">
            <div
              className={`budget-meter-fill${usedBudget > dc.budgetPoints ? " is-over" : ""}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="blueprint-slots" aria-label="Selected blueprint slots">
          {Array.from({ length: dc.maxSlots }).map((_, slotIdx) => {
            const feature = selectedFeatures[slotIdx];
            return (
              <div
                key={slotIdx}
                className={`blueprint-slot${feature ? " is-filled" : ""}`}
              >
                <span
                  style={{
                    fontSize: "0.72rem",
                    color: "var(--accent-secondary)",
                    marginBottom: "0.2rem",
                  }}
                >
                  Slot 0{slotIdx + 1}
                </span>
                {feature ? (
                  <strong style={{ fontSize: "0.86rem" }}>{feature.name}</strong>
                ) : (
                  <span>Open module</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="grid-2">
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
                className={`option-tile${isSelected ? " is-selected" : ""}`}
                onClick={() => toggleFeature(feat.id, feat.cost)}
              >
                <div className="meta-line" style={{ marginBottom: "0.3rem" }}>
                  <span style={{ color: "var(--accent-secondary)" }}>
                    {feat.impactTag}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{feat.cost} pts</span>
                </div>
                <div style={{ fontWeight: 600, marginBottom: "0.25rem" }}>
                  {feat.name}
                </div>
                <div className="text-muted" style={{ fontSize: "0.88rem" }}>
                  {feat.description}
                </div>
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
            Skip This Simulation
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

  const renderLogicPuzzle = (sc: ExperienceScenario) => {
    const lp = sc.logicPuzzle;
    if (!lp) return null;

    const stepMap = new Map(lp.steps.map((s) => [s.id, s]));
    const moveStep = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= orderedStepIds.length) return;
      setLogicChecked(false);
      setOrderedStepIds((prev) => {
        const next = [...prev];
        [next[idx], next[target]] = [next[target], next[idx]];
        return next;
      });
    };

    const matchesCount = orderedStepIds.filter(
      (id, idx) => lp.correctOrderIds[idx] === id
    ).length;
    const allCorrect =
      orderedStepIds.length === lp.correctOrderIds.length &&
      matchesCount === lp.correctOrderIds.length;

    return (
      <div>
        <p style={{ margin: "0 0 1.1rem", fontSize: "0.94rem" }}>
          <strong style={{ color: "var(--accent-secondary)" }}>
            System rule:
          </strong>{" "}
          <span className="text-muted">{lp.scenarioRule}</span>
        </p>

        <div className="pipeline-flow">
          {orderedStepIds.map((id, idx) => {
            const step = stepMap.get(id);
            if (!step) return null;
            const inRightSpot = lp.correctOrderIds[idx] === id;
            return (
              <div key={id}>
                <div
                  className={`sequence-row${logicChecked && inRightSpot ? " is-aligned" : ""}`}
                >
                  <div>
                    <div className="meta-line" style={{ marginBottom: "0.2rem" }}>
                      <span
                        className="tabular-nums"
                        style={{ color: "var(--accent-secondary)", fontWeight: 600 }}
                      >
                        Stage 0{idx + 1}
                      </span>
                      {logicChecked && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {inRightSpot
                              ? "Flow aligned"
                              : "Try shifting order"}
                          </span>
                        </>
                      )}
                    </div>
                    <div style={{ fontWeight: 600 }}>{step.label}</div>
                    <div className="text-muted" style={{ fontSize: "0.86rem" }}>
                      Clue: {step.hint}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem", flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={idx === 0}
                      aria-label={`Move ${step.label} earlier`}
                      onClick={() => moveStep(idx, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={idx === orderedStepIds.length - 1}
                      aria-label={`Move ${step.label} later`}
                      onClick={() => moveStep(idx, 1)}
                    >
                      ↓
                    </button>
                  </div>
                </div>
                {idx < orderedStepIds.length - 1 && (
                  <div className="pipeline-connector" aria-hidden="true">
                    <div className="pipeline-connector-line" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {logicChecked && (
          <div className="banner-notice" style={{ marginTop: "1.1rem" }} role="status">
            <span>
              {allCorrect
                ? "Signal flows cleanly from start to finish."
                : `${matchesCount} of ${lp.correctOrderIds.length} stages align right now. Follow the clues above to test another order.`}
            </span>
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
            Skip This Simulation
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
                    : `Experimented with a ${lp.steps.length}-stage pipeline for ${sc.title}.`,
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

    return (
      <div>
        <div style={{ marginBottom: "1.25rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "1rem",
              flexWrap: "wrap",
              fontSize: "0.92rem",
            }}
          >
            <span className="tabular-nums">
              Allocated: <strong>{totalAllocated}</strong> / {ra.totalBudget}{" "}
              {ra.unitLabel}
            </span>
            <span
              className="tabular-nums"
              style={{
                color:
                  remaining === 0
                    ? "var(--accent-secondary)"
                    : remaining < 0
                      ? "#e89cb2"
                      : "var(--text-secondary)",
              }}
            >
              {remaining === 0
                ? "Balanced: 0 remaining"
                : remaining > 0
                  ? `${remaining} ${ra.unitLabel} left to assign`
                  : `Over budget by ${Math.abs(remaining)} ${ra.unitLabel}`}
            </span>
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
                    transition: "width 0.2s ease",
                  }}
                />
              );
            })}
          </div>

          <div className="stacked-legend">
            {ra.categories.map((cat, idx) => (
              <span key={cat.id} className="stacked-legend-item tabular-nums">
                <span
                  className="stacked-swatch"
                  style={{
                    backgroundColor:
                      ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
                  }}
                />
                {cat.name}: {allocations[cat.id] ?? 0}
              </span>
            ))}
          </div>
        </div>

        <hr className="hairline-divider" />

        <div style={{ display: "grid", gap: "1.1rem" }}>
          {ra.categories.map((cat, idx) => {
            const val = allocations[cat.id] ?? 0;
            const meetsMin = val >= cat.recommendedMin;
            const accentColor =
              ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length];
            return (
              <div key={cat.id}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "1rem",
                    flexWrap: "wrap",
                    marginBottom: "0.25rem",
                  }}
                >
                  <label
                    htmlFor={`slider-${cat.id}`}
                    style={{
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.45rem",
                    }}
                  >
                    <span
                      className="stacked-swatch"
                      style={{ backgroundColor: accentColor }}
                    />
                    {cat.name}
                  </label>
                  <span className="tabular-nums" style={{ fontSize: "0.86rem" }}>
                    <strong>{val}</strong> {ra.unitLabel} ·{" "}
                    <span className="text-muted">
                      Suggested floor {cat.recommendedMin} (
                      {meetsMin ? "Covered" : "Light"})
                    </span>
                  </span>
                </div>
                <p
                  className="text-muted"
                  style={{ margin: "0 0 0.55rem", fontSize: "0.86rem" }}
                >
                  {cat.impactArea} — {cat.description}
                </p>
                <input
                  id={`slider-${cat.id}`}
                  type="range"
                  min={0}
                  max={ra.totalBudget}
                  step={5}
                  value={val}
                  className="range-slider"
                  onChange={(e) => {
                    const nextVal = Number(e.target.value);
                    setAllocations((prev) => ({ ...prev, [cat.id]: nextVal }));
                  }}
                />
              </div>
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
            Skip This Simulation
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

  const renderPatternInterpretation = (sc: ExperienceScenario) => {
    const pi = sc.patternInterpretation;
    if (!pi) return null;

    const values = pi.points.map((p) => p.value);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const pad = Math.max(1, (maxVal - minVal) * 0.25);
    const yMin = minVal - pad;
    const yMax = maxVal + pad;
    const width = 640;
    const height = 225;
    const leftPad = 56;
    const rightPad = 24;
    const topPad = 20;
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
        <div style={{ marginBottom: "1.35rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "1rem",
              flexWrap: "wrap",
              marginBottom: "0.75rem",
            }}
          >
            <strong>{pi.datasetTitle}</strong>
            <span
              className="tabular-nums"
              style={{ fontSize: "0.86rem", color: "var(--accent-secondary)" }}
            >
              Inspecting {activePoint.label}: {activePoint.value}
              {activePoint.note ? ` — ${activePoint.note}` : ""}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{
              width: "100%",
              height: "auto",
              display: "block",
              background: "rgba(3, 3, 5, 0.65)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid rgba(188, 164, 245, 0.12)",
            }}
            role="img"
            aria-label={pi.datasetTitle}
          >
            <defs>
              <linearGradient id="telemetryFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#BCA4F5" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#BCA4F5" stopOpacity="0" />
              </linearGradient>
            </defs>

            <line
              x1={leftPad}
              y1={topPad}
              x2={leftPad}
              y2={topPad + plotH}
              stroke="rgba(245,243,250,0.16)"
            />
            <line
              x1={leftPad}
              y1={topPad + plotH / 2}
              x2={width - rightPad}
              y2={topPad + plotH / 2}
              stroke="rgba(245,243,250,0.07)"
              strokeDasharray="4 4"
            />
            <line
              x1={leftPad}
              y1={topPad + plotH}
              x2={width - rightPad}
              y2={topPad + plotH}
              stroke="rgba(245,243,250,0.16)"
            />

            {areaPoints && <polygon points={areaPoints} fill="url(#telemetryFill)" />}

            <polyline
              fill="none"
              stroke="#A2BFE8"
              strokeWidth="2.4"
              points={polylinePoints}
            />

            {coords.map((pt) => {
              const isSelected = pt.idx === activePointIdx;
              return (
                <g key={pt.label}>
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={13}
                      fill="rgba(188, 164, 245, 0.2)"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 7 : 4.8}
                    fill={isSelected ? "#BCA4F5" : "#A2BFE8"}
                    stroke="#030305"
                    strokeWidth="2"
                    style={{ cursor: "pointer" }}
                    onClick={() => setActivePointIdx(pt.idx)}
                  />
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    fill={isSelected ? "#F5F3FA" : "#A5A2B2"}
                    fontSize="12"
                    fontWeight={isSelected ? "600" : "400"}
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}

            <text
              x={leftPad - 8}
              y={topPad + 10}
              textAnchor="end"
              fill="#A5A2B2"
              fontSize="11"
            >
              {maxVal}
            </text>
            <text
              x={leftPad - 8}
              y={topPad + plotH}
              textAnchor="end"
              fill="#A5A2B2"
              fontSize="11"
            >
              {minVal}
            </text>
          </svg>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.4rem",
              marginTop: "0.7rem",
            }}
          >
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

        <p style={{ fontWeight: 600, marginBottom: "0.75rem" }}>{pi.question}</p>
        <div style={{ display: "grid", gap: "0.75rem" }}>
          {pi.options.map((opt) => {
            const isChosen = selectedPatternOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isChosen}
                className={`option-tile${isChosen ? " is-selected" : ""}`}
                onClick={() => setSelectedPatternOptionId(opt.id)}
              >
                <div style={{ fontWeight: 500 }}>{opt.label}</div>
                {isChosen && (
                  <p
                    className="text-muted"
                    style={{ margin: "0.55rem 0 0", fontSize: "0.9rem" }}
                  >
                    <strong style={{ color: "var(--accent-secondary)" }}>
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
            Skip This Simulation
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

  const renderHumanDecision = (sc: ExperienceScenario) => {
    const hd = sc.humanDecision;
    if (!hd) return null;

    const chosen = hd.options.find((o) => o.id === selectedDecisionId);

    return (
      <div>
        <div
          className="intersection-layout"
          style={{
            alignItems: "center",
            marginBottom: "1.25rem",
          }}
        >
          <div>
            <p
              className="eyebrow"
              style={{ marginBottom: "0.35rem" }}
            >
              People in the tension
            </p>
            <p style={{ margin: 0, fontSize: "1rem", lineHeight: 1.6 }}>
              {hd.dilemma}
            </p>
          </div>

          <svg
            viewBox="0 0 260 150"
            style={{ width: "100%", height: "auto", display: "block" }}
            role="img"
            aria-label={`Stakeholders: ${hd.stakeholders.join(", ")}`}
          >
            <circle
              cx="130"
              cy="75"
              r="52"
              fill="none"
              stroke="rgba(188,164,245,0.18)"
              strokeDasharray="3 4"
            />
            <circle cx="130" cy="75" r="8" fill="#BCA4F5" />
            {hd.stakeholders.slice(0, 5).map((person, idx, list) => {
              const angle = (idx / list.length) * Math.PI * 2 - Math.PI / 2;
              const x = 130 + Math.cos(angle) * 52;
              const y = 75 + Math.sin(angle) * 52;
              const labelX = 130 + Math.cos(angle) * 76;
              const labelY = 75 + Math.sin(angle) * 68;
              const short =
                person.length > 16 ? `${person.slice(0, 14)}…` : person;
              return (
                <g key={person}>
                  <line
                    x1="130"
                    y1="75"
                    x2={x}
                    y2={y}
                    stroke="rgba(162,191,232,0.35)"
                  />
                  <circle cx={x} cy={y} r="4.5" fill="#A2BFE8" />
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
                    fill="#F5F3FA"
                    fontSize="10.5"
                  >
                    {short}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div style={{ display: "grid", gap: "0.75rem" }}>
          {hd.options.map((opt) => {
            const isChosen = selectedDecisionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isChosen}
                className={`option-tile${isChosen ? " is-selected" : ""}`}
                onClick={() => setSelectedDecisionId(opt.id)}
              >
                <div style={{ fontWeight: 600 }}>{opt.label}</div>
                {isChosen && (
                  <div
                    className="text-muted"
                    style={{ marginTop: "0.6rem", fontSize: "0.9rem" }}
                  >
                    <div>
                      <strong style={{ color: "var(--accent-secondary)" }}>
                        Trade-off:
                      </strong>{" "}
                      {opt.tradeoff}
                    </div>
                    <div style={{ marginTop: "0.25rem" }}>
                      <strong style={{ color: "var(--accent-primary)" }}>
                        Perspective:
                      </strong>{" "}
                      {opt.insight}
                    </div>
                  </div>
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
            Skip This Simulation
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
          style={{ fontSize: "0.86rem" }}
        >
          Explored: {completedCount}
        </span>
      </div>

      <div
        className="segmented-bar stagger-2"
        role="group"
        aria-label="Experience mode"
        style={{ marginBottom: "1rem" }}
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
        <div className="celestial-panel loading-box stagger-3" aria-live="polite">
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
        <div className="celestial-panel is-elevated stage-enter">
          <p className="eyebrow">
            {simulationOutcome.skipped ? "Skipped" : "Quick Reflection"}
          </p>
          <h2
            style={{
              margin: "0 0 0.5rem",
              fontFamily: "var(--font-display)",
            }}
          >
            {simulationOutcome.skipped
              ? "Notice what doesn't pull you—that's useful too."
              : "How did this kind of thinking feel?"}
          </h2>
          <p className="text-muted">{simulationOutcome.summary}</p>

          {!simulationOutcome.skipped && (
            <div style={{ display: "grid", gap: "1rem", marginTop: "1.25rem" }}>
              <div>
                <div style={{ fontWeight: 600, marginBottom: "0.45rem" }}>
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
                <div style={{ fontWeight: 600, marginBottom: "0.45rem" }}>
                  Would you like to explore fields that work like this?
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
                <div style={{ fontWeight: 600, marginBottom: "0.45rem" }}>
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
                  style={{ display: "block", fontWeight: 600, marginBottom: "0.45rem" }}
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
                style={{ color: "var(--accent-secondary)", fontSize: "0.9rem" }}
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
        <div className="celestial-panel stagger-3">
          <div className="meta-line" style={{ marginBottom: "0.4rem" }}>
            <span style={{ color: "var(--accent-secondary)" }}>
              {scenario.subtitle}
            </span>
          </div>
          <p style={{ margin: "0 0 0.45rem" }}>
            <strong>Goal:</strong> {scenario.goal}
          </p>
          <p className="text-muted" style={{ margin: "0 0 1.35rem" }}>
            {scenario.context}
          </p>

          <hr className="hairline-divider" />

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
