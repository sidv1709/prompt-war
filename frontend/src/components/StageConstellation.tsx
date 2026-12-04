import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { DiscoveryRound, UncertaintyAction } from "../types/polaris";
import { condenseInterestLabel } from "../utils/interestLabels";
import { SourceNotice } from "./SourceNotice";

interface StageConstellationProps {
  currentRound: 1 | 2 | 3;
  rounds: Record<1 | 2 | 3, DiscoveryRound>;
  loadingRound: boolean;
  errorMessage: string | null;
  fallbackReason?: string;
  onToggleInterest: (round: 1 | 2 | 3, interest: string) => void;
  onAddCustomInterest: (round: 1 | 2 | 3, interest: string) => void;
  onUncertaintyAction: (round: 1 | 2 | 3, action: UncertaintyAction) => void;
  onSwitchRound: (round: 1 | 2 | 3) => void;
  onNextStep: () => void;
  onBack: () => void;
  onRetryRound: () => void;
}

const UNCERTAINTY_BUTTONS: Array<{ id: UncertaintyAction; label: string }> = [
  { id: "not-sure", label: "I'm not sure." },
  { id: "nothing-interests", label: "Nothing here interests me." },
  { id: "surprise-me", label: "Surprise me." },
  { id: "explore-different", label: "Explore something different." },
];

const ROUND_THEMES: Record<1 | 2 | 3, string> = {
  1: "Round 1 of 3 · Initial Sparks",
  2: "Round 2 of 3 · Everyday Activities",
  3: "Round 3 of 3 · Ways of Working",
};

interface StarNode {
  fullText: string;
  displayLabel: string;
  isCondensed: boolean;
  x: number;
  y: number;
  diameter: number;
  floatDuration: number;
  floatDelay: number;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}

function computeConstellationLayout(
  options: string[],
  width: number,
  height: number
): StarNode[] {
  const n = options.length;
  if (n === 0) return [];

  const compact = width < 640;
  const baseMin = compact ? 86 : 102;
  const baseMax = compact ? 132 : 154;

  const nodes: StarNode[] = options.map((fullText, idx) => {
    const displayLabel = condenseInterestLabel(fullText);
    const longestWordLen = displayLabel
      .split(/\s+/)
      .reduce((max, word) => Math.max(max, word.length), 0);

    const charFactor = Math.max(0, displayLabel.length - 8) * (compact ? 1.0 : 1.15);
    const wordWidthFactor =
      Math.max(0, longestWordLen - 7) * (compact ? 3.2 : 3.8);
    const diameter = Math.min(
      baseMax,
      Math.round(
        Math.max(baseMin, baseMin + charFactor * 0.72 + wordWidthFactor * 0.68)
      )
    );

    // Wide organic golden-angle distribution across open space
    const seed = (fullText.charCodeAt(0) % 13) * 0.14;
    const angle = idx * 2.39996 + 0.35 + seed;
    const radialFraction = Math.sqrt((idx + 0.6) / (n + 0.5));
    const rx = width * (compact ? 0.41 : 0.44) * radialFraction;
    const ry = height * (compact ? 0.42 : 0.42) * radialFraction;

    return {
      fullText,
      displayLabel,
      isCondensed:
        displayLabel.toLowerCase() !== fullText.trim().replace(/\s+/g, " ").toLowerCase(),
      x: width / 2 + Math.cos(angle) * rx,
      y: height / 2 + Math.sin(angle) * ry,
      diameter,
      floatDuration: 7.2 + (idx % 4) * 1.15,
      floatDelay: (idx % 5) * 0.5,
    };
  });

  const padEdge = compact ? 12 : 20;
  const gap = compact ? 12 : 24;

  // Deterministic collision-free relaxation so labels and circular nodes never overlap or clip
  for (let iter = 0; iter < 150; iter++) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = nodes[i];
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.01) {
          dx = 0.5;
          dy = 0.5;
          dist = Math.hypot(dx, dy);
        }
        const minDist = (a.diameter + b.diameter) / 2 + gap;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.52;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }

    for (let i = 0; i < n; i++) {
      const node = nodes[i];
      const r = node.diameter / 2 + padEdge;
      node.x = Math.max(r, Math.min(width - r, node.x));
      node.y = Math.max(r, Math.min(height - r, node.y));
    }
  }

  return nodes;
}

export function StageConstellation({
  currentRound,
  rounds,
  loadingRound,
  errorMessage,
  fallbackReason,
  onToggleInterest,
  onAddCustomInterest,
  onUncertaintyAction,
  onSwitchRound,
  onNextStep,
  onBack,
  onRetryRound,
}: StageConstellationProps) {
  const skyRef = useRef<HTMLDivElement | null>(null);
  const tooltipBaseId = useId();
  const [skySize, setSkySize] = useState({ width: 1120, height: 540 });
  const [customDraft, setCustomDraft] = useState("");
  const [sparkPoint, setSparkPoint] = useState<{
    x: number;
    y: number;
    key: number;
  } | null>(null);

  // Smooth round transition & celestial loader choreography
  const [renderedRound, setRenderedRound] = useState<1 | 2 | 3>(currentRound);
  const [isDissolving, setIsDissolving] = useState(false);
  const [showCelestialLoader, setShowCelestialLoader] = useState(loadingRound);
  const [revealGen, setRevealGen] = useState(0);
  const dissolveStartedAtRef = useRef<number>(0);

  // Non-overlapping single-tooltip state
  const [hoveredOption, setHoveredOption] = useState<string | null>(null);
  const [focusedOption, setFocusedOption] = useState<string | null>(null);
  const [inspectedOption, setInspectedOption] = useState<string | null>(null);
  const lastPointerTypeRef = useRef<string>("mouse");
  const isKeyboardNavRef = useRef<boolean>(false);
  const touchTooltipTimerRef = useRef<number | null>(null);

  const clearTouchTimer = () => {
    if (touchTooltipTimerRef.current !== null) {
      window.clearTimeout(touchTooltipTimerRef.current);
      touchTooltipTimerRef.current = null;
    }
  };

  const dismissAllTooltips = () => {
    clearTouchTimer();
    setHoveredOption(null);
    setFocusedOption(null);
    setInspectedOption(null);
  };

  const showTemporaryTapTooltip = (option: string) => {
    clearTouchTimer();
    setInspectedOption(option);
    touchTooltipTimerRef.current = window.setTimeout(() => {
      setInspectedOption((prev) => (prev === option ? null : prev));
      touchTooltipTimerRef.current = null;
    }, 2800);
  };

  useEffect(() => {
    const el = skyRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 100) {
        setSkySize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };
    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Track keyboard vs pointer modality so mouse clicks never trigger focus tooltips
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "Tab" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        isKeyboardNavRef.current = true;
      }
      if (e.key === "Escape") {
        dismissAllTooltips();
      }
    };
    const onPointerDown = () => {
      isKeyboardNavRef.current = false;
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      clearTouchTimer();
    };
  }, []);

  // Dismiss any active tooltip when clicking/tapping outside a star
  useEffect(() => {
    if (!hoveredOption && !focusedOption && !inspectedOption) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        !target ||
        !target.closest(".constellation-node, .constellation-info-trigger")
      ) {
        dismissAllTooltips();
      }
    };
    window.addEventListener("pointerdown", handleOutsidePointerDown, true);
    return () => {
      window.removeEventListener("pointerdown", handleOutsidePointerDown, true);
    };
  }, [hoveredOption, focusedOption, inspectedOption]);

  // Orchestrate fade-out -> celestial loader -> staggered emergence when fetching or switching rounds
  useEffect(() => {
    const reduced = prefersReducedMotion();
    dismissAllTooltips();

    if (loadingRound) {
      if (reduced) {
        setIsDissolving(false);
        setShowCelestialLoader(true);
        return;
      }
      dissolveStartedAtRef.current = Date.now();
      setIsDissolving(true);
      const loaderTimer = window.setTimeout(() => {
        setShowCelestialLoader(true);
      }, 180);
      return () => window.clearTimeout(loaderTimer);
    }

    // API completed or user switched between cached rounds
    if (reduced) {
      setShowCelestialLoader(false);
      setIsDissolving(false);
      setRenderedRound(currentRound);
      setRevealGen((g) => g + 1);
      return;
    }

    if (showCelestialLoader) {
      setShowCelestialLoader(false);
      setIsDissolving(false);
      setRenderedRound(currentRound);
      setRevealGen((g) => g + 1);
      return;
    }

    if (currentRound !== renderedRound) {
      setIsDissolving(true);
      const elapsed =
        dissolveStartedAtRef.current > 0
          ? Date.now() - dissolveStartedAtRef.current
          : 0;
      const waitMs = Math.max(0, 220 - elapsed);
      const swapTimer = window.setTimeout(() => {
        dissolveStartedAtRef.current = 0;
        setRenderedRound(currentRound);
        setIsDissolving(false);
        setRevealGen((g) => g + 1);
      }, waitMs);
      return () => window.clearTimeout(swapTimer);
    }

    // Same round finished loading (e.g. quick retry)
    if (isDissolving) {
      setIsDissolving(false);
      setRevealGen((g) => g + 1);
    }
  }, [loadingRound, currentRound, renderedRound, showCelestialLoader, isDissolving]);

  const activeRound = rounds[renderedRound];
  const headerRound = rounds[currentRound];
  const selectedList = activeRound.selected;
  const selectedSet = useMemo(() => new Set(selectedList), [selectedList]);

  const isCompactWidth = skySize.width < 640;
  const adaptiveMinHeight = useMemo(() => {
    const count = activeRound.options.length;
    if (isCompactWidth) {
      return count > 11 ? 620 : 500;
    }
    return count > 12 ? 530 : undefined;
  }, [activeRound.options.length, isCompactWidth]);

  const nodes = useMemo(
    () =>
      computeConstellationLayout(
        activeRound.options,
        skySize.width,
        skySize.height
      ),
    [activeRound.options, skySize.width, skySize.height]
  );

  const nodeMap = useMemo(
    () => new Map(nodes.map((node) => [node.fullText, node])),
    [nodes]
  );

  const connections = useMemo(() => {
    const pairs: Array<{
      id: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }> = [];
    for (let i = 0; i < selectedList.length - 1; i++) {
      const from = nodeMap.get(selectedList[i]);
      const to = nodeMap.get(selectedList[i + 1]);
      if (from && to) {
        pairs.push({
          id: `${renderedRound}-${from.fullText}__${to.fullText}`,
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
        });
      }
    }
    return pairs;
  }, [selectedList, nodeMap, renderedRound]);

  const activeTooltipOption = hoveredOption ?? focusedOption ?? inspectedOption;

  const handleStarClick = (node: StarNode) => {
    if (isDissolving || showCelestialLoader) return;
    const willSelect = !selectedSet.has(node.fullText);
    onToggleInterest(renderedRound, node.fullText);

    if (willSelect && selectedList.length >= 1) {
      setSparkPoint({ x: node.x, y: node.y, key: Date.now() });
    }

    if (lastPointerTypeRef.current === "touch") {
      if (node.isCondensed) {
        if (inspectedOption === node.fullText) {
          dismissAllTooltips();
        } else {
          setHoveredOption(null);
          setFocusedOption(null);
          showTemporaryTapTooltip(node.fullText);
        }
      } else {
        dismissAllTooltips();
      }
      return;
    }

    // Selecting a star with pointer or keyboard must never leave its tooltip visible
    dismissAllTooltips();
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customDraft.trim().slice(0, 60);
    if (!cleaned) return;
    onAddCustomInterest(renderedRound, cleaned);
    setCustomDraft("");
  };

  const canAdvance =
    headerRound.selected.length > 0 || Boolean(headerRound.uncertaintyAction);

  return (
    <section className="stage-enter">
      <div className="constellation-chrome">
        <div className="section-heading-row stagger-1">
          <div>
            <p className="eyebrow">{ROUND_THEMES[currentRound]}</p>
            <h1 className="section-title">{headerRound.promptLabel}</h1>
          </div>

          <div
            className="meta-line"
            role="group"
            aria-label="Discovery rounds"
            style={{ gap: "0.55rem" }}
          >
            {([1, 2, 3] as const).map((r) => {
              const available = r === 1 || rounds[r].options.length > 0;
              const active = currentRound === r;
              return (
                <button
                  key={r}
                  type="button"
                  disabled={!available || loadingRound}
                  className="nav-quiet-btn"
                  style={{
                    color: active
                      ? "var(--accent-primary)"
                      : available
                        ? "var(--text-primary)"
                        : "var(--text-secondary)",
                    opacity: available ? 1 : 0.4,
                    fontWeight: active ? 500 : 400,
                  }}
                  onClick={() => onSwitchRound(r)}
                >
                  {active ? `● Round ${r}` : `○ Round ${r}`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="stagger-2">
          <SourceNotice source={headerRound.source} reason={fallbackReason} />
        </div>

        {errorMessage && (
          <div className="banner-notice stagger-2" role="alert">
            <span>{errorMessage}</span>
            <button
              type="button"
              className="btn-secondary"
              onClick={onRetryRound}
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      <div
        ref={skyRef}
        className="constellation-sky stagger-3"
        style={
          adaptiveMinHeight ? { minHeight: `${adaptiveMinHeight}px` } : undefined
        }
      >
        {showCelestialLoader ? (
          <div className="celestial-loader-overlay" aria-live="polite">
            <div className="celestial-loader" aria-hidden="true">
              <span className="celestial-loader-ring-outer" />
              <span className="celestial-loader-ring" />
              <svg
                className="celestial-loader-star"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
                  fill="#BCA4F5"
                />
              </svg>
            </div>
            <span>Shaping your next constellation...</span>
          </div>
        ) : (
          <>
            <svg
              className={`constellation-svg${isDissolving ? " is-dissolving" : ""}`}
              viewBox={`0 0 ${skySize.width} ${skySize.height}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="constellationStroke"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#BCA4F5" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#A2BFE8" stopOpacity="0.72" />
                </linearGradient>
              </defs>

              {connections.map((conn) => (
                <g key={conn.id}>
                  <line
                    pathLength={1}
                    x1={conn.x1}
                    y1={conn.y1}
                    x2={conn.x2}
                    y2={conn.y2}
                    className="connection-glow-line"
                  />
                  <line
                    pathLength={1}
                    x1={conn.x1}
                    y1={conn.y1}
                    x2={conn.x2}
                    y2={conn.y2}
                    stroke="url(#constellationStroke)"
                    strokeWidth="1.3"
                    className="connection-animated"
                  />
                </g>
              ))}

              {sparkPoint && (
                <g key={sparkPoint.key}>
                  <circle
                    cx={sparkPoint.x}
                    cy={sparkPoint.y}
                    r="18"
                    fill="none"
                    stroke="#BCA4F5"
                    strokeWidth="1.4"
                    className="spark-dot"
                  />
                  <circle
                    cx={sparkPoint.x - 16}
                    cy={sparkPoint.y - 11}
                    r="2"
                    fill="#A2BFE8"
                    className="spark-dot"
                  />
                  <circle
                    cx={sparkPoint.x + 17}
                    cy={sparkPoint.y + 9}
                    r="2"
                    fill="#F5F3FA"
                    className="spark-dot"
                  />
                </g>
              )}
            </svg>

            {nodes.map((node, idx) => {
              const isSelected = selectedSet.has(node.fullText);
              const isTooltipOpen =
                node.isCondensed && activeTooltipOption === node.fullText;
              const tooltipId = `${tooltipBaseId}-${idx}`;
              const verticalPos = node.y < 120 ? "is-below" : "is-above";
              const horizontalPos =
                node.x < 145
                  ? "align-left"
                  : node.x > skySize.width - 145
                    ? "align-right"
                    : "align-center";
              const revealDelay = Math.min(idx * 38, 460);

              return (
                <div
                  key={`${revealGen}-${node.fullText}`}
                  className={`constellation-node-wrap${isSelected ? " is-selected" : ""}${isTooltipOpen ? " is-tooltip-open" : ""}`}
                  style={
                    {
                      left: `${node.x}px`,
                      top: `${node.y}px`,
                      width: `${node.diameter}px`,
                      height: `${node.diameter}px`,
                      "--float-duration": `${node.floatDuration}s`,
                      "--float-delay": `${node.floatDelay}s`,
                    } as React.CSSProperties
                  }
                >
                  <div
                    className={`constellation-node-reveal${isDissolving ? " is-dissolving" : ""}`}
                    style={
                      {
                        "--reveal-delay": `${revealDelay}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={node.fullText}
                      aria-describedby={isTooltipOpen ? tooltipId : undefined}
                      className={`constellation-node${isSelected ? " is-selected" : ""}`}
                      onPointerDown={(e) => {
                        lastPointerTypeRef.current = e.pointerType || "mouse";
                      }}
                      onPointerEnter={(e) => {
                        if (node.isCondensed && e.pointerType !== "touch") {
                          setHoveredOption(node.fullText);
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType !== "touch") {
                          setHoveredOption((prev) =>
                            prev === node.fullText ? null : prev
                          );
                        }
                      }}
                      onMouseLeave={() => {
                        setHoveredOption((prev) =>
                          prev === node.fullText ? null : prev
                        );
                      }}
                      onFocus={(e) => {
                        if (!node.isCondensed) return;
                        let focusVisible = false;
                        try {
                          focusVisible = e.currentTarget.matches(":focus-visible");
                        } catch {
                          focusVisible = false;
                        }
                        if (isKeyboardNavRef.current || focusVisible) {
                          setFocusedOption(node.fullText);
                        }
                      }}
                      onBlur={() => {
                        setFocusedOption((prev) =>
                          prev === node.fullText ? null : prev
                        );
                      }}
                      onClick={() => handleStarClick(node)}
                    >
                      <span
                        className="constellation-star-core"
                        aria-hidden="true"
                      />
                      <span className="constellation-node-label">
                        {node.displayLabel}
                      </span>
                    </button>

                    {node.isCondensed && (
                      <button
                        type="button"
                        className={`constellation-info-trigger${inspectedOption === node.fullText ? " is-open" : ""}`}
                        aria-label={`View full spark description: ${node.fullText}`}
                        aria-expanded={inspectedOption === node.fullText}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (inspectedOption === node.fullText) {
                            dismissAllTooltips();
                          } else {
                            showTemporaryTapTooltip(node.fullText);
                          }
                        }}
                      >
                        i
                      </button>
                    )}

                    {node.isCondensed && (
                      <div
                        id={tooltipId}
                        role="tooltip"
                        aria-hidden={!isTooltipOpen}
                        className={`constellation-tooltip ${verticalPos} ${horizontalPos}${isTooltipOpen ? " is-open" : ""}`}
                      >
                        <span className="constellation-tooltip-hint">
                          Full spark
                        </span>
                        {node.fullText}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="constellation-chrome stagger-4">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            marginTop: "1rem",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.42rem",
              alignItems: "center",
            }}
          >
            {UNCERTAINTY_BUTTONS.map((btn) => {
              const active = headerRound.uncertaintyAction === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  disabled={loadingRound}
                  className={`segmented-btn${active ? " is-active" : ""}`}
                  onClick={() => onUncertaintyAction(currentRound, btn.id)}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleAddCustom}
            style={{
              display: "flex",
              gap: "0.5rem",
              flex: "1 1 250px",
              maxWidth: "350px",
            }}
          >
            <label htmlFor="custom-curiosity" className="sr-only">
              Add your own curiosity spark
            </label>
            <input
              id="custom-curiosity"
              type="text"
              className="text-input"
              maxLength={60}
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              placeholder="Add your own spark..."
            />
            <button
              type="submit"
              className="btn-secondary"
              disabled={!customDraft.trim() || loadingRound}
            >
              Add
            </button>
          </form>
        </div>

        <div className="stage-footer">
          <button type="button" className="btn-ghost" onClick={onBack}>
            Back
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <span className="text-muted tabular-nums" style={{ fontSize: "0.82rem" }}>
              {headerRound.selected.length} connected
            </span>
            <button
              type="button"
              className="btn-primary"
              disabled={loadingRound || !canAdvance}
              onClick={onNextStep}
            >
              {currentRound < 3 ? "Next Constellation" : "Reveal Intersections"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
