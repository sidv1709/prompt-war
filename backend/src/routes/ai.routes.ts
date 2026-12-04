import { Router, type Request, type Response } from "express";
import { createRateLimiter } from "../middleware/rateLimit";
import { validateAIRequest } from "../middleware/validateStudentContext";
import { aiService, polarisAIService } from "../services";
import type {
  ExperienceType,
  StudentContextPayload,
} from "../types/polaris.types";

const aiRouter = Router();
const aiRateLimiter = createRateLimiter(45, 60_000);

const VALID_EXPERIENCE_TYPES = new Set<ExperienceType>([
  "design-planning",
  "logic-puzzle",
  "resource-allocation",
  "pattern-interpretation",
  "human-decision",
]);

aiRouter.get("/status", (_req: Request, res: Response) => {
  res.status(200).json(aiService.getConfigSummary());
});

aiRouter.post(
  "/interests",
  aiRateLimiter,
  validateAIRequest,
  async (_req: Request, res: Response) => {
    const ctx = res.locals.studentContext as StudentContextPayload;
    const response = await polarisAIService.generateNextInterests(ctx);
    res.status(200).json(response);
  }
);

aiRouter.post(
  "/intersections",
  aiRateLimiter,
  validateAIRequest,
  async (_req: Request, res: Response) => {
    const ctx = res.locals.studentContext as StudentContextPayload;
    const response = await polarisAIService.generateIntersections(ctx);
    res.status(200).json(response);
  }
);

aiRouter.post(
  "/experience",
  aiRateLimiter,
  validateAIRequest,
  async (req: Request, res: Response) => {
    const ctx = res.locals.studentContext as StudentContextPayload;
    const rawType = req.body?.experienceType;
    const requestedType =
      typeof rawType === "string" &&
      VALID_EXPERIENCE_TYPES.has(rawType as ExperienceType)
        ? (rawType as ExperienceType)
        : undefined;
    const topicHint =
      typeof req.body?.topicHint === "string"
        ? req.body.topicHint.trim().slice(0, 120)
        : undefined;

    const response = await polarisAIService.customizeExperience(
      ctx,
      requestedType,
      topicHint
    );
    res.status(200).json(response);
  }
);

aiRouter.post(
  "/reflection",
  aiRateLimiter,
  validateAIRequest,
  async (_req: Request, res: Response) => {
    const ctx = res.locals.studentContext as StudentContextPayload;
    const response = await polarisAIService.generateReflection(ctx);
    res.status(200).json(response);
  }
);

aiRouter.post(
  "/roadmap",
  aiRateLimiter,
  validateAIRequest,
  async (_req: Request, res: Response) => {
    const ctx = res.locals.studentContext as StudentContextPayload;
    const response = await polarisAIService.generateRoadmap(ctx);
    res.status(200).json(response);
  }
);

export default aiRouter;
