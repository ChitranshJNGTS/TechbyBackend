
const crypto = require("crypto");

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function hashOtp(otp) {
  const secret = process.env.CANDIDATE_OTP_SECRET;

  if (!secret) {
    throw new Error("CANDIDATE_OTP_SECRET is not configured.");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(String(otp))
    .digest("hex");
}

function safeCompareHex(a, b) {
  const left = Buffer.from(String(a || ""), "hex");
  const right = Buffer.from(String(b || ""), "hex");

  return (
    left.length === right.length &&
    left.length > 0 &&
    crypto.timingSafeEqual(left, right)
  );
}

function createOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function createSessionToken() {
  return crypto.randomBytes(32).toString("hex");
}

function hashSessionToken(token) {
  return crypto
    .createHash("sha256")
    .update(String(token))
    .digest("hex");
}

module.exports = {
  normalizeEmail,
  hashOtp,
  safeCompareHex,
  createOtp,
  createSessionToken,
  hashSessionToken,
};
