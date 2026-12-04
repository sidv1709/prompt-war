import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { AISource, CareerIntersection } from "../types/polaris";
import {
  condenseCareerLabel,
  condenseInterestLabel,
} from "../utils/interestLabels";
import { SourceNotice } from "./SourceNotice";

interface StageIntersectionProps {
  intersections: CareerIntersection[];
  source?: AISource;
  fallbackReason?: string;
  selectedIntersectionId?: string;
  loading: boolean;
  errorMessage: string | null;
  onSelectIntersection: (id: string) => void;
  onLaunchExperience: (intersection: CareerIntersection) => void;
  onRegenerate: () => void;
  onBack: () => void;
  onSkipToReflection: () => void;
}

interface CelestialBodyLayout {
  id: string;
  kind: "career" | "interest";
  x: number;
  y: number;
  halfW: number;
  topH: number;
  bottomH: number;
  floatDuration: number;
  floatDelay: number;
}

interface CareerStarNode extends CelestialBodyLayout {
  kind: "career";
  item: CareerIntersection;
  displayLabel: string;
  isCondensed: boolean;
}

interface InterestStarNode extends CelestialBodyLayout {
  kind: "interest";
  fullLabel: string;
  displayLabel: string;
  isCondensed: boolean;
  connectedCareerIds: string[];
}

interface CelestialLink {
  id: string;
  careerId: string;
  interestLabel: string;
  path: string;
  orderIndex: number;
}

const CAREER_ANCHOR_PATTERNS: Record<number, Array<[number, number]>> = {
  1: [[0.5, 0.46]],
  2: [
    [0.32, 0.39],
    [0.68, 0.56],
  ],
  3: [
    [0.25, 0.36],
    [0.52, 0.62],
    [0.77, 0.35],
  ],
  4: [
    [0.24, 0.35],
    [0.72, 0.31],
    [0.33, 0.65],
    [0.76, 0.62],
  ],
};

function computeCelestialNetwork(
  intersections: CareerIntersection[],
  width: number,
  height: number
): {
  careers: CareerStarNode[];
  interests: InterestStarNode[];
  links: CelestialLink[];
} {
  if (intersections.length === 0) {
    return { careers: [], interests: [], links: [] };
  }

  const compact = width < 640;
  const nCareers = intersections.length;
  const pattern = CAREER_ANCHOR_PATTERNS[nCareers];

  const careers: CareerStarNode[] = intersections.map((item, idx) => {
    const displayLabel = condenseCareerLabel(item.fieldName);
    const isCondensed =
      displayLabel.toLowerCase() !==
      item.fieldName.trim().replace(/\s+/g, " ").toLowerCase();

    let x: number;
    let y: number;
    if (pattern && pattern[idx]) {
      x = width * pattern[idx][0];
      y = height * pattern[idx][1];
    } else {
      const angle = -0.6 + idx * ((Math.PI * 1.75) / Math.max(1, nCareers));
      x = width * 0.5 + Math.cos(angle) * width * 0.27;
      y = height * 0.48 + Math.sin(angle) * height * 0.22;
    }

    return {
      id: item.id,
      kind: "career",
      item,
      displayLabel,
      isCondensed,
      x,
      y,
      halfW: compact ? 76 : 98,
      topH: compact ? 42 : 48,
      bottomH: compact ? 72 : 82,
      floatDuration: 8.6 + (idx % 3) * 1.15,
      floatDelay: idx * 0.65,
    };
  });

  const careerMap = new Map(careers.map((c) => [c.id, c]));

  // Collect unique connected interests preserving encounter order
  const interestLinksMap = new Map<string, string[]>();
  for (const item of intersections) {
    for (const rawInterest of item.connectedInterests) {
      const label = rawInterest.trim();
      if (!label) continue;
      const existing = interestLinksMap.get(label);
      if (existing) {
        if (!existing.includes(item.id)) {
          existing.push(item.id);
        }
      } else {
        interestLinksMap.set(label, [item.id]);
      }
    }
  }

  const uniqueInterests = Array.from(interestLinksMap.entries()).slice(0, 10);
  const interests: InterestStarNode[] = uniqueInterests.map(
    ([fullLabel, connectedCareerIds], idx) => {
      const displayLabel = condenseInterestLabel(fullLabel);
      const isCondensed =
        displayLabel.toLowerCase() !==
        fullLabel.trim().replace(/\s+/g, " ").toLowerCase();

      // Seed around the centroid of connected careers with golden-angle spread
      let cx = 0;
      let cy = 0;
      let count = 0;
      for (const cid of connectedCareerIds) {
        const careerNode = careerMap.get(cid);
        if (careerNode) {
          cx += careerNode.x;
          cy += careerNode.y;
          count++;
        }
      }
      const anchorX = count > 0 ? cx / count : width * 0.5;
      const anchorY = count > 0 ? cy / count : height * 0.48;

      const angle = idx * 2.39996 + (fullLabel.charCodeAt(0) % 7) * 0.42;
      const radial =
        connectedCareerIds.length > 1
          ? compact
            ? 74
            : 105
          : compact
            ? 112
            : 158;

      return {
        id: `interest-${fullLabel}`,
        kind: "interest",
        fullLabel,
        displayLabel,
        isCondensed,
        connectedCareerIds,
        x: anchorX + Math.cos(angle) * radial,
        y: anchorY + Math.sin(angle) * radial * 0.88,
        halfW: compact ? 58 : 74,
        topH: 20,
        bottomH: compact ? 44 : 50,
        floatDuration: 6.8 + (idx % 4) * 0.95,
        floatDelay: (idx % 5) * 0.45,
      };
    }
  );

  const allNodes: CelestialBodyLayout[] = [...careers, ...interests];
  const padX = compact ? 10 : 18;
  const padY = compact ? 14 : 18;
  const gapX = compact ? 10 : 18;
  const gapY = compact ? 10 : 16;
  const idealLinkDist = compact ? 130 : 182;
  const minLinkDist = compact ? 92 : 126;
  const minCareerDist = compact ? 160 : 238;

  for (let iter = 0; iter < 210; iter++) {
    // 1. Keep career planets well separated across the sky
    for (let i = 0; i < careers.length; i++) {
      for (let j = i + 1; j < careers.length; j++) {
        const a = careers[i];
        const b = careers[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.01) {
          dx = 1;
          dy = 0.5;
          dist = Math.hypot(dx, dy);
        }
        if (dist < minCareerDist) {
          const push = (minCareerDist - dist) * 0.16;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }

    // 2. Gentle gravitational tether between interests and their connected careers
    for (const interest of interests) {
      for (const cid of interest.connectedCareerIds) {
        const career = careerMap.get(cid);
        if (!career) continue;
        const dx = career.x - interest.x;
        const dy = career.y - interest.y;
        const dist = Math.hypot(dx, dy);
        if (dist > idealLinkDist) {
          const pull = (dist - idealLinkDist) * 0.038;
          interest.x += (dx / dist) * pull;
          interest.y += (dy / dist) * pull;
        } else if (dist < minLinkDist && dist > 0.01) {
          const push = (minLinkDist - dist) * 0.07;
          interest.x -= (dx / dist) * push;
          interest.y -= (dy / dist) * push;
        }
      }
    }

    // 3. Strict bounding-box collision resolution (prevents overlapping stars & labels)
    for (let i = 0; i < allNodes.length; i++) {
      for (let j = i + 1; j < allNodes.length; j++) {
        const a = allNodes[i];
        const b = allNodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) {
          dx = 1;
          dy = 1;
        }

        const reqX = a.halfW + b.halfW + gapX;
        const reqY =
          (dy >= 0 ? a.bottomH + b.topH : a.topH + b.bottomH) + gapY;

        const overlapX = reqX - Math.abs(dx);
        const overlapY = reqY - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          const aWeight = a.kind === "career" && b.kind === "interest" ? 0.25 : 0.5;
          const bWeight = a.kind === "career" && b.kind === "interest" ? 0.75 : 0.5;

          // Push predominantly along the axis of shallower overlap
          if (overlapX / reqX < overlapY / reqY) {
            const sign = dx >= 0 ? 1 : -1;
            const shift = overlapX * 0.65;
            a.x -= sign * shift * aWeight;
            b.x += sign * shift * bWeight;
          } else {
            const sign = dy >= 0 ? 1 : -1;
            const shift = overlapY * 0.65;
            a.y -= sign * shift * aWeight;
            b.y += sign * shift * bWeight;
          }
        }
      }
    }

    // 4. Keep every star and its label cleanly inside the open sky bounds
    for (const node of allNodes) {
      const minX = node.halfW + padX;
      const maxX = Math.max(minX, width - node.halfW - padX);
      const minY = node.topH + padY;
      const maxY = Math.max(minY, height - node.bottomH - padY);
      node.x = Math.max(minX, Math.min(maxX, node.x));
      node.y = Math.max(minY, Math.min(maxY, node.y));
    }
  }

  // Build fine celestial constellation lines with gentle curve only when needed
  const interestMap = new Map(interests.map((n) => [n.fullLabel, n]));
  const links: CelestialLink[] = [];
  let orderIndex = 0;

  for (const career of careers) {
    for (const interestLabel of career.item.connectedInterests) {
      const src = interestMap.get(interestLabel.trim());
      if (!src) continue;
      const dx = career.x - src.x;
      const dy = career.y - src.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      // Subtle astronomical arc (~3.5% of chord) keeps multi-links airy and distinct
      const curveOffset = Math.min(18, len * 0.045) * (orderIndex % 2 === 0 ? 1 : -1);
      const cx = (src.x + career.x) / 2 + nx * curveOffset;
      const cy = (src.y + career.y) / 2 + ny * curveOffset;

      links.push({
        id: `${career.id}__${src.fullLabel}`,
        careerId: career.id,
        interestLabel: src.fullLabel,
        path: `M ${src.x.toFixed(1)} ${src.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${career.x.toFixed(1)} ${career.y.toFixed(1)}`,
        orderIndex,
      });
      orderIndex++;
    }
  }

  return { careers, interests, links };
}

export function StageIntersection({
  intersections,
  source,
  fallbackReason,
  selectedIntersectionId,
  loading,
  errorMessage,
  onSelectIntersection,
  onLaunchExperience,
  onRegenerate,
  onBack,
  onSkipToReflection,
}: StageIntersectionProps) {
  const skyRef = useRef<HTMLDivElement | null>(null);
  const tooltipBaseId = useId();
  const [skySize, setSkySize] = useState({ width: 1120, height: 550 });
  const [expandedDetail, setExpandedDetail] = useState(false);

  // Hover / keyboard focus / temporary mobile tooltip state
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
  const [tappedNodeId, setTappedNodeId] = useState<string | null>(null);
  const isKeyboardNavRef = useRef(false);
  const lastPointerTypeRef = useRef("mouse");
  const tapTimerRef = useRef<number | null>(null);

  const clearTapTimer = () => {
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
    }
  };

  const dismissTooltips = () => {
    clearTapTimer();
    setHoveredNodeId(null);
    setFocusedNodeId(null);
    setTappedNodeId(null);
  };

  const showTempTapTooltip = (id: string) => {
    clearTapTimer();
    setTappedNodeId(id);
    tapTimerRef.current = window.setTimeout(() => {
      setTappedNodeId((prev) => (prev === id ? null : prev));
      tapTimerRef.current = null;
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
        dismissTooltips();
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
      clearTapTimer();
    };
  }, []);

  useEffect(() => {
    if (!hoveredNodeId && !focusedNodeId && !tappedNodeId) return;
    const onOutsidePointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        !target ||
        !target.closest(".intersection-career-btn, .intersection-interest-btn")
      ) {
        dismissTooltips();
      }
    };
    window.addEventListener("pointerdown", onOutsidePointer, true);
    return () => window.removeEventListener("pointerdown", onOutsidePointer, true);
  }, [hoveredNodeId, focusedNodeId, tappedNodeId]);

  const activeIntersection = useMemo(() => {
    if (intersections.length === 0) return undefined;
    return (
      intersections.find((i) => i.id === selectedIntersectionId) ??
      intersections[0]
    );
  }, [intersections, selectedIntersectionId]);

  useEffect(() => {
    setExpandedDetail(false);
  }, [activeIntersection?.id]);

  const uniqueInterestCount = useMemo(() => {
    return new Set(intersections.flatMap((i) => i.connectedInterests)).size;
  }, [intersections]);

  const adaptiveMinHeight = useMemo(() => {
    const total = intersections.length + uniqueInterestCount;
    if (skySize.width < 640) {
      return total > 9 ? 620 : 530;
    }
    return total > 10 ? 570 : undefined;
  }, [intersections.length, uniqueInterestCount, skySize.width]);

  const network = useMemo(
    () =>
      computeCelestialNetwork(intersections, skySize.width, skySize.height),
    [intersections, skySize.width, skySize.height]
  );

  const connectedInterestSet = useMemo(
    () =>
      new Set(
        (activeIntersection?.connectedInterests ?? []).map((s) => s.trim())
      ),
    [activeIntersection]
  );

  const activeTooltipId = hoveredNodeId ?? focusedNodeId ?? tappedNodeId;
  const networkKey = useMemo(
    () => intersections.map((i) => i.id).join("|"),
    [intersections]
  );

  return (
    <section className="stage-enter">
      <div className="constellation-chrome">
        <div className="section-heading-row stagger-1">
          <div>
            <p className="eyebrow">Step 3 · Career Intersections</p>
            <h1 className="section-title">
              Where your sparks converge into new worlds
            </h1>
          </div>
          <button
            type="button"
            className="btn-ghost"
            disabled={loading}
            onClick={onRegenerate}
          >
            Refresh Connections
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
              onClick={onRegenerate}
            >
              Retry
            </button>
          </div>
        )}
      </div>

      <div
        ref={skyRef}
        className="intersection-sky stagger-3"
        style={
          adaptiveMinHeight ? { minHeight: `${adaptiveMinHeight}px` } : undefined
        }
      >
        {loading ? (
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
            <span>Aligning your sparks to reveal career worlds...</span>
          </div>
        ) : intersections.length > 0 ? (
          <>
            <svg
              key={`svg-${networkKey}`}
              className="intersection-svg"
              viewBox={`0 0 ${skySize.width} ${skySize.height}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="intersectionLineActive"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#A2BFE8" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#BCA4F5" stopOpacity="0.92" />
                </linearGradient>
              </defs>

              {network.links.map((link) => {
                const isActive = link.careerId === activeIntersection?.id;
                const drawDelay = 200 + Math.min(link.orderIndex * 45, 340);
                return (
                  <g
                    key={link.id}
                    className={`intersection-link-group${isActive ? " is-active" : " is-dimmed"}`}
                    style={
                      {
                        "--line-delay": `${drawDelay}ms`,
                      } as React.CSSProperties
                    }
                  >
                    {isActive && (
                      <path
                        pathLength={1}
                        d={link.path}
                        className="intersection-line-glow"
                      />
                    )}
                    <path
                      pathLength={1}
                      d={link.path}
                      stroke={
                        isActive ? "url(#intersectionLineActive)" : "#A2BFE8"
                      }
                      className="intersection-line"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Interest source stars */}
            {network.interests.map((star, idx) => {
              const isConnected = connectedInterestSet.has(star.fullLabel);
              const isTooltipOpen = activeTooltipId === star.id;
              const tooltipId = `${tooltipBaseId}-int-${idx}`;
              const verticalPos = star.y < 115 ? "is-below" : "is-above";
              const horizontalPos =
                star.x < 145
                  ? "align-left"
                  : star.x > skySize.width - 145
                    ? "align-right"
                    : "align-center";
              const revealDelay = Math.min(idx * 42, 280);

              return (
                <div
                  key={`${networkKey}-${star.id}`}
                  className={`intersection-star-wrap${isConnected ? " is-connected" : " is-dimmed"}${isTooltipOpen ? " is-tooltip-open" : ""}`}
                  style={
                    {
                      left: `${star.x}px`,
                      top: `${star.y}px`,
                      "--float-duration": `${star.floatDuration}s`,
                      "--float-delay": `${star.floatDelay}s`,
                    } as React.CSSProperties
                  }
                >
                  <div
                    className="intersection-node-reveal"
                    style={
                      {
                        "--reveal-delay": `${revealDelay}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <button
                      type="button"
                      className={`intersection-interest-btn${isConnected ? " is-connected" : ""}`}
                      aria-label={star.fullLabel}
                      aria-describedby={isTooltipOpen ? tooltipId : undefined}
                      onPointerDown={(e) => {
                        lastPointerTypeRef.current = e.pointerType || "mouse";
                      }}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== "touch") {
                          setHoveredNodeId(star.id);
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType !== "touch") {
                          setHoveredNodeId((prev) =>
                            prev === star.id ? null : prev
                          );
                        }
                      }}
                      onMouseLeave={() => {
                        setHoveredNodeId((prev) =>
                          prev === star.id ? null : prev
                        );
                      }}
                      onFocus={(e) => {
                        let focusVisible = false;
                        try {
                          focusVisible = e.currentTarget.matches(":focus-visible");
                        } catch {
                          focusVisible = false;
                        }
                        if (isKeyboardNavRef.current || focusVisible) {
                          setFocusedNodeId(star.id);
                        }
                      }}
                      onBlur={() => {
                        setFocusedNodeId((prev) =>
                          prev === star.id ? null : prev
                        );
                      }}
                      onClick={() => {
                        // If this spark belongs to another career world, allow switching to it
                        if (
                          !isConnected &&
                          star.connectedCareerIds.length > 0
                        ) {
                          onSelectIntersection(star.connectedCareerIds[0]);
                        }
                        if (lastPointerTypeRef.current === "touch" && star.isCondensed) {
                          if (tappedNodeId === star.id) {
                            dismissTooltips();
                          } else {
                            showTempTapTooltip(star.id);
                          }
                        } else {
                          dismissTooltips();
                        }
                      }}
                    >
                      <span className="intersection-interest-dot" aria-hidden="true" />
                      <span className="intersection-interest-label">
                        {star.displayLabel}
                      </span>
                    </button>

                    <div
                      id={tooltipId}
                      role="tooltip"
                      aria-hidden={!isTooltipOpen}
                      className={`constellation-tooltip ${verticalPos} ${horizontalPos}${isTooltipOpen ? " is-open" : ""}`}
                    >
                      <span className="constellation-tooltip-hint">
                        Your spark
                      </span>
                      {star.fullLabel}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Career destination celestial bodies */}
            {network.careers.map((career, idx) => {
              const isSelected = career.id === activeIntersection?.id;
              const isTooltipOpen = activeTooltipId === career.id;
              const tooltipId = `${tooltipBaseId}-car-${idx}`;
              const verticalPos = career.y < 140 ? "is-below" : "is-above";
              const horizontalPos =
                career.x < 165
                  ? "align-left"
                  : career.x > skySize.width - 165
                    ? "align-right"
                    : "align-center";
              const revealDelay = 160 + idx * 95;

              return (
                <div
                  key={`${networkKey}-${career.id}`}
                  className={`intersection-career-wrap${isSelected ? " is-selected" : " is-dimmed"}${isTooltipOpen ? " is-tooltip-open" : ""}`}
                  style={
                    {
                      left: `${career.x}px`,
                      top: `${career.y}px`,
                      "--float-duration": `${career.floatDuration}s`,
                      "--float-delay": `${career.floatDelay}s`,
                    } as React.CSSProperties
                  }
                >
                  <div
                    className="intersection-node-reveal"
                    style={
                      {
                        "--reveal-delay": `${revealDelay}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`Inspect ${career.item.fieldName}`}
                      aria-describedby={isTooltipOpen ? tooltipId : undefined}
                      className={`intersection-career-btn${isSelected ? " is-selected" : ""}`}
                      onPointerDown={(e) => {
                        lastPointerTypeRef.current = e.pointerType || "mouse";
                      }}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== "touch") {
                          setHoveredNodeId(career.id);
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType !== "touch") {
                          setHoveredNodeId((prev) =>
                            prev === career.id ? null : prev
                          );
                        }
                      }}
                      onMouseLeave={() => {
                        setHoveredNodeId((prev) =>
                          prev === career.id ? null : prev
                        );
                      }}
                      onFocus={(e) => {
                        let focusVisible = false;
                        try {
                          focusVisible = e.currentTarget.matches(":focus-visible");
                        } catch {
                          focusVisible = false;
                        }
                        if (isKeyboardNavRef.current || focusVisible) {
                          setFocusedNodeId(career.id);
                        }
                      }}
                      onBlur={() => {
                        setFocusedNodeId((prev) =>
                          prev === career.id ? null : prev
                        );
                      }}
                      onClick={() => {
                        onSelectIntersection(career.id);
                        if (lastPointerTypeRef.current === "touch") {
                          if (career.isCondensed) {
                            showTempTapTooltip(career.id);
                          }
                        } else {
                          dismissTooltips();
                        }
                      }}
                    >
                      <span className="intersection-career-orb" aria-hidden="true">
                        <span className="intersection-career-halo" />
                        <span className="intersection-career-ring-outer" />
                        <span className="intersection-career-ring" />
                        <span className="intersection-career-core">
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
                              fill="currentColor"
                            />
                          </svg>
                        </span>
                      </span>
                      <span className="intersection-career-label">
                        {career.displayLabel}
                      </span>
                    </button>

                    <div
                      id={tooltipId}
                      role="tooltip"
                      aria-hidden={!isTooltipOpen}
                      className={`constellation-tooltip ${verticalPos} ${horizontalPos}${isTooltipOpen ? " is-open" : ""}`}
                    >
                      <span className="constellation-tooltip-hint">
                        {career.item.distinction === "emerging-niche"
                          ? "Emerging niche"
                          : "Interdisciplinary world"}
                      </span>
                      <strong style={{ display: "block", fontWeight: 500, marginBottom: "0.2rem" }}>
                        {career.item.fieldName}
                      </strong>
                      <span style={{ color: "var(--text-secondary)", fontSize: "0.74rem" }}>
                        Click to illuminate connected sparks
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        ) : null}
      </div>

      {/* Selected career revelation beneath the constellation */}
      {!loading && activeIntersection && (
        <div className="intersection-detail-wrap stagger-4">
          <div
            className="intersection-world-tabs"
            role="tablist"
            aria-label="Career destinations"
          >
            {intersections.map((item) => {
              const isActive = item.id === activeIntersection.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`intersection-world-tab${isActive ? " is-active" : ""}`}
                  onClick={() => onSelectIntersection(item.id)}
                >
                  {item.fieldName}
                </button>
              );
            })}
          </div>

          <article
            key={activeIntersection.id}
            className="intersection-detail-reveal"
          >
            <div className="meta-line" style={{ marginBottom: "0.4rem" }}>
              <span style={{ color: "var(--accent-secondary)" }}>
                {activeIntersection.distinction === "emerging-niche"
                  ? "Emerging niche"
                  : "Established interdisciplinary field"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Connects {activeIntersection.connectedInterests.join(" · ")}
              </span>
            </div>

            <h2 className="intersection-detail-title">
              {activeIntersection.fieldName}
            </h2>

            <p className="intersection-detail-copy">
              {activeIntersection.explanation}
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.75rem",
                alignItems: "center",
              }}
            >
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onSelectIntersection(activeIntersection.id);
                  onLaunchExperience(activeIntersection);
                }}
              >
                Experience This
              </button>
              <button
                type="button"
                className="btn-secondary"
                aria-expanded={expandedDetail}
                onClick={() => setExpandedDetail((prev) => !prev)}
              >
                {expandedDetail ? "Hide Details" : "Explore in Detail"}
              </button>
            </div>

            <div
              className={`accordion-panel${expandedDetail ? " is-open" : ""}`}
              aria-hidden={!expandedDetail}
            >
              <div className="accordion-panel-inner">
                <hr className="hairline-divider" />
                <p
                  className="text-muted"
                  style={{ margin: "0 0 0.95rem", fontSize: "0.88rem" }}
                >
                  {activeIntersection.distinctionNote}
                </p>

                <div className="grid-2" style={{ gap: "1.25rem" }}>
                  <div>
                    <strong style={{ fontSize: "0.86rem" }}>
                      What people do in practice
                    </strong>
                    <ul className="clean-list">
                      {activeIntersection.realWorldActivities.map((act) => (
                        <li key={act}>{act}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <strong style={{ fontSize: "0.86rem" }}>
                      Established roles in this space
                    </strong>
                    <p
                      className="text-muted"
                      style={{ margin: "0.4rem 0 0", fontSize: "0.9rem" }}
                    >
                      {activeIntersection.establishedRoles.join(" · ")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      )}

      <div className="constellation-chrome">
        <div className="stage-footer stagger-4">
          <button type="button" className="btn-ghost" onClick={onBack}>
            Back to Constellation
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={loading}
            onClick={onSkipToReflection}
          >
            Continue to Reflection
          </button>
        </div>
      </div>
    </section>
  );
}
