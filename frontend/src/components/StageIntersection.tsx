import { useEffect, useMemo, useState } from "react";
import type { AISource, CareerIntersection } from "../types/polaris";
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
  const [expandedDetail, setExpandedDetail] = useState(false);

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

  // Build unique interest nodes exclusively from actual response connectedInterests
  const interestNodes = useMemo(() => {
    const unique = Array.from(
      new Set(intersections.flatMap((item) => item.connectedInterests))
    ).slice(0, 8);

    const width = 680;
    const count = unique.length;
    return unique.map((label, idx) => {
      const x =
        count === 1
          ? width / 2
          : 84 + (idx / (count - 1)) * (width - 168);
      const arcOffset = Math.sin((idx / Math.max(1, count - 1)) * Math.PI) * 28;
      const y = 96 - arcOffset;
      return { label, x, y };
    });
  }, [intersections]);

  const destinationNodes = useMemo(() => {
    const width = 680;
    const count = intersections.length;
    return intersections.map((item, idx) => {
      const x =
        count === 1
          ? width / 2
          : 120 + (idx / (count - 1)) * (width - 240);
      const y = 326 + (idx % 2 === 1 ? -18 : 10);
      return { item, x, y };
    });
  }, [intersections]);

  const interestPosMap = useMemo(
    () => new Map(interestNodes.map((n) => [n.label, n])),
    [interestNodes]
  );

  const connectedToActive = useMemo(
    () => new Set(activeIntersection?.connectedInterests ?? []),
    [activeIntersection]
  );

  return (
    <section className="stage-enter">
      <div className="section-heading-row stagger-1">
        <div>
          <p className="eyebrow">Step 3 · Career Intersections</p>
          <h1 className="section-title">
            Unexpected paths where your sparks meet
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

      {loading ? (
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
          <span>Tracing lines between your interests and real fields...</span>
        </div>
      ) : intersections.length > 0 ? (
        <div className="intersection-layout stagger-3">
          <div>
            <div className="intersection-canvas">
              <svg
                viewBox="0 0 680 430"
                style={{ width: "100%", height: "auto", display: "block" }}
                role="img"
                aria-label="Interactive graph connecting your selected interests to career intersections"
              >
                <defs>
                  <radialGradient id="destGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#BCA4F5" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#BCA4F5" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Genuine connection curves */}
                {destinationNodes.map(({ item, x: dx, y: dy }) => {
                  const isActiveDest = item.id === activeIntersection?.id;
                  return item.connectedInterests.map((interest) => {
                    const src = interestPosMap.get(interest);
                    if (!src) return null;
                    const midY = (src.y + dy) / 2;
                    const d = `M ${src.x} ${src.y} C ${src.x} ${midY}, ${dx} ${midY}, ${dx} ${dy}`;
                    return (
                      <path
                        key={`${item.id}__${interest}`}
                        d={d}
                        fill="none"
                        stroke={isActiveDest ? "#BCA4F5" : "#A2BFE8"}
                        strokeWidth={isActiveDest ? 2.1 : 1.1}
                        strokeOpacity={isActiveDest ? 0.85 : 0.16}
                        style={{ transition: "all 0.25s ease" }}
                      />
                    );
                  });
                })}

                {/* Interest source nodes */}
                {interestNodes.map((node) => {
                  const isHighlighted = connectedToActive.has(node.label);
                  return (
                    <g
                      key={node.label}
                      className="graph-node-interest"
                      style={{ opacity: isHighlighted ? 1 : 0.28 }}
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isHighlighted ? 11 : 7}
                        fill={isHighlighted ? "#A2BFE8" : "#101018"}
                        stroke="#A2BFE8"
                        strokeWidth="1.5"
                      />
                      <text
                        x={node.x}
                        y={node.y - 18}
                        textAnchor="middle"
                        fill="#F5F3FA"
                        fontSize="12"
                        fontWeight={isHighlighted ? "600" : "400"}
                      >
                        {node.label.length > 22
                          ? `${node.label.slice(0, 20)}…`
                          : node.label}
                      </text>
                    </g>
                  );
                })}

                {/* Career destination nodes */}
                {destinationNodes.map(({ item, x, y }) => {
                  const isActive = item.id === activeIntersection?.id;
                  const shortTitle =
                    item.fieldName.length > 28
                      ? `${item.fieldName.slice(0, 26)}…`
                      : item.fieldName;

                  return (
                    <g
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect ${item.fieldName}`}
                      aria-pressed={isActive}
                      className="graph-node-dest"
                      style={{ opacity: isActive ? 1 : 0.56 }}
                      onClick={() => onSelectIntersection(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectIntersection(item.id);
                        }
                      }}
                    >
                      {isActive && <circle cx={x} cy={y} r="36" fill="url(#destGlow)" />}
                      <polygon
                        points={`${x},${y - 18} ${x + 18},${y} ${x},${y + 18} ${x - 18},${y}`}
                        fill={isActive ? "#BCA4F5" : "#101018"}
                        stroke={isActive ? "#F5F3FA" : "#BCA4F5"}
                        strokeWidth={isActive ? 2 : 1.4}
                      />
                      <text
                        x={x}
                        y={y + 36}
                        textAnchor="middle"
                        fill={isActive ? "#F5F3FA" : "#A5A2B2"}
                        fontSize="12.5"
                        fontWeight={isActive ? "600" : "400"}
                      >
                        {shortTitle}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Accessible destination switcher below graph */}
            <div
              className="segmented-bar"
              style={{ marginTop: "0.9rem" }}
              role="tablist"
              aria-label="Career intersections"
            >
              {intersections.map((item) => {
                const isActive = item.id === activeIntersection?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`segmented-btn${isActive ? " is-active" : ""}`}
                    onClick={() => onSelectIntersection(item.id)}
                  >
                    {item.fieldName}
                  </button>
                );
              })}
            </div>
          </div>

          {activeIntersection && (
            <aside className="celestial-panel is-elevated">
              <div className="meta-line" style={{ marginBottom: "0.45rem" }}>
                <span>
                  {activeIntersection.distinction === "emerging-niche"
                    ? "Emerging niche"
                    : "Established interdisciplinary field"}
                </span>
              </div>

              <h2
                style={{
                  margin: "0 0 0.55rem",
                  fontSize: "1.22rem",
                  fontWeight: 500,
                  fontFamily: "var(--font-display)",
                }}
              >
                {activeIntersection.fieldName}
              </h2>

              <p style={{ margin: "0 0 0.75rem" }}>
                {activeIntersection.explanation}
              </p>

              <p
                className="meta-line"
                style={{ margin: "0 0 1.25rem", color: "var(--accent-secondary)" }}
              >
                <span>Connects:</span>
                <span>{activeIntersection.connectedInterests.join(" · ")}</span>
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
                    style={{ margin: "0 0 0.9rem", fontSize: "0.88rem" }}
                  >
                    {activeIntersection.distinctionNote}
                  </p>

                  <div style={{ marginBottom: "0.9rem" }}>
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
                      style={{ margin: "0.3rem 0 0", fontSize: "0.9rem" }}
                    >
                      {activeIntersection.establishedRoles.join(" · ")}
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      ) : null}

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
    </section>
  );
}
