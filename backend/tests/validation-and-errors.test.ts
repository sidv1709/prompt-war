import type { Request, Response } from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_GEMINI_MODEL, resolveGeminiModel } from "../src/config/env";
import { createRateLimiter } from "../src/middleware/rateLimit";
import {
  parseStudentContext,
  validateAIRequest,
} from "../src/middleware/validateStudentContext";
import { AIServiceError, normalizeAIError } from "../src/services/ai.errors";
import {
  assertEnum,
  assertNoPii,
  assertNonEmptyString,
  assertNumberInRange,
  assertRecord,
  assertStringArray,
  parseAndValidateStructuredResponse,
} from "../src/services/ai.validation";

describe("env model resolution", () => {
  it("falls back to DEFAULT_GEMINI_MODEL when unset or blank", () => {
    expect(resolveGeminiModel(undefined)).toBe(DEFAULT_GEMINI_MODEL);
    expect(resolveGeminiModel("")).toBe(DEFAULT_GEMINI_MODEL);
    expect(resolveGeminiModel("   ")).toBe(DEFAULT_GEMINI_MODEL);
  });

  it("respects and trims explicit GEMINI_MODEL overrides", () => {
    expect(resolveGeminiModel("  gemini-3.5-flash-lite  ")).toBe(
      "gemini-3.5-flash-lite"
    );
  });
});

describe("ai.validation PII and structured response guards", () => {
  it("blocks emails, Indian mobile numbers, and Aadhaar numbers", () => {
    expect(() => assertNoPii("Reach me at student@school.edu")).toThrowError(
      AIServiceError
    );
    expect(() => assertNoPii("Call +91 9876543210 after school")).toThrowError(
      AIServiceError
    );
    expect(() => assertNoPii("Phone 8123456789")).toThrowError(AIServiceError);
    expect(() => assertNoPii("ID 2345 6789 0123")).toThrowError(AIServiceError);
    expect(() => assertNoPii("ID 9876-5432-1098")).toThrowError(AIServiceError);
  });

  it("allows safe academic interests and non-identifying numbers", () => {
    expect(() =>
      assertNoPii("Class 10 robotics club 2026 and space visuals")
    ).not.toThrow();
  });

  it("strips markdown JSON fences and validates payloads", () => {
    const raw = '```json\n{"promptLabel":"Sparks","options":["Space"]}\n```';
    const parsed = parseAndValidateStructuredResponse(raw, (v) => {
      const obj = assertRecord(v);
      return {
        promptLabel: assertNonEmptyString(obj.promptLabel, "promptLabel"),
        options: assertStringArray(obj.options, "options", 1),
      };
    });
    expect(parsed).toEqual({ promptLabel: "Sparks", options: ["Space"] });
  });

  it("throws INVALID_RESPONSE for empty, malformed JSON, or schema failures", () => {
    expect(() =>
      parseAndValidateStructuredResponse("   ", (v) => v)
    ).toThrowError(expect.objectContaining({ code: "INVALID_RESPONSE", statusCode: 502 }));

    expect(() =>
      parseAndValidateStructuredResponse("{not-json", (v) => v)
    ).toThrowError(expect.objectContaining({ code: "INVALID_RESPONSE", statusCode: 502 }));

    expect(() =>
      parseAndValidateStructuredResponse('{"count": 999}', (v) => {
        const obj = assertRecord(v);
        return assertNumberInRange(obj.count, "count", 1, 10);
      })
    ).toThrowError(expect.objectContaining({ code: "INVALID_RESPONSE", statusCode: 502 }));
  });

  it("validates enum and record helpers strictly", () => {
    expect(() => assertRecord([])).toThrow();
    expect(() => assertRecord(null)).toThrow();
    expect(() => assertNonEmptyString("   ", "name")).toThrow();
    expect(() => assertStringArray(["ok"], "items", 2)).toThrow();
    expect(() => assertNumberInRange(Number.NaN, "n", 0, 10)).toThrow();
    expect(assertEnum("logic-puzzle", "type", ["logic-puzzle", "human-decision"] as const)).toBe(
      "logic-puzzle"
    );
    expect(() =>
      assertEnum("unknown", "type", ["logic-puzzle", "human-decision"] as const)
    ).toThrow();
  });
});

describe("ai.errors normalization and secret redaction", () => {
  it("normalizes timeouts and abort errors to 504 TIMEOUT", () => {
    const abortErr = new Error("signal is aborted without reason");
    abortErr.name = "AbortError";
    const normalized = normalizeAIError(abortErr, 15000, true, "gemini-3.5-flash-lite");

    expect(normalized.code).toBe("TIMEOUT");
    expect(normalized.statusCode).toBe(504);
    expect(normalized.retryable).toBe(true);
    expect(normalized.upstream?.model).toBe("gemini-3.5-flash-lite");
    expect(normalized.upstream?.upstreamCode).toBe("ABORT_TIMEOUT");
  });

  it("maps upstream HTTP status codes safely and strips embedded secrets", () => {
    const err429 = Object.assign(new Error("Quota exceeded"), {
      name: "ApiError",
      status: 429,
    });
    expect(normalizeAIError(err429, 5000)).toMatchObject({
      code: "RATE_LIMITED",
      statusCode: 429,
      retryable: true,
    });

    const err401 = Object.assign(
      new Error("Auth failed for AIzaSyDummySecretKey123456 and Bearer secret_token_xyz ?key=abc"),
      { name: "ApiError", status: 401 }
    );
    const norm401 = normalizeAIError(err401, 5000, false, "gemini-4-hydrogen");
    expect(norm401.code).toBe("UPSTREAM_ERROR");
    expect(norm401.statusCode).toBe(502);
    expect(norm401.upstream?.reason).not.toContain("AIzaSyDummySecretKey123456");
    expect(norm401.upstream?.reason).not.toContain("secret_token_xyz");
    expect(norm401.upstream?.reason).toContain("[REDACTED_KEY]");
    expect(norm401.upstream?.reason).toContain("[REDACTED]");

    const errBadKey = Object.assign(
      new Error(
        JSON.stringify({
          error: {
            status: "INVALID_ARGUMENT",
            details: [{ reason: "API_KEY_INVALID" }],
          },
        })
      ),
      { name: "ApiError", status: 400 }
    );
    expect(normalizeAIError(errBadKey, 5000)).toMatchObject({
      code: "MISSING_API_KEY",
      statusCode: 503,
      retryable: false,
      upstream: expect.objectContaining({
        httpStatus: 400,
        upstreamCode: "INVALID_ARGUMENT",
        reason: "API_KEY_INVALID",
      }),
    });

    const err404 = Object.assign(new Error("Model not found"), {
      name: "ApiError",
      status: 404,
    });
    expect(normalizeAIError(err404, 5000)).toMatchObject({
      code: "INVALID_INPUT",
      statusCode: 400,
    });

    const err503 = Object.assign(new Error("Backend overloaded"), {
      name: "ApiError",
      status: 503,
    });
    expect(normalizeAIError(err503, 5000)).toMatchObject({
      code: "UPSTREAM_ERROR",
      statusCode: 502,
      retryable: true,
    });
    const err403 = Object.assign(new Error("Forbidden"), {
      name: "ApiError",
      status: 403,
    });
    expect(normalizeAIError(err403, 5000)).toMatchObject({
      code: "UPSTREAM_ERROR",
      statusCode: 502,
      retryable: false,
    });

    const err400BadSchema = Object.assign(new Error("Schema invalid"), {
      name: "ApiError",
      status: 400,
    });
    expect(normalizeAIError(err400BadSchema, 5000)).toMatchObject({
      code: "INVALID_INPUT",
      statusCode: 400,
      retryable: false,
    });

    const err418 = Object.assign(new Error("Teapot"), {
      name: "ApiError",
      status: 418,
    });
    expect(normalizeAIError(err418, 5000)).toMatchObject({
      code: "UPSTREAM_ERROR",
      statusCode: 502,
      retryable: false,
    });

    const netErr = Object.assign(new Error("socket hang up"), {
      cause: { code: "ECONNRESET", status: 503 },
    });
    expect(normalizeAIError(netErr, 5000, false, "gemini-4-hydrogen")).toMatchObject({
      code: "UPSTREAM_ERROR",
      statusCode: 502,
      retryable: true,
      upstream: expect.objectContaining({
        httpStatus: 503,
        upstreamCode: "ECONNRESET",
      }),
    });

    expect(normalizeAIError("raw-string-error", 5000, false, "m")).toMatchObject({
      code: "UPSTREAM_ERROR",
      statusCode: 502,
      upstream: { model: "m" },
    });
  });
});

describe("validateStudentContext middleware and parser", () => {
  it("sanitizes enums, truncates long fields, and preserves valid values", () => {
    const parsed = parseStudentContext({
      startingState: "invalid-value",
      optionalInterest: `  ${"a".repeat(150)}  `,
      selectedInterests: ["  Space  ", "", 42, "Robotics"],
      uncertaintyHistory: ["not-sure", "bogus", "surprise-me"],
      roundNumber: 99,
      experienceFeedback: [
        {
          title: "Solar Microgrid",
          type: "not-a-type",
          enjoyed: "yes",
          demonstratedSkills: ["Design", 123],
        },
      ],
    });

    expect(parsed.startingState).toBe("not-explored");
    expect(parsed.optionalInterest).toHaveLength(120);
    expect(parsed.selectedInterests).toEqual(["Space", "Robotics"]);
    expect(parsed.uncertaintyHistory).toEqual(["not-sure", "surprise-me"]);
    expect(parsed.roundNumber).toBeUndefined();
    expect(parsed.experienceFeedback?.[0]).toMatchObject({
      title: "Solar Microgrid",
      type: "design-planning",
      enjoyed: "yes",
      demonstratedSkills: ["Design"],
    });
  });

  it("rejects non-object request bodies and PII across fields with HTTP 400", () => {
    const sendStatusJson = () => {
      const res = {
        statusCode: 200,
        body: undefined as unknown,
        locals: {},
        status(code: number) {
          this.statusCode = code;
          return this;
        },
        json(payload: unknown) {
          this.body = payload;
          return this;
        },
      };
      return res;
    };

    const resArray = sendStatusJson();
    const next = vi.fn();
    validateAIRequest(
      { body: ["bad"] } as unknown as Request,
      resArray as unknown as Response,
      next
    );
    expect(next).not.toHaveBeenCalled();
    expect(resArray.statusCode).toBe(400);

    const resPii = sendStatusJson();
    validateAIRequest(
      { body: { optionalInterest: "email me at kid@example.com" } } as unknown as Request,
      resPii as unknown as Response,
      next
    );
    expect(next).not.toHaveBeenCalled();
    expect(resPii.statusCode).toBe(400);
    expect(resPii.body).toMatchObject({ code: "INVALID_INPUT" });

    const resRevPii = sendStatusJson();
    validateAIRequest(
      { body: { revisionNote: "Call 9876543210 please" } } as unknown as Request,
      resRevPii as unknown as Response,
      next
    );
    expect(next).not.toHaveBeenCalled();
    expect(resRevPii.statusCode).toBe(400);

    const resFbPii = sendStatusJson();
    validateAIRequest(
      {
        body: {
          experienceFeedback: [{ interestedAspect: "user@school.org" }],
        },
      } as unknown as Request,
      resFbPii as unknown as Response,
      next
    );
    expect(next).not.toHaveBeenCalled();
    expect(resFbPii.statusCode).toBe(400);
  });
});

describe("createRateLimiter middleware", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("blocks requests beyond maxRequests with 429, sets retryAfterSeconds, and cleans up expired buckets", () => {
    const limiter = createRateLimiter(2, 1000);
    const req = { ip: "10.0.0.1" } as Request;
    const anonReq = {} as Request;
    const makeRes = () => {
      const r = {
        statusCode: 200,
        body: undefined as unknown,
        status(code: number) {
          this.statusCode = code;
          return this;
        },
        json(payload: unknown) {
          this.body = payload;
          return this;
        },
      };
      return r;
    };

    const next = vi.fn();
    limiter(req, makeRes() as unknown as Response, next);
    limiter(req, makeRes() as unknown as Response, next);
    limiter(anonReq, makeRes() as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(3);

    const blockedRes = makeRes();
    limiter(req, blockedRes as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(3);
    expect(blockedRes.statusCode).toBe(429);
    expect(blockedRes.body).toMatchObject({ retryAfterSeconds: 1 });

    // Advance past cleanup interval (> 60s) so prune runs too
    vi.advanceTimersByTime(65000);
    limiter(req, makeRes() as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(4);
  });
});
