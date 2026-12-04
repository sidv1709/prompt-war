import app from "./app";
import { env } from "./config/env";

if (!process.env.VERCEL) {
  app.listen(env.port, "0.0.0.0", () => {
    console.log(
      `[polaris-backend] Listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`
    );
  });
}

export default app;
