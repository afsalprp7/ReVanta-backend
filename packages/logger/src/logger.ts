import pino, { type Logger } from "pino";

export interface LoggerOptions {
  serviceName: string;
  level?: string;
}

export const createLogger = ({ serviceName, level = "info" }: LoggerOptions): Logger => {
  const isDevelopment = process.env.NODE_ENV === "development";

  return pino(
    {
      level,
      timestamp: pino.stdTimeFunctions.isoTime,
      base: isDevelopment ? undefined : { serviceName },
      redact: {
        paths: ["req.headers.cookie", "req.headers.authorization", 'res.headers["set-cookie"]'],
        censor: "[redacted]",
      },
    },
    isDevelopment
      ? pino.transport({
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "HH:MM:ss",
            ignore: "pid,hostname",
            messageFormat: `[${serviceName}] {msg}`,
          },
        })
      : undefined,
  );
};

export const logger = createLogger({
  serviceName: process.env.SERVICE_NAME ?? "core-service",
  level: process.env.LOG_LEVEL ?? "info",
});
