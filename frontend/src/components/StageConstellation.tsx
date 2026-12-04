import { useEffect, useMemo, useRef, useState } from "react";
import type { DiscoveryRound, UncertaintyAction } from "../types/polaris";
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
  label: string;
  x: number;
  y: number;
  diameter: number;
  floatDuration: number;
  floatDelay: number;
}

function computeConstellationLayout(
  options: string[],
  width: number,
  height: number
): StarNode[] {
  const n = options.length;
  if (n === 0) return [];

  const compact = width < 640;
  const baseMin = compact ? 78 : 96;
  const baseMax = compact ? 102 : 132;

  const nodes: StarNode[] = options.map((label, idx) => {
    const lengthBoost = Math.min(20, Math.max(0, label.length - 10) * 0.72);
    const tierOffset = (idx % 3) * (compact ? 7 : 12);
    const diameter = Math.min(
      baseMax,
      Math.round(baseMin + tierOffset + lengthBoost * 0.55)
    );

    // Wide organic golden-angle distribution across open space
    const seed = (label.charCodeAt(0) % 13) * 0.14;
    const angle = idx * 2.39996 + 0.35 + seed;
    const radialFraction = Math.sqrt((idx + 0.6) / (n + 0.5));
    const rx = width * (compact ? 0.41 : 0.44) * radialFraction;
    const ry = height * (compact ? 0.41 : 0.42) * radialFraction;

    return {
      label,
      x: width / 2 + Math.cos(angle) * rx,
      y: height / 2 + Math.sin(angle) * ry,
      diameter,
      floatDuration: 7 + (idx % 4) * 1.15,
      floatDelay: (idx % 5) * 0.5,
    };
  });

  const padEdge = compact ? 14 : 22;
  const gap = compact ? 12 : 22;

  // Deterministic collision-free relaxation so labels never overlap or clip
  for (let iter = 0; iter < 110; iter++) {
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
  const [skySize, setSkySize] = useState({ width: 1120, height: 540 });
  const [customDraft, setCustomDraft] = useState("");
  const [sparkPoint, setSparkPoint] = useState<{
    x: number;
    y: number;
    key: number;
  } | null>(null);

  const activeRound = rounds[currentRound];
  const selectedList = activeRound.selected;
  const selectedSet = useMemo(() => new Set(selectedList), [selectedList]);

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
    () => new Map(nodes.map((node) => [node.label, node])),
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
          id: `${from.label}__${to.label}`,
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
        });
      }
    }
    return pairs;
  }, [selectedList, nodeMap]);

  const handleStarClick = (option: string, node: StarNode) => {
    const willSelect = !selectedSet.has(option);
    onToggleInterest(currentRound, option);
    if (willSelect && selectedList.length >= 1) {
      setSparkPoint({ x: node.x, y: node.y, key: Date.now() });
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customDraft.trim().slice(0, 60);
    if (!cleaned) return;
    onAddCustomInterest(currentRound, cleaned);
    setCustomDraft("");
  };

  const canAdvance =
    activeRound.selected.length > 0 || Boolean(activeRound.uncertaintyAction);

  return (
    <section className="stage-enter">
      <div className="constellation-chrome">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">{ROUND_THEMES[currentRound]}</p>
            <h1 className="section-title">{activeRound.promptLabel}</h1>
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

        <SourceNotice source={activeRound.source} reason={fallbackReason} />

        {errorMessage && (
          <div className="banner-notice" role="alert">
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

      <div ref={skyRef} className="constellation-sky">
        {loadingRound ? (
          <div className="loading-box" style={{ height: "100%" }} aria-live="polite">
            <div className="spinner" aria-hidden="true" />
            <span>Shaping your next constellation...</span>
          </div>
        ) : (
          <>
            <svg
              className="constellation-svg"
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

            {nodes.map((node) => {
              const isSelected = selectedSet.has(node.label);
              return (
                <div
                  key={node.label}
                  className={`constellation-node-wrap${isSelected ? " is-selected" : ""}`}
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
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className={`constellation-node${isSelected ? " is-selected" : ""}`}
                    onClick={() => handleStarClick(node.label, node)}
                  >
                    <span className="constellation-star-core" aria-hidden="true" />
                    <span className="constellation-node-label">
                      {node.label}
                    </span>
                  </button>
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="constellation-chrome">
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
              const active = activeRound.uncertaintyAction === btn.id;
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
              {activeRound.selected.length} connected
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
