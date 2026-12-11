
const VendorSession = require("../models/VendorSession");

const {
  hashSessionToken,
} = require("../utility/candidateOtp");

function cookieNameFor(purpose) {
  return purpose === "DELETION"
    ? "techby_candidate_delete_session"
    : "techby_candidate_submit_session";
}

function getCookie(req, name) {
  if (req.cookies && req.cookies[name]) {
    return req.cookies[name];
  }

  const raw = req.headers.cookie || "";

  const item = raw
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return item
    ? decodeURIComponent(item.slice(name.length + 1))
    : null;
}

function requireCandidateSession(purpose = "SUBMISSION") {
  return async (req, res, next) => {
    try {
      const token = getCookie(
        req,
        cookieNameFor(purpose)
      );

      if (!token) {
        return res.status(401).json({
          success: false,
          message:
            "Email verification required. Please request an OTP.",
        });
      }

      const session = await VendorSession.findOne({
        tokenHash: hashSessionToken(token),
        purpose,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      }).lean();

      if (!session) {
        return res.status(401).json({
          success: false,
          message:
            "Your verification session has expired. Please verify your email again.",
        });
      }

      req.candidateVendor = {
        email: session.email,
        sessionId: String(session._id),
        purpose: session.purpose,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = {
  requireCandidateSession,
  cookieNameFor,
};
