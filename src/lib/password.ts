import { compare, hash } from "bcryptjs";

const COST = 12;
/** Compared against when no account matches, so response time does not reveal which emails exist. */
let decoy: Promise<string> | undefined;

export const hashPassword = (password: string) => hash(password, COST);

export async function verifyPassword(password: string, passwordHash: string | undefined) {
  if (passwordHash) return compare(password, passwordHash);
  await compare(password, await (decoy ??= hash("decoy-password", COST)));
  return false;
}
