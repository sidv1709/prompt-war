import { AIServiceError } from "./ai.errors";
import type { StructuredResponseValidator } from "./ai.types";

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const INDIAN_MOBILE_PATTERN = /(?:\+91[\s-]?)?[6-9]\d{9}\b/;
const AADHAAR_PATTERN = /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/;

/**
 * Guards against accidentally transmitting personally identifying student
 * information (emails, phone numbers, or 12-digit national IDs) to the AI API.
 */
export function assertNoPii(text: string, fieldLabel = "Prompt"): void {
  if (
    EMAIL_PATTERN.test(text) ||
    INDIAN_MOBILE_PATTERN.test(text) ||
    AADHAAR_PATTERN.test(text)
  ) {
    throw new AIServiceError(
      "INVALID_INPUT",
      `${fieldLabel} must not contain personally identifying student information.`,
      400,
      false
    );
  }
}

function stripMarkdownJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match ? match[1].trim() : trimmed;
}

/**
 * Parses a raw JSON text response from Gemini and runs caller-supplied schema validation.
 */
export function parseAndValidateStructuredResponse<T>(
  rawText: string | undefined,
  validate: StructuredResponseValidator<T>
): T {
  if (!rawText || !rawText.trim()) {
    throw new AIServiceError(
      "INVALID_RESPONSE",
      "AI provider returned an empty response.",
      502,
      true
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripMarkdownJsonFence(rawText));
  } catch {
    throw new AIServiceError(
      "INVALID_RESPONSE",
      "AI provider returned malformed JSON.",
      502,
      true
    );
  }

  try {
    return validate(parsed);
  } catch (error) {
    if (error instanceof AIServiceError) {
      throw error;
    }
    const reason =
      error instanceof Error ? error.message : "Validation failed.";
    throw new AIServiceError(
      "INVALID_RESPONSE",
      `AI response failed validation: ${reason}`,
      502,
      true
    );
  }
}

export function assertRecord(
  value: unknown,
  fieldName = "response"
): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${fieldName} must be a JSON object.`);
  }
  return value as Record<string, unknown>;
}

export function assertNonEmptyString(
  value: unknown,
  fieldName: string
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${fieldName} must be a non-empty string.`);
  }
  return value.trim();
}

export function assertStringArray(
  value: unknown,
  fieldName: string,
  minItems = 0
): string[] {
  if (!Array.isArray(value)) {
    throw new Error(`${fieldName} must be an array.`);
  }
  const items = value.map((item, idx) =>
    assertNonEmptyString(item, `${fieldName}[${idx}]`)
  );
  if (items.length < minItems) {
    throw new Error(
      `${fieldName} must contain at least ${minItems} item(s).`
    );
  }
  return items;
}

export function assertNumberInRange(
  value: unknown,
  fieldName: string,
  min: number,
  max: number
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${fieldName} must be a finite number.`);
  }
  if (value < min || value > max) {
    throw new Error(`${fieldName} must be between ${min} and ${max}.`);
  }
  return value;
}

export function assertEnum<const T extends readonly string[]>(
  value: unknown,
  fieldName: string,
  allowed: T
): T[number] {
  if (typeof value !== "string" || !allowed.includes(value)) {
    throw new Error(
      `${fieldName} must be one of: ${allowed.join(", ")}.`
    );
  }
  return value as T[number];
}
