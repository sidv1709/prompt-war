import { memo } from "react";

interface StageArrivalProps {
  hasSavedProgress: boolean;
  playFullIntro?: boolean;
  onStartNew: () => void;
  onContinueSaved: () => void;
  onEnterDemo: () => void;
}

export const StageArrival = memo(function StageArrival({
  hasSavedProgress,
  playFullIntro = true,
  onStartNew,
  onContinueSaved,
  onEnterDemo,
}: StageArrivalProps) {
  return (
    <section
      className={`arrival-stage${playFullIntro ? " is-intro" : " stage-enter"}`}
    >
      <div className="arrival-beacon" aria-hidden="true">
        <div className="arrival-glow" />
        <div className="arrival-ring-reveal is-outer">
          <div className="arrival-ring ring-outer" />
        </div>
        <div className="arrival-ring-reveal is-inner">
          <div className="arrival-ring ring-inner" />
        </div>
        <div className="north-star-emerge">
          <svg
            className="north-star-core"
            width="74"
            height="74"
            viewBox="0 0 74 74"
            fill="none"
          >
            <path
              d="M37 4L42.8 31.2L70 37L42.8 42.8L37 70L31.2 42.8L4 37L31.2 31.2L37 4Z"
              fill="url(#polarisStarGrad)"
            />
            <circle cx="37" cy="37" r="4.5" fill="#F5F3FA" />
            <defs>
              <linearGradient
                id="polarisStarGrad"
                x1="4"
                y1="4"
                x2="70"
                y2="70"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#BCA4F5" />
                <stop offset="50%" stopColor="#F5F3FA" />
                <stop offset="100%" stopColor="#A2BFE8" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      <h1 className="arrival-wordmark">POLARIS</h1>
      <p className="arrival-tagline">Your future. Your direction.</p>
      <p className="arrival-supporting">
        You don&apos;t have to know where you&apos;re going. Just be curious
        enough to begin.
      </p>

      <div className="arrival-actions">
        {hasSavedProgress ? (
          <button
            type="button"
            className="btn-primary"
            onClick={onContinueSaved}
          >
            Continue Journey
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={onStartNew}>
            Begin Exploring
          </button>
        )}

        <button type="button" className="btn-secondary" onClick={onEnterDemo}>
          Explore a Sample Journey
        </button>
      </div>

      {hasSavedProgress && (
        <div className="arrival-subtle-action">
          <button type="button" className="btn-ghost" onClick={onStartNew}>
            Start Fresh
          </button>
        </div>
      )}
    </section>
  );
});
