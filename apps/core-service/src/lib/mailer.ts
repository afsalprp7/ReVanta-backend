import { AppError, ERROR_CODES } from "@revanta/errors";
import { logger } from "@revanta/logger";
import { isProduction } from "../config/env";

/**
 * Sends the login code by email.
 * A1: development only, the code is printed to the server terminal.
 * A3 replaces this with real email (nodemailer + SMTP).
 */
export const sendOtpEmail = async (email: string, code: string): Promise<void> => {
  if (isProduction) {
    // Never print codes in production; fail closed until real email is configured.
    throw new AppError(ERROR_CODES.SERVICE_UNAVAILABLE, "Email is not configured");
  }
  logger.info({ email }, `[DEV] Login code for ${email}: ${code}`);
};
