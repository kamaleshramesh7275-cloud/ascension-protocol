import express from "express";
import telemetryRouter from "../routes/telemetry";
import appVersionRouter from "../routes/app-version";

export function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/telemetry", telemetryRouter);
  app.use("/api/app", appVersionRouter);
  return app;
}
