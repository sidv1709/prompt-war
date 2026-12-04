import { memo } from "react";
import type { AISource } from "../types/polaris";

interface SourceNoticeProps {
  source?: AISource;
  reason?: string;
}

function formatFriendlyReason(raw?: string): string {
  if (!raw) {
    return "You're exploring curated suggestions right now. Live AI personalization is temporarily unavailable.";
  }
  if (
    /GEMINI_API_KEY|API_KEY|MISSING_API_KEY|not configured|Settings > Secrets/i.test(
      raw
    )
  ) {
    return "You're exploring curated suggestions right now. Live AI personalization is temporarily unavailable.";
  }
  return raw;
}

export const SourceNotice = memo(function SourceNotice({ source, reason }: SourceNoticeProps) {
  if (!source) {
    return null;
  }

  if (source === "demo") {
    return (
      <div className="banner-notice" role="status">
        <span>
          Sample journey active — feel free to click around. Your personal
          progress stays untouched.
        </span>
      </div>
    );
  }

  if (source === "fallback") {
    return (
      <div className="banner-notice" role="status">
        <span>{formatFriendlyReason(reason)}</span>
      </div>
    );
  }

  if (source === "ai") {
    return (
      <p className="meta-line" style={{ margin: "0 0 1rem" }}>
        <span>Personalized with live AI</span>
      </p>
    );
  }

  return null;
});
