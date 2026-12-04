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
  onExploreAnotherDirection: () => void;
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
  onExploreAnotherDirection,
  onBack,
}: StageTrajectoryProps) {
  const [revisionNote, setRevisionNote] = useState("");
  const [expandedMilestones, setExpandedMilestones] = useState<
    Record<string, boolean>
  >({});
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>(
    {}
  );

  const handleRevise = (e: React.FormEvent) => {
    e.preventDefault();
    onReviseRoadmap(revisionNote.trim());
    setRevisionNote("");
  };

  const completedCount =
    roadmap?.weeklyPlan.filter((t) => t.completed).length ?? 0;
  const totalTasks = roadmap?.weeklyPlan.length ?? 0;
  const firstUncompletedId = roadmap?.weeklyPlan.find((t) => !t.completed)?.id;
  const progressPct =
    totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const isMilestoneOpen = (phase: string) => Boolean(expandedMilestones[phase]);

  const toggleMilestone = (phase: string) => {
    setExpandedMilestones((prev) => ({ ...prev, [phase]: !prev[phase] }));
  };

  const toggleTaskNote = (taskId: string) => {
    setExpandedTasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  return (
    <section className="stage-enter">
      <div className="section-heading-row stagger-1">
        <div>
          <p className="eyebrow">Step 7 · Celestial Trajectory</p>
          <h1 className="section-title">
            {roadmap
              ? roadmap.directionTitle
              : "Your illuminated trajectory through space"}
          </h1>
          {roadmap && (
            <div className="meta-line">
              <span>{roadmap.pathwayName}</span>
              <span aria-hidden="true">·</span>
              <span
                key={completedCount}
                className={`tabular-nums${completedCount > 0 ? " completion-confirm" : ""}`}
                style={{ color: "var(--accent-secondary)" }}
              >
                {completedCount} of {totalTasks} sprint steps
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={onExploreAnotherDirection}
        >
          Explore Another Direction
        </button>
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
          <span>Charting your celestial trajectory...</span>
        </div>
      ) : (
        <>
          {roadmap.changeSummary && (
            <div className="banner-notice stagger-2" role="status">
              <span>
                <strong style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                  Trajectory adjusted:
                </strong>{" "}
                {roadmap.changeSummary}
              </span>
            </div>
          )}

          {/* Illuminated Orbital Horizon */}
          <div className="traj-section stagger-2">
            <div className="traj-section-head">
              <div>
                <h2 className="traj-heading">Orbital Horizon</h2>
                <p className="traj-subcopy">
                  A connected arc from where you are today to longer-term horizons.
                  Select any phase to inspect requirements, skills, and projects.
                </p>
              </div>
            </div>

            <div className="traj-constellation-line">
              {roadmap.timeline.map((stage, idx) => {
                const isFirst = idx === 0;
                const open = isMilestoneOpen(stage.phase);
                return (
                  <article
                    key={stage.phase}
                    className={`traj-milestone milestone-reveal${isFirst ? " is-immediate" : ""}${open ? " is-open" : ""}`}
                    style={
                      {
                        "--item-delay": `${idx * 85}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <span className="traj-star-anchor" aria-hidden="true">
                      <span className="traj-star-halo" />
                      <span className="traj-star-core" />
                    </span>

                    <div className="traj-milestone-head">
                      <button
                        type="button"
                        className="traj-milestone-trigger"
                        aria-expanded={open}
                        onClick={() => toggleMilestone(stage.phase)}
                      >
                        <div className="meta-line" style={{ marginBottom: "0.22rem" }}>
                          <span
                            style={{
                              color: isFirst
                                ? "var(--accent-primary)"
                                : "var(--accent-secondary)",
                              fontWeight: isFirst ? 500 : 400,
                            }}
                          >
                            {isFirst ? "Immediate next step · " : ""}
                            {stage.phase}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{stage.timeframe}</span>
                        </div>
                        <h3 className="traj-milestone-title">{stage.title}</h3>
                        {isFirst && !open && (
                          <p className="traj-milestone-glimpse">
                            {stage.description}
                          </p>
                        )}
                      </button>

                      <button
                        type="button"
                        className="nav-quiet-btn traj-expand-btn"
                        aria-expanded={open}
                        onClick={() => toggleMilestone(stage.phase)}
                      >
                        {open ? "Hide" : "Details"}
                      </button>
                    </div>

                    <div
                      className={`accordion-panel${open ? " is-open" : ""}`}
                      aria-hidden={!open}
                    >
                      <div className="accordion-panel-inner">
                        <div className="traj-milestone-details">
                          <p className="traj-milestone-desc">
                            {stage.description}
                          </p>
                          <ul className="clean-list pathway-clean-list">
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

          <hr className="hairline-divider" style={{ margin: "2rem 0" }} />

          {/* 7-Day Curiosity Sprint */}
          <div className="traj-section stagger-3">
            <div className="traj-sprint-top">
              <div>
                <h2 className="traj-heading">7-Day Curiosity Sprint</h2>
                <p className="traj-subcopy">
                  Gentle 15–30 minute experiments. Checkmarks stay saved on this
                  device.
                </p>
              </div>
              <div className="traj-progress-meta tabular-nums">
                <span>
                  {completedCount}/{totalTasks} completed
                </span>
                <div className="traj-progress-track" aria-hidden="true">
                  <div
                    className="traj-progress-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="traj-sprint-list">
              {roadmap.weeklyPlan.map((task, idx) => {
                const isNext = !task.completed && task.id === firstUncompletedId;
                const noteOpen =
                  expandedTasks[task.id] ?? isNext;
                return (
                  <div
                    key={task.id}
                    className={`traj-task-row milestone-reveal${task.completed ? " is-done" : ""}${isNext ? " is-next" : ""}`}
                    style={
                      {
                        "--item-delay": `${idx * 45}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <label className="traj-task-checkwrap">
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={task.completed}
                        onChange={() => onToggleTask(task.id)}
                      />
                      <span
                        className={`traj-checkbox-glyph${task.completed ? " is-checked completion-confirm" : ""}`}
                        aria-hidden="true"
                      >
                        {task.completed && (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M5 12.5L9.5 17L19 7.5"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>
                    </label>

                    <div className="traj-task-body">
                      <div className="traj-task-top">
                        <div className="meta-line">
                          <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                            {task.dayLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              task.completed ? "completion-confirm" : undefined
                            }
                            style={{
                              color: isNext
                                ? "var(--accent-primary)"
                                : task.completed
                                  ? "var(--accent-secondary)"
                                  : "var(--text-secondary)",
                            }}
                          >
                            {task.completed
                              ? "Done"
                              : isNext
                                ? "Immediate next step"
                                : "Upcoming"}
                          </span>
                        </div>

                        <button
                          type="button"
                          className="nav-quiet-btn"
                          style={{ padding: "0.15rem 0.4rem", fontSize: "0.75rem" }}
                          aria-expanded={noteOpen}
                          onClick={() => toggleTaskNote(task.id)}
                        >
                          {noteOpen ? "Hide note" : "Why this helps"}
                        </button>
                      </div>

                      <div
                        className="traj-task-title"
                        onClick={() => onToggleTask(task.id)}
                      >
                        {task.title}
                      </div>
                      <p className="traj-task-action">{task.action}</p>

                      <div
                        className={`accordion-panel${noteOpen ? " is-open" : ""}`}
                        aria-hidden={!noteOpen}
                      >
                        <div className="accordion-panel-inner">
                          <p className="traj-task-why">
                            Why this helps: {task.explanation}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <hr className="hairline-divider" style={{ margin: "2rem 0" }} />

          {/* Adjust Trajectory */}
          <div className="traj-revise-block stagger-4">
            <h2 className="traj-heading" style={{ fontSize: "1.02rem" }}>
              Adjust Your Trajectory
            </h2>
            <p className="traj-subcopy" style={{ marginBottom: "0.95rem" }}>
              Want lighter workload, more hands-on projects, or a gentler pace?
              Reshape upcoming phases while keeping your completed checkmarks.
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
              style={{ margin: "0.9rem 0 0", fontSize: "0.8rem" }}
            >
              Always verify exact Class 11–12 subject combinations and college
              eligibility directly with your school board (CBSE/ICSE/State) and
              official university websites.
            </p>
          </div>

          {/* Closing Direction & Polaris Finale */}
          <div className="traj-finale stagger-4">
            <div className="traj-finale-star" aria-hidden="true">
              <span className="traj-finale-halo" />
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
                  fill="#F5F3FA"
                />
              </svg>
            </div>
            <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>
              Possible Horizon
            </p>
            <h2 className="traj-finale-direction">{roadmap.directionTitle}</h2>
            <p className="traj-finale-note">
              You do not have to lock in a single lifelong label today. Follow
              what sparks curiosity this week, notice what energizes you, and
              adjust your orbit anytime.
            </p>
            <p className="traj-finale-tagline">Your future. Your direction.</p>
          </div>
        </>
      )}

      <div className="stage-footer stagger-4">
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back to Pathways
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onExploreAnotherDirection}
        >
          Explore Another Direction
        </button>
      </div>
    </section>
  );
}
