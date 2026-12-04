import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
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

export const env: EnvConfig = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV?.trim() || "development",
  corsOrigin: process.env.CORS_ORIGIN?.trim() || "http://localhost:5173",
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? "",
  geminiModel: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
  geminiTimeoutMs: parsePositiveInt(
    process.env.GEMINI_TIMEOUT_MS,
    DEFAULT_GEMINI_TIMEOUT_MS
  ),
};
