import { INDIAN_PATHWAYS } from "../data/pathways";

interface StagePathwaysProps {
  preferredDirectionTitle?: string;
  selectedPathwayId?: string;
  comparedPathwayIds: [string, string];
  onSelectPathway: (id: string) => void;
  onChangeCompared: (ids: [string, string]) => void;
  onBack: () => void;
  onBuildRoadmap: () => void;
}

export function StagePathways({
  preferredDirectionTitle,
  selectedPathwayId,
  comparedPathwayIds,
  onSelectPathway,
  onChangeCompared,
  onBack,
  onBuildRoadmap,
}: StagePathwaysProps) {
  const leftPathway =
    INDIAN_PATHWAYS.find((p) => p.id === comparedPathwayIds[0]) ??
    INDIAN_PATHWAYS[0];
  const rightPathway =
    INDIAN_PATHWAYS.find((p) => p.id === comparedPathwayIds[1]) ??
    INDIAN_PATHWAYS[1];

  return (
    <section className="stage-enter">
      <div className="stagger-1">
        <p className="eyebrow">Step 6 · Post-Class 10 Pathways in India</p>
        <h1 className="section-title">
          Compare real streams &amp; skill routes calmly
        </h1>
        <p className="lead-copy">
          {preferredDirectionTitle
            ? `See which Class 11–12 or vocational path keeps doors open toward "${preferredDirectionTitle}" while fitting how you like to learn.`
            : "Weigh subject combinations, flexibility, and honest trade-offs before locking in Class 11 choices."}
        </p>
      </div>

      <div className="grid-2 stagger-2" style={{ marginBottom: "1.75rem" }}>
        {INDIAN_PATHWAYS.map((pathway) => {
          const selected = selectedPathwayId === pathway.id;
          return (
            <button
              key={pathway.id}
              type="button"
              aria-pressed={selected}
              className={`option-tile${selected ? " is-selected" : ""}`}
              onClick={() => onSelectPathway(pathway.id)}
            >
              <div className="meta-line" style={{ marginBottom: "0.3rem" }}>
                <span style={{ color: "var(--accent-secondary)" }}>
                  {pathway.category}
                </span>
                {selected && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span style={{ color: "var(--accent-primary)" }}>
                      Selected for roadmap
                    </span>
                  </>
                )}
              </div>
              <div
                style={{
                  fontWeight: 500,
                  marginBottom: "0.28rem",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.96rem",
                }}
              >
                {pathway.name}
              </div>
              <div className="text-muted" style={{ fontSize: "0.86rem" }}>
                {pathway.summary}
              </div>
            </button>
          );
        })}
      </div>

      <div className="celestial-panel stagger-3">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: "1rem",
            marginBottom: "1rem",
          }}
        >
          <div>
            <h2
              style={{
                margin: "0 0 0.25rem",
                fontSize: "1.12rem",
                fontWeight: 500,
                fontFamily: "var(--font-display)",
              }}
            >
              Side-by-Side Comparison
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: "0.86rem" }}>
              Pick any two routes to compare subjects, degrees, and trade-offs.
            </p>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: "1.25rem" }}>
          <div>
            <label
              htmlFor="compare-left"
              className="text-muted"
              style={{
                display: "block",
                fontSize: "0.82rem",
                marginBottom: "0.35rem",
              }}
            >
              Pathway A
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
          <div>
            <label
              htmlFor="compare-right"
              className="text-muted"
              style={{
                display: "block",
                fontSize: "0.82rem",
                marginBottom: "0.35rem",
              }}
            >
              Pathway B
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
          {[leftPathway, rightPathway].map((pw, idx) => (
            <article key={`${pw.id}-${idx}`} className="pathway-compare-col">
              <div className="meta-line" style={{ marginBottom: "0.3rem" }}>
                <span style={{ color: "var(--accent-secondary)" }}>
                  {pw.category}
                </span>
              </div>
              <h3
                style={{
                  margin: "0 0 0.8rem",
                  fontSize: "1.04rem",
                  fontWeight: 500,
                  fontFamily: "var(--font-display)",
                }}
              >
                {pw.name}
              </h3>

              <div style={{ marginBottom: "0.9rem" }}>
                <strong style={{ fontSize: "0.86rem" }}>Typical Subjects</strong>
                <ul className="clean-list">
                  {pw.typicalSubjects.map((sub) => (
                    <li key={sub}>{sub}</li>
                  ))}
                </ul>
              </div>

              <div style={{ marginBottom: "0.9rem" }}>
                <strong style={{ fontSize: "0.86rem" }}>Advantages</strong>
                <ul className="clean-list">
                  {pw.advantages.map((adv) => (
                    <li key={adv}>{adv}</li>
                  ))}
                </ul>
              </div>

              <div style={{ marginBottom: "0.9rem" }}>
                <strong style={{ fontSize: "0.86rem" }}>Trade-offs</strong>
                <ul className="clean-list">
                  {pw.tradeoffs.map((tr) => (
                    <li key={tr}>{tr}</li>
                  ))}
                </ul>
              </div>

              <div style={{ marginBottom: "0.9rem" }}>
                <strong style={{ fontSize: "0.86rem" }}>
                  Alternative &amp; Degree Routes
                </strong>
                <ul className="clean-list">
                  {pw.alternativeRoutes.map((route) => (
                    <li key={route}>{route}</li>
                  ))}
                </ul>
              </div>

              <p
                className="text-muted"
                style={{ margin: 0, fontSize: "0.83rem" }}
              >
                <strong style={{ color: "var(--text-primary)" }}>
                  Verification note:
                </strong>{" "}
                {pw.generalRequirements}
              </p>
            </article>
          ))}
        </div>
      </div>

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
}
