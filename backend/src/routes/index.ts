import { Router } from "express";
import aiRouter from "./ai.routes";
import healthRouter from "./health.routes";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/ai", aiRouter);

export default apiRouter;
