import { memo } from "react";
import type { StartingStateId } from "../types/polaris";

interface StageUnderstandProps {
  startingState?: StartingStateId;
  optionalInterest: string;
  onSelectStartingState: (state: StartingStateId) => void;
  onChangeOptionalInterest: (value: string) => void;
  onBack: () => void;
  onContinue: () => void;
}

const STARTING_OPTIONS: Array<{
  id: StartingStateId;
  label: string;
  supportiveResponse: string;
  iconPath: string;
}> = [
  {
    id: "no-idea",
    label: "I have no idea yet",
    supportiveResponse:
      "That's completely okay—Class 10 is meant for widening your horizon, not locking in a single title. We'll start with light curiosity sparks.",
    iconPath:
      "M12 3a9 9 0 1 0 9 9M12 7v5l3 2",
  },
  {
    id: "curious-many",
    label: "Curious about many different things",
    supportiveResponse:
      "Having wide-ranging curiosity is a strength. Many fascinating real-world fields live right where seemingly unrelated subjects meet.",
    iconPath:
      "M12 2l2.2 6.2L20 10l-5.8 1.8L12 18l-2.2-6.2L4 10l5.8-1.8L12 2z",
  },
  {
    id: "unsure-idea",
    label: "Have a rough idea, feeling unsure",
    supportiveResponse:
      "Doubt is healthy when you haven't tested an idea in practice. Let's explore what that path feels like alongside related directions.",
    iconPath:
      "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  },
  {
    id: "pushed-direction",
    label: "Feeling nudged toward one stream",
    supportiveResponse:
      "It's common to hear strong opinions from family or friends. Here, you can explore calmly for yourself and compare options side by side.",
    iconPath:
      "M5 12h14M13 5l7 7-7 7",
  },
  {
    id: "not-explored",
    label: "Haven't had space to explore yet",
    supportiveResponse:
      "Between schoolwork and exams, there's rarely time to just wonder. Take the next few minutes as a quiet sandbox for your own curiosity.",
    iconPath:
      "M3 17l6-6 4 4 8-8",
  },
];

export const StageUnderstand = memo(function StageUnderstand({
  startingState,
  optionalInterest,
  onSelectStartingState,
  onChangeOptionalInterest,
  onBack,
  onContinue,
}: StageUnderstandProps) {
  const selectedOption = STARTING_OPTIONS.find((o) => o.id === startingState);

  return (
    <section className="understand-shell stage-enter">
      <div className="stagger-1">
        <p className="eyebrow">Step 1 · Starting Point</p>
        <h1 className="section-title">Where are you right now?</h1>
        <p className="lead-copy" style={{ marginBottom: "1.4rem" }}>
          Pick whichever feels closest today. Nothing here locks you into a
          stream.
        </p>
      </div>

      <div className="understand-grid stagger-2">
        {STARTING_OPTIONS.map((item, idx) => {
          const isSelected = startingState === item.id;
          const isWide = idx === STARTING_OPTIONS.length - 1;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              className={`understand-tile${isSelected ? " is-selected" : ""}${isWide ? " is-wide" : ""}`}
              onClick={() => onSelectStartingState(item.id)}
            >
              <span className="understand-icon" aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={item.iconPath} />
                </svg>
              </span>
              <span style={{ fontWeight: 450, fontSize: "0.91rem" }}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {selectedOption && (
        <div className="supportive-whisper" role="status">
          <p style={{ margin: "0 0 0.9rem", color: "var(--text-primary)" }}>
            {selectedOption.supportiveResponse}
          </p>
          <label
            htmlFor="optional-interest-input"
            className="text-muted"
            style={{ display: "block", fontSize: "0.86rem", marginBottom: "0.4rem" }}
          >
            Anything specific already on your mind? (Optional — skip if not)
          </label>
          <input
            id="optional-interest-input"
            type="text"
            className="text-input"
            maxLength={120}
            value={optionalInterest}
            onChange={(e) => onChangeOptionalInterest(e.target.value)}
            placeholder="e.g., space visuals, coding small games, sketching, climate"
          />
        </div>
      )}

      <div className="stage-footer stagger-3">
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={!startingState}
          onClick={onContinue}
        >
          Continue
        </button>
      </div>
    </section>
  );
});
