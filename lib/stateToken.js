import crypto from "node:crypto";
import { createInitialRunState } from "./tutorEngine.js";

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");

function getSecret() {
  return process.env.SESSION_SECRET || EPHEMERAL_SECRET;
}

export function signRunState(state) {
  const payload = Buffer.from(JSON.stringify(state), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyRunState(token) {
  if (!token) return createInitialRunState();
  if (typeof token !== "string" || !token.includes(".")) {
    throw new Error("Invalid run state token");
  }
  const [payload, sig] = token.split(".");
  if (!payload || !sig) {
    throw new Error("Invalid run state token");
  }
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    throw new Error("Run state token signature mismatch");
  }

  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
}
