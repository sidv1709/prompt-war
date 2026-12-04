import type { NextFunction, Request, Response } from "express";

interface RateLimitEntry {
  timestamps: number[];
}

export function createRateLimiter(
  maxRequests = 40,
  windowMs = 60_000
): (req: Request, res: Response, next: NextFunction) => void {
  const store = new Map<string, RateLimitEntry>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || "local";
    const now = Date.now();
    const cutoff = now - windowMs;

    const entry = store.get(key) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

    if (entry.timestamps.length >= maxRequests) {
      const oldestActive = entry.timestamps[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestActive + windowMs - now) / 1000)
      );
      res.status(429).json({
        error: "Too many AI requests. Please pause for a moment and try again.",
        retryAfterSeconds,
      });
      return;
    }

    entry.timestamps.push(now);
    store.set(key, entry);

    if (store.size > 500) {
      for (const [k, v] of store.entries()) {
        if (v.timestamps.every((t) => t <= cutoff)) {
          store.delete(k);
        }
      }
    }

    next();
  };
}
