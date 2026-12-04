import fs from "fs";
import path from "path";
import cors from "cors";
import express, { Express, Request, Response } from "express";
import { env } from "./config/env";
import apiRouter from "./routes";

export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin === "*" ? true : env.corsOrigin,
    })
  );
  app.use(express.json({ limit: "64kb" }));

  app.use("/api", apiRouter);

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "Not Found" });
  });

  const frontendDistDir = path.resolve(__dirname, "../../frontend/dist");
  const indexHtmlPath = path.join(frontendDistDir, "index.html");

  if (fs.existsSync(frontendDistDir)) {
    app.use(express.static(frontendDistDir));
  }

  app.get("*", (_req: Request, res: Response) => {
    if (fs.existsSync(indexHtmlPath)) {
      res.sendFile(indexHtmlPath);
      return;
    }
    res.status(404).json({ error: "Not Found" });
  });

  return app;
}

const app = createApp();

export default app;
