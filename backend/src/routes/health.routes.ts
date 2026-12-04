import { Router, Request, Response } from "express";
import { env } from "../config/env";

const healthRouter = Router();

/**
 * Health-check endpoint to verify the backend service is running.
 */
healthRouter.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    service: "polaris-backend",
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

export default healthRouter;
