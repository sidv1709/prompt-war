import cors from "cors";
import express, { Express, Request, Response } from "express";
import { env } from "./config/env";
import apiRouter from "./routes";

export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin,
    })
  );
  app.use(express.json({ limit: "64kb" }));

  app.use("/api", apiRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Not Found" });
  });

  return app;
}
