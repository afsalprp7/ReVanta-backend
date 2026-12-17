/**
 * Change an admin's password.
 *
 *   npm run admin:set-password -- you@example.com
 *
 * It asks for the new password twice. What you type is hidden (shown as *),
 * and it is never put on the command line, so it does not stay in your terminal history.
 *
 * It also:
 *   - logs that admin out everywhere (old sessions stop working)
 *   - removes any lock from wrong-password attempts
 *   - writes an entry in the audit log
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { hashPassword, MIN_ADMIN_PASSWORD_LENGTH } from "../../src/lib/password";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/** Asks a question in the terminal and hides what is typed (shows * instead). */
function askHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY) {
      reject(new Error("Run this in a normal terminal so the password can be typed hidden."));
      return;
    }

    process.stdout.write(question);
    input.setRawMode(true); // get each key press, without showing it
    input.resume();
    input.setEncoding("utf8");

    let typed = "";

    const onKey = (key: string) => {
      for (const char of key) {
        if (char === "\r" || char === "\n") {
          // Enter: done
          stop();
          process.stdout.write("\n");
          resolve(typed);
          return;
        }
        if (char === "\u0003") {
          // Ctrl+C: cancel
          stop();
          process.stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\u007f" || char === "\b") {
          // Backspace: remove the last character
          if (typed.length > 0) {
            typed = typed.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        typed += char;
        process.stdout.write("*");
      }
    };

    const stop = () => {
      input.off("data", onKey);
      input.setRawMode(false);
      input.pause();
    };

    input.on("data", onKey);
  });
}

const main = async () => {
  const email = (process.argv[2] ?? "").trim().toLowerCase();
  if (!email) {
    console.error("Please give the admin's email.");
    console.error("Example: npm run admin:set-password -- you@example.com");
    process.exitCode = 1;
    return;
  }

  const admin = await prisma.admin.findUnique({ where: { email } });
  if (!admin) {
    console.error(`No admin found with the email ${email}.`);
    process.exitCode = 1;
    return;
  }

  console.log(`Changing the password for ${admin.name} (${email}).`);
  const password = await askHidden(`New password (at least ${MIN_ADMIN_PASSWORD_LENGTH} characters): `);

  if (password.length < MIN_ADMIN_PASSWORD_LENGTH) {
    console.error(`Too short. The password must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters. Nothing changed.`);
    process.exitCode = 1;
    return;
  }

  const again = await askHidden("Type it again: ");
  if (again !== password) {
    console.error("The two passwords are different. Nothing changed.");
    process.exitCode = 1;
    return;
  }

  // Save the new password, unlock the account, log out all old sessions, and note it in the audit log.
  // All four happen together: if one fails, none of them is saved.
  await prisma.$transaction([
    prisma.admin.update({
      where: { id: admin.id },
      data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null },
    }),
    prisma.refreshToken.updateMany({
      where: { adminId: admin.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.auditLog.create({
      data: { adminId: admin.id, action: "ADMIN_PASSWORD_SET_BY_SCRIPT", targetType: "admin", targetId: admin.id },
    }),
  ]);

  console.log("✔ Password changed. Old sessions are logged out. Log in again with the new password.");
};

main()
  .catch((error) => {
    console.error("Failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
