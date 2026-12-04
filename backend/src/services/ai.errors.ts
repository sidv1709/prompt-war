import { ApiError } from "@google/genai";

export type AIErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_INPUT"
  | "TIMEOUT"
  | "INVALID_RESPONSE"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR";

export interface AIUpstreamDiagnostics {
  httpStatus?: number;
  upstreamCode?: string;
  reason?: string;
  model?: string;
}

/**
 * Structured, secret-safe error raised by the Polaris AI service layer.
 */
export class AIServiceError extends Error {
  readonly code: AIErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly upstream?: AIUpstreamDiagnostics;

  constructor(
    code: AIErrorCode,
    message: string,
    statusCode = 500,
    retryable = false,
    upstream?: AIUpstreamDiagnostics
  ) {
    super(message);
    this.name = "AIServiceError";
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.upstream = upstream;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function isAIServiceError(error: unknown): error is AIServiceError {
  return error instanceof AIServiceError;
}

function sanitizeDiagnosticText(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]")
    .replace(/(bearer\s+)[A-Za-z0-9._~+/=-]+/gi, "$1[REDACTED]")
    .replace(/([?&](?:key|api_key|token)=)[^&\s]+/gi, "$1[REDACTED]")
    .replace(/(x-goog-api-key["':\s]+)[A-Za-z0-9._~+/=-]+/gi, "$1[REDACTED]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

interface ApiErrorLike {
  status: number;
  name: string;
  message: string;
}

function isApiErrorLike(error: unknown): error is ApiErrorLike {
  if (error instanceof ApiError) {
    return true;
  }
  if (!(error instanceof Error)) {
    return false;
  }
  const status = (error as { status?: unknown }).status;
  return (
    typeof status === "number" &&
    Number.isFinite(status) &&
    (error.name === "ApiError" || status >= 400)
  );
}

function extractApiErrorDiagnostics(
  error: ApiErrorLike,
  model?: string
): AIUpstreamDiagnostics {
  let upstreamCode: string | undefined;
  let reason: string | undefined;

  const rawMsg = error.message?.trim() ?? "";
  if (rawMsg.startsWith("{")) {
    try {
      const parsed = JSON.parse(rawMsg) as {
        error?: {
          status?: unknown;
          code?: unknown;
          message?: unknown;
          details?: Array<{ reason?: unknown }>;
        };
      };
      const inner = parsed?.error;
      if (inner) {
        if (typeof inner.status === "string" && inner.status.trim()) {
          upstreamCode = inner.status.trim();
        } else if (
          typeof inner.code === "number" ||
          typeof inner.code === "string"
        ) {
          upstreamCode = String(inner.code);
        }
        const detailReason = inner.details?.[0]?.reason;
        if (typeof detailReason === "string" && detailReason.trim()) {
          reason = detailReason.trim();
        } else if (typeof inner.message === "string" && inner.message.trim()) {
          reason = sanitizeDiagnosticText(inner.message);
        }
      }
    } catch {
      // Fall back to plain sanitized message extraction below
    }
  }

  if (!upstreamCode && rawMsg.includes("API_KEY_INVALID")) {
    upstreamCode = "API_KEY_INVALID";
  }
  if (!reason && rawMsg) {
    reason = sanitizeDiagnosticText(rawMsg);
  }

  return {
    httpStatus: error.status,
    upstreamCode: upstreamCode || error.name,
    reason,
    model,
  };
}

function extractGenericErrorDiagnostics(
  error: unknown,
  model?: string
): AIUpstreamDiagnostics | undefined {
  if (!(error instanceof Error)) {
    return model ? { model } : undefined;
  }
  const withCode = error as Error & {
    code?: unknown;
    status?: unknown;
    statusCode?: unknown;
    cause?: { code?: unknown; status?: unknown; statusCode?: unknown };
  };
  const netCode =
    typeof withCode.code === "string"
      ? withCode.code
      : typeof withCode.cause?.code === "string"
        ? withCode.cause.code
        : undefined;
  const rawStatus =
    typeof withCode.status === "number"
      ? withCode.status
      : typeof withCode.statusCode === "number"
        ? withCode.statusCode
        : typeof withCode.cause?.status === "number"
          ? withCode.cause.status
          : typeof withCode.cause?.statusCode === "number"
            ? withCode.cause.statusCode
            : undefined;

  return {
    httpStatus: rawStatus,
    upstreamCode: netCode || error.name,
    reason: error.message ? sanitizeDiagnosticText(error.message) : undefined,
    model,
  };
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
 * with sanitized upstream diagnostics and without exposing API keys or credentials.
 */
export function normalizeAIError(
  error: unknown,
  timeoutMs: number,
  timedOut = false,
  model?: string
): AIServiceError {
  if (error instanceof AIServiceError) {
    if (model && !error.upstream?.model) {
      return new AIServiceError(
        error.code,
        error.message,
        error.statusCode,
        error.retryable,
        { ...error.upstream, model }
      );
    }
    return error;
  }

  if (timedOut || isAbortError(error)) {
    return new AIServiceError(
      "TIMEOUT",
      `AI request timed out after ${timeoutMs}ms.`,
      504,
      true,
      { upstreamCode: "ABORT_TIMEOUT", model }
    );
  }

  if (isApiErrorLike(error)) {
    const diag = extractApiErrorDiagnostics(error, model);
    if (error.status === 429) {
      return new AIServiceError(
        "RATE_LIMITED",
        "AI provider rate limit reached. Please retry shortly.",
        429,
        true,
        diag
      );
    }
    if (error.status === 401 || error.status === 403) {
      return new AIServiceError(
        "UPSTREAM_ERROR",
        "AI provider authentication failed. Check GEMINI_API_KEY in Settings > Secrets.",
        502,
        false,
        diag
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
          false,
          diag
        );
      }
      return new AIServiceError(
        "INVALID_INPUT",
        "AI request was rejected due to invalid prompt or schema configuration.",
        400,
        false,
        diag
      );
    }
    if (error.status === 404) {
      return new AIServiceError(
        "INVALID_INPUT",
        "Configured Gemini model was not found or is unsupported.",
        400,
        false,
        diag
      );
    }
    if (error.status >= 500) {
      return new AIServiceError(
        "UPSTREAM_ERROR",
        "AI provider is temporarily unavailable.",
        502,
        true,
        diag
      );
    }
    return new AIServiceError(
      "UPSTREAM_ERROR",
      `AI provider returned an unexpected error (HTTP ${error.status}).`,
      502,
      false,
      diag
    );
  }

  return new AIServiceError(
    "UPSTREAM_ERROR",
    "AI request failed due to an unexpected upstream error.",
    502,
    true,
    extractGenericErrorDiagnostics(error, model)
  );
}
