import { memo, useEffect, useState } from "react";
import { INDIAN_PATHWAYS } from "../data/pathways";
import type { PathwayOption } from "../types/polaris";

interface StagePathwaysProps {
  preferredDirectionTitle?: string;
  selectedPathwayId?: string;
  comparedPathwayIds: [string, string];
  onSelectPathway: (id: string) => void;
  onChangeCompared: (ids: [string, string]) => void;
  onBack: () => void;
  onBuildRoadmap: () => void;
}

interface PathwayCosmicMeta {
  shortName: string;
  orbitalCue: string;
  accent: string;
}

const PATHWAY_COSMIC_META: Record<string, PathwayCosmicMeta> = {
  "science-pcm": {
    shortName: "Science (PCM)",
    orbitalCue: "Systems & Quantitative",
    accent: "#BCA4F5",
  },
  "science-pcb": {
    shortName: "Science (PCB)",
    orbitalCue: "Life & Health",
    accent: "#86D4BE",
  },
  commerce: {
    shortName: "Commerce",
    orbitalCue: "Markets & Strategy",
    accent: "#A2BFE8",
  },
  humanities: {
    shortName: "Humanities",
    orbitalCue: "Society & Expression",
    accent: "#DFB3E6",
  },
  "vocational-diploma": {
    shortName: "Vocational & Diploma",
    orbitalCue: "Applied Making",
    accent: "#E5C08D",
  },
};

function renderPathwayGlyph(id: string) {
  switch (id) {
    case "science-pcm":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="4.2"
            transform="rotate(-28 12 12)"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="4.2"
            transform="rotate(28 12 12)"
            stroke="currentColor"
            strokeWidth="1.4"
            opacity="0.7"
          />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
      );
    case "science-pcb":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 4C7 9 17 9 17 14C17 17.5 12 19.5 7 20"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M17 4C17 9 7 9 7 14C7 17.5 12 19.5 17 20"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
            opacity="0.68"
          />
          <line x1="9" y1="8.5" x2="15" y2="8.5" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
          <line x1="9" y1="15.5" x2="15" y2="15.5" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
        </svg>
      );
    case "commerce":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 4V20M6 8H18M5 14L8 8L11 14H5ZM13 14L16 8L19 14H13Z"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="4" r="1.5" fill="currentColor" />
        </svg>
      );
    case "humanities":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3L13.9 9.6L20.5 11.5L13.9 13.4L12 20L10.1 13.4L3.5 11.5L10.1 9.6L12 3Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="18.2" cy="5.8" r="1.2" fill="currentColor" opacity="0.75" />
        </svg>
      );
    case "vocational-diploma":
    default:
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <polygon
            points="12,3.5 19.4,7.8 19.4,16.2 12,20.5 4.6,16.2 4.6,7.8"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
        </svg>
      );
  }
}

function getCosmicMeta(pathway: PathwayOption): PathwayCosmicMeta {
  return (
    PATHWAY_COSMIC_META[pathway.id] ?? {
      shortName: pathway.name,
      orbitalCue: pathway.category,
      accent: "#BCA4F5",
    }
  );
}

export const StagePathways = memo(function StagePathways({
  preferredDirectionTitle,
  selectedPathwayId,
  comparedPathwayIds,
  onSelectPathway,
  onChangeCompared,
  onBack,
  onBuildRoadmap,
}: StagePathwaysProps) {
  const [viewMode, setViewMode] = useState<"explore" | "compare">("explore");
  const [inspectedId, setInspectedId] = useState<string>(
    () => selectedPathwayId ?? INDIAN_PATHWAYS[0].id
  );
  const [openDetails, setOpenDetails] = useState<{
    subjects: boolean;
    tradeoffs: boolean;
    alternatives: boolean;
  }>({
    subjects: true,
    tradeoffs: false,
    alternatives: false,
  });

  useEffect(() => {
    if (selectedPathwayId) {
      setInspectedId(selectedPathwayId);
    }
  }, [selectedPathwayId]);

  const inspectedPathway =
    INDIAN_PATHWAYS.find((p) => p.id === inspectedId) ?? INDIAN_PATHWAYS[0];
  const inspectedIndex = INDIAN_PATHWAYS.findIndex(
    (p) => p.id === inspectedPathway.id
  );
  const inspectedMeta = getCosmicMeta(inspectedPathway);

  const leftPathway =
    INDIAN_PATHWAYS.find((p) => p.id === comparedPathwayIds[0]) ??
    INDIAN_PATHWAYS[0];
  const rightPathway =
    INDIAN_PATHWAYS.find((p) => p.id === comparedPathwayIds[1]) ??
    INDIAN_PATHWAYS[1];

  const handleInspectRoute = (pathway: PathwayOption) => {
    setInspectedId(pathway.id);
    onSelectPathway(pathway.id);
  };

  const handleCompareThisRoute = (pathwayId: string) => {
    const fallbackSecond =
      INDIAN_PATHWAYS.find((p) => p.id !== pathwayId)?.id ?? INDIAN_PATHWAYS[1].id;
    const secondId =
      comparedPathwayIds[1] !== pathwayId
        ? comparedPathwayIds[1]
        : comparedPathwayIds[0] !== pathwayId
          ? comparedPathwayIds[0]
          : fallbackSecond;
    onChangeCompared([pathwayId, secondId]);
    setViewMode("compare");
  };

  const progressRatio =
    INDIAN_PATHWAYS.length > 1
      ? Math.max(0, inspectedIndex) / (INDIAN_PATHWAYS.length - 1)
      : 0;

  return (
    <section className="stage-enter">
      <div className="section-heading-row stagger-1">
        <div>
          <p className="eyebrow">Step 6 · Post-Class 10 Celestial Routes</p>
          <h1 className="section-title">Explore different futures calmly</h1>
          <p className="lead-copy" style={{ marginBottom: 0 }}>
            {preferredDirectionTitle
              ? `Trace how Indian Class 11–12 streams and diploma routes connect toward "${preferredDirectionTitle}".`
              : "Explore each stream or skill route at your own pace, then compare any two side by side."}
          </p>
        </div>

        <div
          className="segmented-bar"
          role="tablist"
          aria-label="Pathway view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "explore"}
            className={`segmented-btn${viewMode === "explore" ? " is-active" : ""}`}
            onClick={() => setViewMode("explore")}
          >
            Celestial Routes
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "compare"}
            className={`segmented-btn${viewMode === "compare" ? " is-active" : ""}`}
            onClick={() => setViewMode("compare")}
          >
            Compare Two Routes
          </button>
        </div>
      </div>

      {viewMode === "explore" ? (
        <div className="stagger-2" style={{ marginTop: "1.65rem" }}>
          {/* Open-sky celestial route arc */}
          <div className="pathway-orbit-nav" aria-label="Post-Class 10 pathways">
            <div className="pathway-orbit-track" aria-hidden="true">
              <div className="pathway-orbit-track-base" />
              <div
                className="pathway-orbit-track-lit"
                style={{
                  transform: `scaleX(${progressRatio})`,
                }}
              />
            </div>

            <div className="pathway-node-row">
              {INDIAN_PATHWAYS.map((pathway, idx) => {
                const meta = getCosmicMeta(pathway);
                const isInspected = pathway.id === inspectedPathway.id;
                const isTrajectorySelected = selectedPathwayId === pathway.id;
                return (
                  <button
                    key={pathway.id}
                    type="button"
                    aria-pressed={isInspected}
                    className={`pathway-star-node${isInspected ? " is-active" : ""}${isTrajectorySelected ? " is-chosen" : ""}`}
                    style={
                      {
                        "--route-accent": meta.accent,
                        "--item-delay": `${idx * 45}ms`,
                      } as React.CSSProperties
                    }
                    onClick={() => handleInspectRoute(pathway)}
                  >
                    <span className="pathway-star-orb">
                      <span className="pathway-star-ring" aria-hidden="true" />
                      <span className="pathway-star-icon">
                        {renderPathwayGlyph(pathway.id)}
                      </span>
                    </span>
                    <span className="pathway-star-title">{meta.shortName}</span>
                    <span className="pathway-star-cue">{meta.orbitalCue}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progressive open-sky disclosure for inspected route */}
          <article
            key={inspectedPathway.id}
            className="pathway-detail-stage"
            style={
              {
                "--route-accent": inspectedMeta.accent,
              } as React.CSSProperties
            }
          >
            <div className="pathway-detail-header">
              <div>
                <div className="meta-line" style={{ marginBottom: "0.35rem" }}>
                  <span style={{ color: inspectedMeta.accent }}>
                    {inspectedPathway.category}
                  </span>
                  {selectedPathwayId === inspectedPathway.id && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: "var(--accent-primary)" }}>
                        Selected for Trajectory
                      </span>
                    </>
                  )}
                </div>
                <h2 className="pathway-detail-title">{inspectedPathway.name}</h2>
                <p className="pathway-detail-summary">
                  {inspectedPathway.summary}
                </p>
              </div>

              <div className="pathway-detail-actions">
                <button
                  type="button"
                  className={
                    selectedPathwayId === inspectedPathway.id
                      ? "btn-secondary"
                      : "btn-primary"
                  }
                  onClick={() => onSelectPathway(inspectedPathway.id)}
                >
                  {selectedPathwayId === inspectedPathway.id
                    ? "Selected for Trajectory ✓"
                    : "Choose for Trajectory"}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => handleCompareThisRoute(inspectedPathway.id)}
                >
                  Compare with Another →
                </button>
              </div>
            </div>

            <hr className="hairline-divider" />

            {/* Disclosure 1: Core Subjects & Career Possibilities */}
            <div className="pathway-disclosure-block">
              <button
                type="button"
                className="pathway-disclosure-trigger"
                aria-expanded={openDetails.subjects}
                onClick={() =>
                  setOpenDetails((prev) => ({
                    ...prev,
                    subjects: !prev.subjects,
                  }))
                }
              >
                <span>
                  <span className="pathway-disclosure-label">
                    Subjects &amp; Where This Leads
                  </span>
                  <span className="pathway-disclosure-preview">
                    {inspectedPathway.typicalSubjects.slice(0, 3).join(" · ")}
                  </span>
                </span>
                <span className="pathway-disclosure-chevron" aria-hidden="true">
                  {openDetails.subjects ? "−" : "+"}
                </span>
              </button>

              <div
                className={`accordion-panel${openDetails.subjects ? " is-open" : ""}`}
                aria-hidden={!openDetails.subjects}
              >
                <div className="accordion-panel-inner">
                  <div className="pathway-split-cols">
                    <div>
                      <h3 className="pathway-subhead">Typical Subjects</h3>
                      <ul className="clean-list pathway-clean-list">
                        {inspectedPathway.typicalSubjects.map((sub) => (
                          <li key={sub}>{sub}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="pathway-subhead">Career Possibilities</h3>
                      <ul className="clean-list pathway-clean-list">
                        {inspectedPathway.relatedCareers.map((car) => (
                          <li key={car}>{car}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Disclosure 2: Advantages & Honest Trade-offs */}
            <div className="pathway-disclosure-block">
              <button
                type="button"
                className="pathway-disclosure-trigger"
                aria-expanded={openDetails.tradeoffs}
                onClick={() =>
                  setOpenDetails((prev) => ({
                    ...prev,
                    tradeoffs: !prev.tradeoffs,
                  }))
                }
              >
                <span>
                  <span className="pathway-disclosure-label">
                    Advantages &amp; Honest Trade-offs
                  </span>
                  <span className="pathway-disclosure-preview">
                    Strengths, workload, and flexibility considerations
                  </span>
                </span>
                <span className="pathway-disclosure-chevron" aria-hidden="true">
                  {openDetails.tradeoffs ? "−" : "+"}
                </span>
              </button>

              <div
                className={`accordion-panel${openDetails.tradeoffs ? " is-open" : ""}`}
                aria-hidden={!openDetails.tradeoffs}
              >
                <div className="accordion-panel-inner">
                  <div className="pathway-split-cols">
                    <div>
                      <h3 className="pathway-subhead">What Keeps Doors Open</h3>
                      <ul className="clean-list pathway-clean-list">
                        {inspectedPathway.advantages.map((adv) => (
                          <li key={adv}>{adv}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="pathway-subhead">Trade-offs to Weigh</h3>
                      <ul className="clean-list pathway-clean-list">
                        {inspectedPathway.tradeoffs.map((tr) => (
                          <li key={tr}>{tr}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Disclosure 3: Educational Requirements & Alternative Indian Routes */}
            <div className="pathway-disclosure-block">
              <button
                type="button"
                className="pathway-disclosure-trigger"
                aria-expanded={openDetails.alternatives}
                onClick={() =>
                  setOpenDetails((prev) => ({
                    ...prev,
                    alternatives: !prev.alternatives,
                  }))
                }
              >
                <span>
                  <span className="pathway-disclosure-label">
                    Educational Requirements &amp; Alternative Routes
                  </span>
                  <span className="pathway-disclosure-preview">
                    Board prerequisites, lateral entry, and interdisciplinary degrees
                  </span>
                </span>
                <span className="pathway-disclosure-chevron" aria-hidden="true">
                  {openDetails.alternatives ? "−" : "+"}
                </span>
              </button>

              <div
                className={`accordion-panel${openDetails.alternatives ? " is-open" : ""}`}
                aria-hidden={!openDetails.alternatives}
              >
                <div className="accordion-panel-inner">
                  <div className="pathway-split-cols">
                    <div>
                      <h3 className="pathway-subhead">Alternative Routes</h3>
                      <ul className="clean-list pathway-clean-list">
                        {inspectedPathway.alternativeRoutes.map((route) => (
                          <li key={route}>{route}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="pathway-subhead">
                        Requirements &amp; Verification
                      </h3>
                      <p className="pathway-requirement-copy">
                        {inspectedPathway.generalRequirements}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      ) : (
        /* Open-sky Side-by-Side Comparison View */
        <div className="pathway-compare-open stagger-2" style={{ marginTop: "1.5rem" }}>
          <div className="pathway-compare-selectors">
            <div>
              <label htmlFor="compare-left" className="pathway-select-label">
                Route A
              </label>
              <select
                id="compare-left"
                className="select-input"
                value={leftPathway.id}
                onChange={(e) =>
                  onChangeCompared([e.target.value, rightPathway.id])
                }
              >
                {INDIAN_PATHWAYS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn-ghost pathway-swap-btn"
              aria-label="Swap Route A and Route B"
              onClick={() =>
                onChangeCompared([rightPathway.id, leftPathway.id])
              }
            >
              ⇄ Swap
            </button>

            <div>
              <label htmlFor="compare-right" className="pathway-select-label">
                Route B
              </label>
              <select
                id="compare-right"
                className="select-input"
                value={rightPathway.id}
                onChange={(e) =>
                  onChangeCompared([leftPathway.id, e.target.value])
                }
              >
                {INDIAN_PATHWAYS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <hr className="hairline-divider" />

          <div className="pathway-compare-columns">
            {[leftPathway, rightPathway].map((pw, idx) => {
              const meta = getCosmicMeta(pw);
              const isSelected = selectedPathwayId === pw.id;
              return (
                <article
                  key={`${pw.id}-${idx}`}
                  className="pathway-compare-col"
                  style={
                    {
                      "--route-accent": meta.accent,
                    } as React.CSSProperties
                  }
                >
                  <div className="pathway-compare-col-head">
                    <span
                      className="pathway-compare-glyph"
                      style={{ color: meta.accent }}
                    >
                      {renderPathwayGlyph(pw.id)}
                    </span>
                    <div>
                      <div className="meta-line" style={{ marginBottom: "0.18rem" }}>
                        <span style={{ color: meta.accent }}>{pw.category}</span>
                      </div>
                      <h2 className="pathway-compare-name">{pw.name}</h2>
                    </div>
                  </div>

                  <p className="pathway-compare-summary">{pw.summary}</p>

                  <div style={{ marginBottom: "1.1rem" }}>
                    <button
                      type="button"
                      className={isSelected ? "btn-secondary" : "btn-ghost"}
                      onClick={() => onSelectPathway(pw.id)}
                    >
                      {isSelected
                        ? "Selected for Trajectory ✓"
                        : "Select for Trajectory"}
                    </button>
                  </div>

                  <div className="pathway-compare-section">
                    <h3 className="pathway-subhead">Typical Subjects</h3>
                    <ul className="clean-list pathway-clean-list">
                      {pw.typicalSubjects.map((sub) => (
                        <li key={sub}>{sub}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pathway-compare-section">
                    <h3 className="pathway-subhead">Career Possibilities</h3>
                    <ul className="clean-list pathway-clean-list">
                      {pw.relatedCareers.map((car) => (
                        <li key={car}>{car}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pathway-compare-section">
                    <h3 className="pathway-subhead">Advantages</h3>
                    <ul className="clean-list pathway-clean-list">
                      {pw.advantages.map((adv) => (
                        <li key={adv}>{adv}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pathway-compare-section">
                    <h3 className="pathway-subhead">Honest Trade-offs</h3>
                    <ul className="clean-list pathway-clean-list">
                      {pw.tradeoffs.map((tr) => (
                        <li key={tr}>{tr}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pathway-compare-section">
                    <h3 className="pathway-subhead">
                      Alternative &amp; Degree Routes
                    </h3>
                    <ul className="clean-list pathway-clean-list">
                      {pw.alternativeRoutes.map((route) => (
                        <li key={route}>{route}</li>
                      ))}
                    </ul>
                  </div>

                  <p className="pathway-requirement-copy">
                    <strong style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                      Requirements:{" "}
                    </strong>
                    {pw.generalRequirements}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <div className="stage-footer stagger-4">
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back to Reflection
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={onBuildRoadmap}
        >
          Build My Trajectory
        </button>
      </div>
    </section>
  );
});
