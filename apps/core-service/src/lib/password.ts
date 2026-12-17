import bcrypt from "bcryptjs";

// How hard bcrypt works. 12 takes about a quarter of a second: fine for a login,
// very slow for someone trying millions of guesses.
const BCRYPT_ROUNDS = 12;

export const MIN_ADMIN_PASSWORD_LENGTH = 12;

/** Turns a password into a scrambled hash. Only the hash is saved in the database. */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/** Checks a typed password against the saved hash. */
export async function checkPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
