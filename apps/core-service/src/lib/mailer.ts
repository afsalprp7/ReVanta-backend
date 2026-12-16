import nodemailer from "nodemailer";
import { AppError, ERROR_CODES } from "@revanta/errors";
import { logger } from "@revanta/logger";
import { env, isProduction } from "../config/env";
import { loginCodeEmail } from "./emails/login-code-email";

const emailIsSetUp = Boolean(env.SMTP_USER && env.SMTP_PASS && env.MAIL_FROM);

// The connection to the email server (Gmail). null when email is not set up.
const transporter = emailIsSetUp
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465, // port 465 = encrypted from the start
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

/** Called once at startup: tells you in the terminal whether email works. */
export async function checkEmailConnection(): Promise<void> {
  if (!transporter) {
    logger.warn("Email is not set up: login codes will only be printed in this terminal.");
    return;
  }
  try {
    await transporter.verify();
    logger.info(`Email ready: sending through ${env.SMTP_HOST} as ${env.SMTP_USER}`);
  } catch (error) {
    logger.error({ err: error }, "Email server rejected the connection. Check SMTP_USER / SMTP_PASS.");
  }
}

/** Sends the 6-digit login code to the user's email. */
export async function sendOtpEmail(email: string, code: string): Promise<void> {
  // In development, also print the code so you can log in even if email is slow.
  // Never in production: codes must not end up in server logs.
  if (!isProduction) {
    logger.info({ email }, `[DEV] Login code for ${email}: ${code}`);
  }

  if (!transporter) {
    if (isProduction) {
      throw new AppError(ERROR_CODES.SERVICE_UNAVAILABLE, "Email is not configured");
    }
    return;
  }

  const { subject, text, html } = loginCodeEmail(code);
  try {
    await transporter.sendMail({ from: env.MAIL_FROM, to: email, subject, text, html });
  } catch (error) {
    logger.error({ err: error, email }, "Could not send login code email");
    throw new AppError(ERROR_CODES.SERVICE_UNAVAILABLE, "Could not send the email. Please try again.");
  }
}
