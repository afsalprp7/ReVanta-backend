import "@revanta/types";
import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { API_PREFIX } from "@revanta/constants";
import { createErrorHandler, notFoundHandler } from "@revanta/errors";
import { createHttpLogger, logger } from "@revanta/logger";
import { globalRateLimiter, originCheck } from "@revanta/middleware";
import { env } from "./config/env";
import routes from "./routes";

const app = express();

// Behind one proxy (Render / nginx) — needed for correct client IPs in rate limits & IP allowlist.
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(createHttpLogger(logger));
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
app.use(compression());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());
app.use(originCheck(env.CORS_ORIGINS));
app.use(globalRateLimiter);

app.use(API_PREFIX, routes);

app.use(notFoundHandler);
app.use(createErrorHandler(logger));

export default app;
