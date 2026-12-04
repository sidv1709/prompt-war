export { Type as SchemaType } from "@google/genai";
export type { Schema, SchemaUnion } from "@google/genai";

export {
  AIServiceError,
  isAIServiceError,
  normalizeAIError,
  type AIErrorCode,
  type AIUpstreamDiagnostics,
} from "./ai.errors";

export type {
  AIServiceConfigSummary,
  AIUsageMetrics,
  GeminiAIServiceOptions,
  StructuredGenerationRequest,
  StructuredGenerationResult,
  StructuredResponseValidator,
} from "./ai.types";

export {
  assertEnum,
  assertNoPii,
  assertNonEmptyString,
  assertNumberInRange,
  assertRecord,
  assertStringArray,
  parseAndValidateStructuredResponse,
} from "./ai.validation";

export {
  GeminiAIService,
  aiService,
  createGeminiAIService,
} from "./gemini.service";

export { PolarisAIService, polarisAIService } from "./polaris-ai.service";
