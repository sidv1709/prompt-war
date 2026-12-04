import { ApiError } from "@google/genai";

export type AIErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_INPUT"
  | "TIMEOUT"
  | "INVALID_RESPONSE"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR";

/**
 * Structured, secret-safe error raised by the Polaris AI service layer.
 */
export class AIServiceError extends Error {
  readonly code: AIErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;

  constructor(
    code: AIErrorCode,
    message: string,
    statusCode = 500,
    retryable = false
  ) {
    super(message);
    this.name = "AIServiceError";
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function isAIServiceError(error: unknown): error is AIServiceError {
  return error instanceof AIServiceError;
}

function isAbortError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return (
    error.name === "AbortError" ||
    error.name === "TimeoutError" ||
    error.message.toLowerCase().includes("aborted")
  );
}

/**
 * Normalizes SDK, network, timeout, and validation errors into a safe AIServiceError
 * without exposing API keys or internal provider credentials.
 */
export function normalizeAIError(
  error: unknown,
  timeoutMs: number,
  timedOut = false
): AIServiceError {
  if (error instanceof AIServiceError) {
    return error;
  }

  if (timedOut || isAbortError(error)) {
    return new AIServiceError(
      "TIMEOUT",
      `AI request timed out after ${timeoutMs}ms.`,
      504,
      true
    );
  }

  if (error instanceof ApiError) {
    if (error.status === 429) {
      return new AIServiceError(
        "RATE_LIMITED",
        "AI provider rate limit reached. Please retry shortly.",
        429,
        true
      );
    }
    if (error.status === 401 || error.status === 403) {
      return new AIServiceError(
        "UPSTREAM_ERROR",
        "AI provider authentication failed. Check GEMINI_API_KEY in Settings > Secrets.",
        502,
        false
      );
    }
    if (error.status === 400) {
      const msg = error.message || "";
      if (
        msg.includes("API_KEY_INVALID") ||
        msg.toLowerCase().includes("api key not valid")
      ) {
        return new AIServiceError(
          "MISSING_API_KEY",
          "GEMINI_API_KEY is invalid. Check your API key in Settings > Secrets.",
          503,
          false
        );
      }
      return new AIServiceError(
        "INVALID_INPUT",
        "AI request was rejected due to invalid prompt or schema configuration.",
        400,
        false
      );
    }
    if (error.status === 404) {
      return new AIServiceError(
        "INVALID_INPUT",
        "Configured Gemini model was not found or is unsupported.",
        400,
        false
      );
    }
    if (error.status >= 500) {
      return new AIServiceError(
        "UPSTREAM_ERROR",
        "AI provider is temporarily unavailable.",
        502,
        true
      );
    }
    return new AIServiceError(
      "UPSTREAM_ERROR",
      `AI provider returned an unexpected error (HTTP ${error.status}).`,
      502,
      false
    );
  }

  return new AIServiceError(
    "UPSTREAM_ERROR",
    "AI request failed due to an unexpected upstream error.",
    502,
    true
  );
}
