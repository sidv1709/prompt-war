import {
  GoogleGenAI,
  ThinkingLevel,
  type GenerateContentConfig,
} from "@google/genai";
import { env, resolveGeminiModel } from "../config/env";
import { AIServiceError, normalizeAIError } from "./ai.errors";
import type {
  AIServiceConfigSummary,
  AIUsageMetrics,
  GeminiAIServiceOptions,
  StructuredGenerationRequest,
  StructuredGenerationResult,
} from "./ai.types";
import {
  assertNoPii,
  parseAndValidateStructuredResponse,
} from "./ai.validation";

const DEFAULT_TEMPERATURE = 0.2;

/**
 * Modular Gemini AI client wrapper for Polaris.
 * Handles key loading, model resolution, timeout enforcement, structured JSON
 * responses, runtime validation, and secret-safe error normalization.
 */
export class GeminiAIService {
  private readonly explicitApiKey?: string;
  private readonly explicitDefaultModel?: string;
  private readonly defaultTimeoutMs: number;
  private client: GoogleGenAI | null = null;
  private cachedClientKey = "";

  constructor(options: GeminiAIServiceOptions = {}) {
    this.explicitApiKey = options.apiKey;
    const trimmedOptionModel = options.defaultModel?.trim();
    this.explicitDefaultModel = trimmedOptionModel || undefined;

    const configuredTimeout = options.defaultTimeoutMs ?? env.geminiTimeoutMs;
    this.defaultTimeoutMs =
      Number.isInteger(configuredTimeout) && configuredTimeout > 0
        ? configuredTimeout
        : env.geminiTimeoutMs;
  }

  private resolveApiKey(): string {
    const raw =
      this.explicitApiKey !== undefined
        ? this.explicitApiKey
        : process.env.GEMINI_API_KEY;
    return (raw ?? "").trim();
  }

  private resolveModel(overrideModel?: string): string {
    const requested = overrideModel?.trim();
    if (requested) {
      return requested;
    }
    if (this.explicitDefaultModel) {
      return this.explicitDefaultModel;
    }
    return resolveGeminiModel(process.env.GEMINI_MODEL);
  }

  /**
   * Returns non-sensitive configuration metadata for diagnostics.
   */
  getConfigSummary(): AIServiceConfigSummary {
    return {
      configured: this.resolveApiKey().length > 0,
      model: this.resolveModel(),
      timeoutMs: this.defaultTimeoutMs,
    };
  }

  private getClient(): GoogleGenAI {
    const apiKey = this.resolveApiKey();
    if (!apiKey) {
      throw new AIServiceError(
        "MISSING_API_KEY",
        "GEMINI_API_KEY is not configured.",
        503,
        false
      );
    }

    if (!this.client || this.cachedClientKey !== apiKey) {
      this.client = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
      this.cachedClientKey = apiKey;
    }
    return this.client;
  }

  /**
   * Generates a structured JSON response from Gemini and validates it at runtime.
   * Callers must never pass personally identifying student information in prompts.
   */
  async generateStructuredJson<T>(
    request: StructuredGenerationRequest<T>
  ): Promise<StructuredGenerationResult<T>> {
    const prompt = request.prompt?.trim();
    if (!prompt) {
      throw new AIServiceError(
        "INVALID_INPUT",
        "Prompt must be a non-empty string.",
        400,
        false
      );
    }
    assertNoPii(prompt, "Prompt");

    const systemInstruction = request.systemInstruction?.trim();
    if (systemInstruction) {
      assertNoPii(systemInstruction, "System instruction");
    }

    if (
      request.responseSchema !== undefined &&
      request.responseJsonSchema !== undefined
    ) {
      throw new AIServiceError(
        "INVALID_INPUT",
        "Specify either responseSchema or responseJsonSchema, not both.",
        400,
        false
      );
    }

    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;
    if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
      throw new AIServiceError(
        "INVALID_INPUT",
        "timeoutMs must be a positive integer.",
        400,
        false
      );
    }

    const model = this.resolveModel(request.model);
    const isGemini4 = model.startsWith("gemini-4");
    const client = this.getClient();
    const controller = new AbortController();
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      const config: GenerateContentConfig = {
        abortSignal: controller.signal,
        httpOptions: {
          timeout: timeoutMs,
          headers: { "User-Agent": "aistudio-build" },
        },
        responseMimeType: "application/json",
      };

      if (isGemini4) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      } else {
        config.temperature = request.temperature ?? DEFAULT_TEMPERATURE;
      }

      if (systemInstruction) {
        config.systemInstruction = systemInstruction;
      }
      if (request.responseSchema !== undefined) {
        config.responseSchema = request.responseSchema;
      }
      if (request.responseJsonSchema !== undefined) {
        config.responseJsonSchema = request.responseJsonSchema;
      }
      if (!isGemini4 && request.maxOutputTokens !== undefined) {
        config.maxOutputTokens = request.maxOutputTokens;
      }

      const response = await client.models.generateContent({
        model,
        contents: prompt,
        config,
      });

      const data = parseAndValidateStructuredResponse(
        response.text,
        request.validate
      );

      const usageMeta = response.usageMetadata;
      const usage: AIUsageMetrics | undefined = usageMeta
        ? {
            promptTokens: usageMeta.promptTokenCount,
            outputTokens: usageMeta.candidatesTokenCount,
            totalTokens: usageMeta.totalTokenCount,
          }
        : undefined;

      return {
        data,
        model,
        usage,
      };
    } catch (error) {
      const normalized = normalizeAIError(error, timeoutMs, timedOut, model);
      console.error("[gemini-service] Upstream request failed", {
        model,
        code: normalized.code,
        httpStatus: normalized.upstream?.httpStatus ?? null,
        upstreamCode: normalized.upstream?.upstreamCode ?? null,
        reason: normalized.upstream?.reason ?? null,
      });
      throw normalized;
    } finally {
      clearTimeout(timer);
    }
  }
}

export function createGeminiAIService(
  options?: GeminiAIServiceOptions
): GeminiAIService {
  return new GeminiAIService(options);
}

export const aiService = createGeminiAIService();
