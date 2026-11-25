
const admin = require("../config/firebase");
const Recruiter = require("../models/Recruiter");

// Verify Firebase identity
const verifyFirebaseToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required.",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const decodedToken = await admin.auth().verifyIdToken(token, true);

    if (!decodedToken.uid || !decodedToken.email) {
      return res.status(401).json({
        success: false,
        message: "Invalid Firebase account.",
      });
    }

    req.firebaseUser = decodedToken;
    next();
  } catch (error) {
    console.error("Firebase token verification:", error.message);

    return res.status(401).json({
      success: false,
      message: "Your session is invalid or expired. Please log in again.",
    });
  }
};

// Verify recruiter profile and access
const requireRecruiter = async (req, res, next) => {
  try {
    const recruiter = await Recruiter.findOne({
      firebaseUid: req.firebaseUser.uid,
    }).select("-__v");

    if (!recruiter) {
      return res.status(403).json({
        success: false,
        message: "Recruiter profile not found. Please register first.",
        code: "RECRUITER_PROFILE_NOT_FOUND",
      });
    }

    if (recruiter.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your recruiter account is currently inactive. Contact support.",
        code: "RECRUITER_ACCOUNT_INACTIVE",
      });
    }

    req.recruiter = recruiter;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  verifyFirebaseToken,
  requireRecruiter,
};
