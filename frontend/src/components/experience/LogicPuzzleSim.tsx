import { memo, useMemo, useState } from "react";
import type { ExperienceScenario } from "../../types/polaris";
import type { SimulationOutcome } from "./types";

interface LogicPuzzleSimProps {
  scenario: ExperienceScenario;
  onComplete: (outcome: SimulationOutcome) => void;
}

export const LogicPuzzleSim = memo(function LogicPuzzleSim({
  scenario,
  onComplete,
}: LogicPuzzleSimProps) {
  const lp = scenario.logicPuzzle;
  const [orderedStepIds, setOrderedStepIds] = useState<string[]>(() =>
    lp ? lp.steps.map((s) => s.id) : []
  );
  const [armedStepId, setArmedStepId] = useState<string | null>(null);
  const [showLogicClues, setShowLogicClues] = useState(false);
  const [logicChecked, setLogicChecked] = useState(false);

  const stepMap = useMemo(
    () => new Map((lp?.steps ?? []).map((s) => [s.id, s])),
    [lp?.steps]
  );

  if (!lp) return null;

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

      <p
        className="text-muted"
        style={{ fontSize: "0.78rem", margin: "0 0 0.85rem" }}
      >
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
                  <span
                    className={`exp-logic-filament${linkLit ? " is-lit" : ""}`}
                  />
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
              onComplete({
                completed: true,
                skipped: false,
                skills: [
                  "Systems sequencing",
                  "Dependency reasoning",
                  "Debugging logic",
                ],
                summary: allCorrect
                  ? `Aligned the full ${scenario.title} pipeline from end to end.`
                  : `Tested a ${lp.steps.length}-stage sequence for ${scenario.title}.`,
              })
            }
          >
            Save Sequence
          </button>
        </div>
      </div>
    </div>
  );
});
