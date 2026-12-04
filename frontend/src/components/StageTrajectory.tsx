import { useState } from "react";
import type { AISource, CareerRoadmap } from "../types/polaris";
import { SourceNotice } from "./SourceNotice";

interface StageTrajectoryProps {
  roadmap?: CareerRoadmap;
  source?: AISource;
  fallbackReason?: string;
  loading: boolean;
  errorMessage: string | null;
  onToggleTask: (taskId: string) => void;
  onReviseRoadmap: (revisionNote: string) => void;
  onBack: () => void;
}

export function StageTrajectory({
  roadmap,
  source,
  fallbackReason,
  loading,
  errorMessage,
  onToggleTask,
  onReviseRoadmap,
  onBack,
}: StageTrajectoryProps) {
  const [revisionNote, setRevisionNote] = useState("");
  const [expandedMilestones, setExpandedMilestones] = useState<
    Record<string, boolean>
  >({});

  const handleRevise = (e: React.FormEvent) => {
    e.preventDefault();
    onReviseRoadmap(revisionNote.trim());
  };

  const completedCount =
    roadmap?.weeklyPlan.filter((t) => t.completed).length ?? 0;
  const totalTasks = roadmap?.weeklyPlan.length ?? 0;
  const firstUncompletedId = roadmap?.weeklyPlan.find((t) => !t.completed)?.id;

  const isMilestoneOpen = (phase: string, idx: number) =>
    expandedMilestones[phase] ?? idx === 0;

  const toggleMilestone = (phase: string, idx: number) => {
    const currentlyOpen = isMilestoneOpen(phase, idx);
    setExpandedMilestones((prev) => ({ ...prev, [phase]: !currentlyOpen }));
  };

  return (
    <section className="stage-enter">
      <div className="section-heading-row stagger-1">
        <div>
          <p className="eyebrow">Step 7 · Trajectory &amp; 7-Day Plan</p>
          <h1 className="section-title">
            {roadmap
              ? roadmap.directionTitle
              : "Your low-pressure exploration trajectory"}
          </h1>
          {roadmap && (
            <p className="text-muted" style={{ margin: 0 }}>
              Pathway: {roadmap.pathwayName}
            </p>
          )}
        </div>
        {roadmap && (
          <span
            key={completedCount}
            className={`text-muted tabular-nums${completedCount > 0 ? " completion-confirm" : ""}`}
            style={{ fontSize: "0.9rem" }}
          >
            {completedCount} of {totalTasks} steps checked
          </span>
        )}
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
            onClick={() => onReviseRoadmap("")}
          >
            Retry
          </button>
        </div>
      )}

      {loading || !roadmap ? (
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
          <span>Charting your milestones and 7-day plan...</span>
        </div>
      ) : (
        <>
          {roadmap.changeSummary && (
            <div className="banner-notice stagger-2" role="status">
              <span>
                <strong>Trajectory updated:</strong> {roadmap.changeSummary}
              </span>
            </div>
          )}

          <div className="celestial-panel stagger-2" style={{ marginBottom: "1.5rem" }}>
            <h2
              style={{
                margin: "0 0 1.05rem",
                fontSize: "1.12rem",
                fontWeight: 500,
                fontFamily: "var(--font-display)",
              }}
            >
              Orbital Horizon
            </h2>

            <div className="orbital-timeline">
              {roadmap.timeline.map((stage, idx) => {
                const isFirst = idx === 0;
                const open = isMilestoneOpen(stage.phase, idx);
                return (
                  <article
                    key={stage.phase}
                    className={`orbital-milestone milestone-reveal${isFirst ? " is-first" : ""}`}
                    style={
                      {
                        "--item-delay": `${idx * 70}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <span className="orbital-milestone-dot" aria-hidden="true" />
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "1rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <div className="meta-line" style={{ marginBottom: "0.25rem" }}>
                          <strong
                            style={{
                              color: isFirst
                                ? "var(--accent-primary)"
                                : "var(--accent-secondary)",
                            }}
                          >
                            {isFirst ? "Start here · " : ""}
                            {stage.phase}
                          </strong>
                          <span aria-hidden="true">·</span>
                          <span>{stage.timeframe}</span>
                        </div>
                        <h3
                          style={{
                            margin: 0,
                            fontSize: "1rem",
                            fontWeight: 500,
                            fontFamily: "var(--font-display)",
                          }}
                        >
                          {stage.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        className="btn-ghost"
                        aria-expanded={open}
                        onClick={() => toggleMilestone(stage.phase, idx)}
                      >
                        {open ? "Collapse" : "Details"}
                      </button>
                    </div>

                    <div
                      className={`accordion-panel${open ? " is-open" : ""}`}
                      aria-hidden={!open}
                    >
                      <div className="accordion-panel-inner">
                        <div style={{ marginTop: "0.65rem" }}>
                          <p style={{ margin: "0 0 0.6rem" }}>
                            {stage.description}
                          </p>
                          <ul className="clean-list">
                            {stage.highlights.map((hl) => (
                              <li key={hl}>{hl}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="celestial-panel stagger-3" style={{ marginBottom: "1.5rem" }}>
            <h2
              style={{
                margin: "0 0 0.3rem",
                fontSize: "1.12rem",
                fontWeight: 500,
                fontFamily: "var(--font-display)",
              }}
            >
              7-Day Curiosity Sprint
            </h2>
            <p
              className="text-muted"
              style={{ margin: "0 0 1.1rem", fontSize: "0.9rem" }}
            >
              Low-pressure 15–30 minute experiments. Checkmarks stay saved even
              if you revise the plan below.
            </p>
            <div style={{ display: "grid", gap: "0.75rem" }}>
              {roadmap.weeklyPlan.map((task, idx) => {
                const isNext = !task.completed && task.id === firstUncompletedId;
                return (
                  <label
                    key={task.id}
                    className={`checklist-row milestone-reveal${task.completed ? " is-done" : ""}${isNext ? " is-next" : ""}`}
                    style={
                      {
                        "--item-delay": `${idx * 45}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <input
                      type="checkbox"
                      className="checklist-box"
                      checked={task.completed}
                      onChange={() => onToggleTask(task.id)}
                    />
                    <div>
                      <div className="meta-line" style={{ marginBottom: "0.2rem" }}>
                        <strong>{task.dayLabel}</strong>
                        <span aria-hidden="true">·</span>
                        <span
                          className={task.completed ? "completion-confirm" : undefined}
                          style={{
                            color: isNext
                              ? "var(--accent-primary)"
                              : task.completed
                                ? "var(--accent-secondary)"
                                : "var(--text-secondary)",
                            fontWeight: isNext || task.completed ? 600 : 400,
                          }}
                        >
                          {task.completed
                            ? "✓ Done"
                            : isNext
                              ? "Next step"
                              : "Upcoming"}
                        </span>
                      </div>
                      <div style={{ fontWeight: 500 }}>{task.title}</div>
                      <p style={{ margin: "0.25rem 0", fontSize: "0.88rem" }}>
                        {task.action}
                      </p>
                      <p
                        className="text-muted"
                        style={{ margin: 0, fontSize: "0.82rem" }}
                      >
                        Why this helps: {task.explanation}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="celestial-panel stagger-4">
            <h2
              style={{
                margin: "0 0 0.35rem",
                fontSize: "1.06rem",
                fontWeight: 500,
                fontFamily: "var(--font-display)",
              }}
            >
              Adjust Your Trajectory
            </h2>
            <p
              className="text-muted"
              style={{ margin: "0 0 0.9rem", fontSize: "0.9rem" }}
            >
              Want lighter math load, more hands-on projects, or a gentler pace?
              Add a note below to reshape upcoming steps while keeping completed
              checkmarks.
            </p>
            <form
              onSubmit={handleRevise}
              style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}
            >
              <label htmlFor="revision-note-input" className="sr-only">
                Roadmap adjustment note
              </label>
              <input
                id="revision-note-input"
                type="text"
                className="text-input"
                style={{ flex: "1 1 260px" }}
                maxLength={200}
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
                placeholder="e.g., Focus more on creative portfolio projects and keep pressure low"
              />
              <button
                type="submit"
                className="btn-primary"
                disabled={loading}
              >
                Update Trajectory
              </button>
            </form>
            <p
              className="text-muted"
              style={{ margin: "1rem 0 0", fontSize: "0.82rem" }}
            >
              Always verify exact Class 11–12 subject combinations and college
              eligibility directly with your school board (CBSE/ICSE/State) and
              official university websites.
            </p>
          </div>
        </>
      )}

      <div className="stage-footer stagger-4">
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back to Pathways
        </button>
      </div>
    </section>
  );
}
