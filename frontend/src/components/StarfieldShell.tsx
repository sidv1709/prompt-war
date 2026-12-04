import { memo, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { STAGE_ORDER } from "../services/storage";
import type { JourneyStage } from "../types/polaris";
import { PolarisStarMark } from "./CelestialIcons";

export type NavStageFlags = Partial<Record<JourneyStage, boolean>>;

interface StarfieldShellProps {
  currentStage: JourneyStage;
  sidebarUnlocked: boolean;
  unlockedStages: NavStageFlags;
  completedStages: NavStageFlags;
  staleStages: NavStageFlags;
  canExploreAnotherDirection: boolean;
  isDemoMode: boolean;
  animateStarfieldIntro?: boolean;
  isTransitioning?: boolean;
  onNavigate: (stage: JourneyStage) => void;
  onEditConstellation: () => void;
  onExploreAnotherDirection: () => void;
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
  intersection: "Intersection",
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

const StarfieldBackdrop = memo(function StarfieldBackdrop({
  animateIntro,
}: {
  animateIntro: boolean;
}) {
  return (
    <>
      <div
        className={`polaris-ambient${animateIntro ? " is-intro-fade" : ""}`}
        aria-hidden="true"
      />
      <div
        className={`polaris-starfield${animateIntro ? " is-intro-fade" : ""}`}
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
              } as CSSProperties
            }
          />
        ))}
      </div>
    </>
  );
});

function renderStageIcon(stage: JourneyStage) {
  switch (stage) {
    case "understand":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "constellation":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="6" cy="7" r="2" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="18" cy="6" r="2" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="17" r="2.2" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M7.7 8.1L10.8 15.1M16.5 7.5L13.4 15.1M8 6.8L16 6.2"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </svg>
      );
    case "intersection":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="9.5" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="14.5" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "experience":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <polygon
            points="7,5.5 19,12 7,18.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "reflection":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.5L13.9 9.8L20.2 11.7L13.9 13.6L12 19.9L10.1 13.6L3.8 11.7L10.1 9.8L12 3.5Z"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "pathways":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M6 19V11M6 11C6 7.5 9.5 6 13.5 6H18M15.5 3.5L18.5 6L15.5 8.5M12 19V13.5C12 11.5 13.5 10.5 16 10.5H18"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "trajectory":
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4.5 18.5C8 10.5 13.5 7 19.5 5.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="5" cy="18" r="2" fill="currentColor" />
          <circle cx="19" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
}

export const StarfieldShell = memo(function StarfieldShell({
  currentStage,
  sidebarUnlocked,
  unlockedStages,
  completedStages,
  staleStages,
  canExploreAnotherDirection,
  isDemoMode,
  animateStarfieldIntro = false,
  isTransitioning = false,
  onNavigate,
  onEditConstellation,
  onExploreAnotherDirection,
  onExitDemo,
  onResetJourney,
  children,
}: StarfieldShellProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== "undefined" ? Boolean(document.hidden) : false
  );

  const isArrival = currentStage === "arrival";
  const showSidebar = !isArrival && sidebarUnlocked;
  const isWideSky =
    currentStage === "constellation" || currentStage === "intersection";

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibilityChange = () => {
      setIsTabHidden(Boolean(document.hidden));
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentStage, sidebarUnlocked]);

  useEffect(() => {
    if (!confirmResetOpen && !mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setConfirmResetOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmResetOpen, mobileMenuOpen]);

  const handleStageSelect = (stage: JourneyStage) => {
    setMobileMenuOpen(false);
    onNavigate(stage);
  };

  return (
    <div
      className={`polaris-shell${showSidebar ? " has-sidebar" : ""}${showSidebar && sidebarCollapsed ? " has-sidebar-collapsed" : ""}${isTabHidden ? " is-tab-hidden" : ""}`}
    >
      <StarfieldBackdrop animateIntro={animateStarfieldIntro} />

      {!isArrival && !sidebarUnlocked && (
        <header className="journey-nav">
          <div className="journey-nav-inner">
            <button
              type="button"
              className="nav-brand"
              onClick={() => handleStageSelect("arrival")}
              title="Return to Arrival"
            >
              <PolarisStarMark size={18} />
              <span className="nav-brand-text">Polaris</span>
            </button>

            <nav className="journey-track" aria-label="Exploration journey">
              {JOURNEY_STAGES.map((stage, i) => {
                const unlocked = Boolean(unlockedStages[stage]);
                const isActive = stage === currentStage;
                const isCompleted = Boolean(completedStages[stage]);

                return (
                  <div key={stage} className="journey-node-group">
                    {i > 0 && (
                      <span
                        aria-hidden="true"
                        className={`journey-connector${unlocked ? " is-lit" : ""}`}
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
                      onClick={() => handleStageSelect(stage)}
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

      {showSidebar && (
        <>
          {/* Compact mobile top trigger bar */}
          <header className="mobile-nav-bar">
            <button
              type="button"
              className="nav-brand"
              onClick={() => handleStageSelect("arrival")}
              title="Return to Arrival"
            >
              <PolarisStarMark size={17} />
              <span className="nav-brand-text">Polaris</span>
            </button>

            <span className="mobile-stage-title">{STAGE_LABELS[currentStage]}</span>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-expanded={mobileMenuOpen}
              aria-controls="polaris-sidebar-nav"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 7H20M4 12H20M4 17H20"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <span>Menu</span>
            </button>
          </header>

          {mobileMenuOpen && (
            <div
              className="sidebar-mobile-backdrop"
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
            />
          )}

          {/* Persistent Cosmic Left Sidebar */}
          <aside
            id="polaris-sidebar-nav"
            aria-label="Journey navigation"
            className={`polaris-sidebar${sidebarCollapsed ? " is-collapsed" : ""}${mobileMenuOpen ? " is-mobile-open" : ""}`}
          >
            <div className="sidebar-brand-row">
              <button
                type="button"
                className="nav-brand"
                onClick={() => handleStageSelect("arrival")}
                title="Return to Arrival"
              >
                <PolarisStarMark size={18} />
                <span className="nav-brand-text sidebar-hide-collapsed">
                  Polaris
                </span>
              </button>

              <button
                type="button"
                className="sidebar-mobile-close"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                ×
              </button>
            </div>

            <nav className="sidebar-stages" aria-label="Journey stages">
              {JOURNEY_STAGES.map((stage) => {
                const unlocked = Boolean(unlockedStages[stage]);
                const isActive = stage === currentStage;
                const isCompleted = Boolean(completedStages[stage]);
                const isOutdated = Boolean(staleStages[stage]);

                return (
                  <button
                    key={stage}
                    type="button"
                    disabled={!unlocked}
                    aria-current={isActive ? "step" : undefined}
                    title={
                      !unlocked
                        ? `${STAGE_LABELS[stage]} — complete earlier steps first`
                        : isOutdated
                          ? `${STAGE_LABELS[stage]} — will refresh from your updated interests`
                          : STAGE_LABELS[stage]
                    }
                    className={`sidebar-stage-btn${isActive ? " is-active" : ""}${isCompleted ? " is-completed" : ""}${isOutdated ? " is-outdated" : ""}`}
                    onClick={() => handleStageSelect(stage)}
                  >
                    <span className="sidebar-item-icon">{renderStageIcon(stage)}</span>
                    <span className="sidebar-item-label sidebar-hide-collapsed">
                      {STAGE_LABELS[stage]}
                    </span>
                    <span className="sidebar-item-meta sidebar-hide-collapsed">
                      {isOutdated && unlocked ? (
                        <span
                          className="sidebar-stale-dot"
                          title="Needs refresh from updated interests"
                          aria-label="Outdated"
                        />
                      ) : isCompleted ? (
                        <svg
                          className="sidebar-check-icon"
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-label="Completed"
                        >
                          <path
                            d="M5 12.5L9.5 17L19 7.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="sidebar-footer">
              <div className="sidebar-divider" aria-hidden="true" />

              <button
                type="button"
                className="sidebar-action-btn"
                title="Edit Constellation"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onEditConstellation();
                }}
              >
                <span className="sidebar-item-icon">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M12 20H20.5M16.5 3.5A2.1 2.1 0 0 1 19.5 6.5L7.5 18.5L3.5 19.5L4.5 15.5L16.5 3.5Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="sidebar-item-label sidebar-hide-collapsed">
                  Edit Constellation
                </span>
              </button>

              <button
                type="button"
                className="sidebar-action-btn"
                disabled={!canExploreAnotherDirection}
                title={
                  canExploreAnotherDirection
                    ? "Explore Another Direction"
                    : "Explore intersections or reflection first"
                }
                onClick={() => {
                  setMobileMenuOpen(false);
                  onExploreAnotherDirection();
                }}
              >
                <span className="sidebar-item-icon">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
                    <path
                      d="M15.8 8.2L13.5 13.5L8.2 15.8L10.5 10.5L15.8 8.2Z"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="sidebar-item-label sidebar-hide-collapsed">
                  Explore Another Direction
                </span>
              </button>

              {isDemoMode && (
                <button
                  type="button"
                  className="sidebar-action-btn"
                  title="Exit Sample Journey"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExitDemo();
                  }}
                >
                  <span className="sidebar-item-icon">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M9 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H9M16 17L21 12L16 7M21 12H9"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="sidebar-item-label sidebar-hide-collapsed">
                    Exit Sample
                  </span>
                </button>
              )}

              <button
                type="button"
                className="sidebar-action-btn is-danger"
                title="Reset Journey"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setConfirmResetOpen(true);
                }}
              >
                <span className="sidebar-item-icon">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M3 12A9 9 0 1 0 5.6 5.6L3 8.2M3 3.5V8.2H7.7"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="sidebar-item-label sidebar-hide-collapsed">
                  Reset Journey
                </span>
              </button>

              <button
                type="button"
                className="sidebar-action-btn sidebar-collapse-btn"
                aria-expanded={!sidebarCollapsed}
                title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                onClick={() => setSidebarCollapsed((prev) => !prev)}
              >
                <span className="sidebar-item-icon">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect
                      x="3.5"
                      y="4.5"
                      width="17"
                      height="15"
                      rx="2.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M9.5 4.5V19.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    {sidebarCollapsed ? (
                      <path
                        d="M13.5 9.5L16 12L13.5 14.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ) : (
                      <path
                        d="M15.5 9.5L13 12L15.5 14.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </svg>
                </span>
                <span className="sidebar-item-label sidebar-hide-collapsed">
                  Collapse Sidebar
                </span>
              </button>
            </div>
          </aside>
        </>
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
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setConfirmResetOpen(false);
            }
          }}
        >
          <div className="modal-card">
            <h2
              id="reset-dialog-title"
              className="section-title"
              style={{ fontSize: "1.28rem" }}
            >
              Start from a blank sky?
            </h2>
            <p className="text-muted" style={{ margin: "0 0 1.25rem", fontSize: "0.9rem" }}>
              This clears your saved interests, simulations, directions, pathways,
              and 7-day plan on this device and returns you to Arrival.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setConfirmResetOpen(false)}
              >
                Cancel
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
});
