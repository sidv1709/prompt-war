import type { SchemaUnion } from "@google/genai";

export type StructuredResponseValidator<T> = (data: unknown) => T;

export interface StructuredGenerationRequest<T> {
  /**
   * Prompt text sent to the model. Must never include personally identifying
   * student information (names, emails, phone numbers, schools, or IDs).
   */
  prompt: string;
  /**
   * Optional system instruction guiding tone and formatting. Must not include PII.
   */
  systemInstruction?: string;
  /**
   * OpenAPI 3.0 schema constraint passed to Gemini (`responseSchema`).
   */
  responseSchema?: SchemaUnion;
  /**
   * Standard JSON Schema constraint passed to Gemini (`responseJsonSchema`).
   * Omit `responseSchema` when using this field.
   */
  responseJsonSchema?: unknown;
  /**
   * Runtime validator executed on the parsed JSON output before returning.
   */
  validate: StructuredResponseValidator<T>;
  /**
   * Optional model override. Defaults to `GEMINI_MODEL` from environment config.
   */
  model?: string;
  /**
   * Sampling temperature. Defaults to `0.2` for deterministic structured JSON.
   */
  temperature?: number;
  /**
   * Optional upper bound on generated output tokens.
   */
  maxOutputTokens?: number;
  /**
   * Request timeout in milliseconds. Defaults to `GEMINI_TIMEOUT_MS`.
   */
  timeoutMs?: number;
}

export interface AIUsageMetrics {
  promptTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

export interface StructuredGenerationResult<T> {
  data: T;
  model: string;
  usage?: AIUsageMetrics;
}

export interface AIServiceConfigSummary {
  configured: boolean;
  model: string;
  timeoutMs: number;
}

export interface GeminiAIServiceOptions {
  apiKey?: string;
  defaultModel?: string;
  defaultTimeoutMs?: number;
}
