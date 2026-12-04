import { GoogleGenAI, type GenerateContentConfig } from "@google/genai";
import { env } from "../config/env";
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
 * Handles key loading, timeout enforcement, structured JSON responses,
 * runtime validation, and secret-safe error normalization.
 */
export class GeminiAIService {
  private readonly apiKey: string;
  private readonly defaultModel: string;
  private readonly defaultTimeoutMs: number;
  private client: GoogleGenAI | null = null;

  constructor(options: GeminiAIServiceOptions = {}) {
    this.apiKey = (options.apiKey ?? env.geminiApiKey).trim();
    this.defaultModel =
      (options.defaultModel ?? env.geminiModel).trim() || env.geminiModel;

    const configuredTimeout = options.defaultTimeoutMs ?? env.geminiTimeoutMs;
    this.defaultTimeoutMs =
      Number.isInteger(configuredTimeout) && configuredTimeout > 0
        ? configuredTimeout
        : env.geminiTimeoutMs;
  }

  /**
   * Returns non-sensitive configuration metadata for diagnostics.
   */
  getConfigSummary(): AIServiceConfigSummary {
    return {
      configured: this.apiKey.length > 0,
      model: this.defaultModel,
      timeoutMs: this.defaultTimeoutMs,
    };
  }

  private getClient(): GoogleGenAI {
    if (!this.apiKey) {
      throw new AIServiceError(
        "MISSING_API_KEY",
        "GEMINI_API_KEY is not configured.",
        503,
        false
      );
    }

    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: this.apiKey });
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

    const model = request.model?.trim() || this.defaultModel;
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
        httpOptions: { timeout: timeoutMs },
        responseMimeType: "application/json",
        temperature: request.temperature ?? DEFAULT_TEMPERATURE,
      };

      if (systemInstruction) {
        config.systemInstruction = systemInstruction;
      }
      if (request.responseSchema !== undefined) {
        config.responseSchema = request.responseSchema;
      }
      if (request.responseJsonSchema !== undefined) {
        config.responseJsonSchema = request.responseJsonSchema;
      }
      if (request.maxOutputTokens !== undefined) {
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
      throw normalizeAIError(error, timeoutMs, timedOut);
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
