import { useMemo, useState } from "react";
import type {
  AISource,
  CareerDirection,
  ExperienceFeedback,
  ExperienceType,
  ReflectionPayload,
} from "../types/polaris";
import { SourceNotice } from "./SourceNotice";

interface StageReflectionProps {
  reflection?: ReflectionPayload;
  source?: AISource;
  fallbackReason?: string;
  preferredDirectionTitle?: string;
  studentInterests: string[];
  optionalInterest?: string;
  exploredIntersections: string[];
  experiencesCompleted: ExperienceFeedback[];
  loading: boolean;
  errorMessage: string | null;
  onSelectDirection: (title: string) => void;
  onTryExperience: (type: ExperienceType, topicHint: string) => void;
  onRegenerate: () => void;
  onBack: () => void;
  onContinueToPathways: () => void;
}

interface OrbitNode {
  label: string;
  kind: "theme" | "interest" | "experience";
  x: number;
  y: number;
}

export function StageReflection({
  reflection,
  source,
  fallbackReason,
  preferredDirectionTitle,
  studentInterests,
  optionalInterest,
  exploredIntersections,
  experiencesCompleted,
  loading,
  errorMessage,
  onSelectDirection,
  onTryExperience,
  onRegenerate,
  onBack,
  onContinueToPathways,
}: StageReflectionProps) {
  const [expandedCardIds, setExpandedCardIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedCardIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Build Personal Constellation exclusively from genuine student journey items
  const orbitNodes = useMemo<OrbitNode[]>(() => {
    const rawItems: Array<{ label: string; kind: OrbitNode["kind"] }> = [];
    const seen = new Set<string>();

    const pushUnique = (label: string, kind: OrbitNode["kind"]) => {
      const clean = label.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      rawItems.push({ label: clean, kind });
    };

    reflection?.evolvingThemes.slice(0, 3).forEach((t) => pushUnique(t, "theme"));
    studentInterests.slice(0, 5).forEach((s) => pushUnique(s, "interest"));
    if (optionalInterest) {
      pushUnique(optionalInterest, "interest");
    }
    experiencesCompleted
      .filter((e) => e.completed)
      .slice(0, 2)
      .forEach((e) => pushUnique(e.title, "experience"));
    if (rawItems.length < 4) {
      exploredIntersections.slice(0, 2).forEach((f) => pushUnique(f, "theme"));
    }

    const capped = rawItems.slice(0, 10);
    const cx = 360;
    const cy = 175;
    return capped.map((item, idx) => {
      const angle = (idx / Math.max(1, capped.length)) * Math.PI * 2 - Math.PI / 2;
      const ringFactor = item.kind === "theme" ? 0.72 : 1;
      const rx = 215 * ringFactor;
      const ry = 115 * ringFactor;
      return {
        ...item,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    });
  }, [
    reflection?.evolvingThemes,
    studentInterests,
    optionalInterest,
    experiencesCompleted,
    exploredIntersections,
  ]);

  return (
    <section className="stage-enter">
      <div className="section-heading-row stagger-1">
        <div>
          <p className="eyebrow">Step 5 · Personal Constellation</p>
          <h1 className="section-title">
            The pattern emerging around you
          </h1>
        </div>
        <button
          type="button"
          className="btn-ghost"
          disabled={loading}
          onClick={onRegenerate}
        >
          Refresh Reflection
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

      {loading || !reflection ? (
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
          <span>Mapping your personal constellation...</span>
        </div>
      ) : (
        <>
          <div className="personal-constellation-frame stagger-2">
            <svg
              viewBox="0 0 720 350"
              style={{ width: "100%", height: "auto", display: "block" }}
              role="img"
              aria-label="Your personal constellation connecting your sparks, themes, and completed explorations"
            >
              <defs>
                <radialGradient id="youCoreGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#BCA4F5" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#BCA4F5" stopOpacity="0" />
                </radialGradient>
              </defs>

              <ellipse
                cx="360"
                cy="175"
                rx="155"
                ry="83"
                fill="none"
                stroke="rgba(188, 164, 245, 0.1)"
                strokeDasharray="3 5"
              />
              <ellipse
                cx="360"
                cy="175"
                rx="215"
                ry="115"
                fill="none"
                stroke="rgba(162, 191, 232, 0.08)"
              />

              {orbitNodes.map((node) => (
                <line
                  key={`line-${node.label}`}
                  x1="360"
                  y1="175"
                  x2={node.x}
                  y2={node.y}
                  stroke={
                    node.kind === "theme"
                      ? "rgba(188, 164, 245, 0.45)"
                      : "rgba(162, 191, 232, 0.28)"
                  }
                  strokeWidth={node.kind === "theme" ? 1.4 : 1}
                />
              ))}

              {/* Central You North Star */}
              <circle cx="360" cy="175" r="46" fill="url(#youCoreGlow)" />
              <path
                d="M360 153 L365 170 L382 175 L365 180 L360 197 L355 180 L338 175 L355 170 Z"
                fill="#F5F3FA"
              />
              <text
                x="360"
                y="214"
                textAnchor="middle"
                fill="#F5F3FA"
                fontSize="12"
                fontWeight="600"
                letterSpacing="0.08em"
              >
                YOU
              </text>

              {orbitNodes.map((node) => {
                const short =
                  node.label.length > 24
                    ? `${node.label.slice(0, 22)}…`
                    : node.label;
                const fill =
                  node.kind === "theme"
                    ? "#BCA4F5"
                    : node.kind === "experience"
                      ? "#F5F3FA"
                      : "#A2BFE8";
                return (
                  <g key={node.label}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.kind === "theme" ? 6.5 : 4.8}
                      fill={fill}
                    />
                    <text
                      x={node.x}
                      y={node.y < 175 ? node.y - 12 : node.y + 18}
                      textAnchor="middle"
                      fill="#F5F3FA"
                      fontSize="11.5"
                      fontWeight={node.kind === "theme" ? "600" : "400"}
                    >
                      {short}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="celestial-panel stagger-3" style={{ marginBottom: "1.5rem" }}>
            <p style={{ margin: "0 0 0.85rem", fontSize: "0.98rem" }}>
              {reflection.summary}
            </p>
            <div className="meta-line">
              <strong style={{ color: "var(--accent-secondary)" }}>
                Evolving themes:
              </strong>
              <span>{reflection.evolvingThemes.join(" · ")}</span>
            </div>
          </div>

          <div className="stagger-3" style={{ display: "grid", gap: "1.15rem" }}>
            {reflection.directions.map((dir: CareerDirection) => {
              const isSelected = preferredDirectionTitle === dir.title;
              const isExpanded = Boolean(expandedCardIds[dir.id]);
              return (
                <article
                  key={dir.id}
                  className={`celestial-panel${isSelected ? " is-elevated" : ""}`}
                  style={{
                    borderColor: isSelected
                      ? "var(--accent-primary)"
                      : "var(--border-subtle)",
                  }}
                >
                  <div className="meta-line" style={{ marginBottom: "0.45rem" }}>
                    <span style={{ color: "var(--accent-secondary)" }}>
                      {dir.isBroadeningAlternative
                        ? "Broadening horizon"
                        : "Direction"}
                    </span>
                    {isSelected && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: "var(--accent-primary)" }}>
                          Selected for roadmap
                        </span>
                      </>
                    )}
                  </div>

                  <h2
                    style={{
                      margin: "0 0 0.5rem",
                      fontSize: "1.18rem",
                      fontWeight: 500,
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    {dir.title}
                  </h2>

                  <p style={{ margin: "0 0 0.5rem" }}>
                    {dir.whatProfessionalsDo}
                  </p>
                  <p className="text-muted" style={{ margin: "0 0 1.15rem" }}>
                    {dir.whyItMayInterestYou}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.7rem",
                      alignItems: "center",
                    }}
                  >
                    <button
                      type="button"
                      className={isSelected ? "btn-secondary" : "btn-primary"}
                      onClick={() => onSelectDirection(dir.title)}
                    >
                      {isSelected
                        ? "Focus Direction Selected"
                        : "Choose This Direction"}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpand(dir.id)}
                    >
                      {isExpanded ? "Hide Details" : "Explore Details"}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() =>
                        onTryExperience(dir.suggestedExperienceType, dir.title)
                      }
                    >
                      Try Related Simulation
                    </button>
                  </div>

                  <div
                    className={`accordion-panel${isExpanded ? " is-open" : ""}`}
                    aria-hidden={!isExpanded}
                  >
                    <div className="accordion-panel-inner">
                      <hr className="hairline-divider" />
                      <div className="grid-2" style={{ gap: "1.25rem" }}>
                        <div>
                          <strong style={{ fontSize: "0.88rem" }}>
                            Clues from your journey
                          </strong>
                          <ul className="clean-list">
                            {dir.evidenceFromJourney.map((ev) => (
                              <li key={ev}>{ev}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <strong style={{ fontSize: "0.88rem" }}>
                            Skills to explore gently
                          </strong>
                          <ul className="clean-list">
                            {dir.skillsToExplore.map((sk) => (
                              <li key={sk}>{sk}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <strong style={{ fontSize: "0.88rem" }}>
                            Honest challenges to keep in mind
                          </strong>
                          <ul className="clean-list">
                            {dir.potentialChallenges.map((ch) => (
                              <li key={ch}>{ch}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <strong style={{ fontSize: "0.88rem" }}>
                            Related roles to look up
                          </strong>
                          <ul className="clean-list">
                            {dir.alternativeRelatedCareers.map((alt) => (
                              <li key={alt}>{alt}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <div className="stage-footer stagger-4">
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back to Experience
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={loading || !reflection}
          onClick={onContinueToPathways}
        >
          Compare Indian Pathways
        </button>
      </div>
    </section>
  );
}
