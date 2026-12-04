import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
export const DEFAULT_GEMINI_TIMEOUT_MS = 15000;

interface EnvConfig {
  port: number;
  nodeEnv: string;
  corsOrigin: string;
  geminiApiKey: string;
  geminiModel: string;
  geminiTimeoutMs: number;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function resolveGeminiModel(rawModel: string | undefined): string {
  const trimmed = rawModel?.trim();
  if (!trimmed || trimmed === "gemini-3.5-flash-lite") {
    return DEFAULT_GEMINI_MODEL;
  }
  return trimmed;
}

function resolveCorsOrigin(rawOrigin: string | undefined): string {
  const trimmed = rawOrigin?.trim();
  if (!trimmed || trimmed === "http://localhost:5173") {
    return "*";
  }
  return trimmed;
}

export const env: EnvConfig = {
  port: 3000,
  nodeEnv: process.env.NODE_ENV?.trim() || "development",
  corsOrigin: resolveCorsOrigin(process.env.CORS_ORIGIN),
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? "",
  geminiModel: resolveGeminiModel(process.env.GEMINI_MODEL),
  geminiTimeoutMs: parsePositiveInt(
    process.env.GEMINI_TIMEOUT_MS,
    DEFAULT_GEMINI_TIMEOUT_MS
  ),
};
