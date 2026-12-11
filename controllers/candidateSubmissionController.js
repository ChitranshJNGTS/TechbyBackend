
const CandidateSubmission = require("../models/CandidateSubmission");
const CandidateOTP = require("../models/CandidateOTP");
const VendorSession = require("../models/VendorSession");

const {
  normalizeEmail,
  hashOtp,
  safeCompareHex,
  createOtp,
  createSessionToken,
  hashSessionToken,
} = require("../utility/candidateOtp");

const {
  sendCandidateOtpEmail,
} = require("../utility/candidateEmail");

const {
  cookieNameFor,
} = require("../middleware/candidateSessionAuth");

// ==========================================
// CONFIGURATION
// ==========================================

const OTP_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 60 * 1000;

const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_PER_HOUR = 5;

const LISTING_TTL_DAYS = 60;

// ==========================================
// COOKIE CONFIGURATION
// ==========================================

const isProduction = process.env.NODE_ENV === "production";

function getCookieOptions() {
  const configuredSameSite = String(
    process.env.CANDIDATE_COOKIE_SAMESITE ||
      (isProduction ? "none" : "lax")
  ).toLowerCase();

  const allowedSameSite = ["lax", "strict", "none"];

  const sameSite = allowedSameSite.includes(configuredSameSite)
    ? configuredSameSite
    : isProduction
      ? "none"
      : "lax";

  // SameSite=None requires Secure.
  // Production cookies must also use HTTPS.
  const secure = isProduction || sameSite === "none";

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge: SESSION_TTL_MS,
  };
}

function setSessionCookie(res, purpose, token) {
  res.cookie(
    cookieNameFor(purpose),
    token,
    getCookieOptions()
  );
}

function clearSessionCookie(res, purpose) {
  const options = getCookieOptions();

  // clearCookie should use matching cookie attributes.
  delete options.maxAge;

  res.clearCookie(
    cookieNameFor(purpose),
    options
  );
}

// ==========================================
// HELPERS
// ==========================================

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cleanString(value, max = 160) {
  return String(value || "").trim().slice(0, max);
}

// ==========================================
// REQUEST OTP
// ==========================================

async function requestOtp(req, res, purpose) {
  const email = normalizeEmail(req.body.email);

  if (!validEmail(email)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid business email address.",
    });
  }

  const now = new Date();

  const recent = await CandidateOTP.find({
    email,
    purpose,
    createdAt: {
      $gte: new Date(now.getTime() - 60 * 60 * 1000),
    },
  }).sort({ createdAt: -1 });

  if (recent.length >= OTP_MAX_PER_HOUR) {
    return res.status(429).json({
      success: false,
      message: "OTP request limit reached. Please try again later.",
    });
  }

  if (
    recent[0] &&
    now.getTime() -
      new Date(recent[0].createdAt).getTime() <
      OTP_RESEND_COOLDOWN_MS
  ) {
    return res.status(429).json({
      success: false,
      message: "Please wait 60 seconds before requesting another OTP.",
    });
  }

  const otp = createOtp();

  // Invalidate previous unused OTPs.
  await CandidateOTP.updateMany(
    {
      email,
      purpose,
      verifiedAt: null,
      consumedAt: null,
    },
    {
      $set: {
        consumedAt: now,
      },
    }
  );

  await CandidateOTP.create({
    email,
    purpose,
    otpHash: hashOtp(otp),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
  });

  try {
    await sendCandidateOtpEmail({
      email,
      otp,
      purpose,
    });
  } catch (error) {
    await CandidateOTP.updateOne(
      {
        email,
        purpose,
        otpHash: hashOtp(otp),
        consumedAt: null,
      },
      {
        $set: {
          consumedAt: new Date(),
        },
      }
    );

    throw error;
  }

  return res.json({
    success: true,
    message: "Verification code sent. It is valid for 5 minutes.",
    expiresInSeconds: 300,
    resendAfterSeconds: 60,
  });
}

// ==========================================
// VERIFY OTP AND CREATE SESSION
// ==========================================

async function verifyOtp(req, res, purpose) {
  const email = normalizeEmail(req.body.email);
  const otp = String(req.body.otp || "").trim();

  if (!validEmail(email) || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid email and 6-digit OTP.",
    });
  }

  const challenge = await CandidateOTP.findOne({
    email,
    purpose,
    consumedAt: null,
    verifiedAt: null,
    expiresAt: {
      $gt: new Date(),
    },
  }).sort({ createdAt: -1 });

  if (!challenge) {
    return res.status(400).json({
      success: false,
      message: "OTP expired or not found. Please request a new OTP.",
    });
  }

  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    challenge.consumedAt = new Date();
    await challenge.save();

    return res.status(429).json({
      success: false,
      message: "Too many incorrect attempts. Please request a new OTP.",
    });
  }

  if (!safeCompareHex(challenge.otpHash, hashOtp(otp))) {
    challenge.attempts += 1;

    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      challenge.consumedAt = new Date();
    }

    await challenge.save();

    return res.status(400).json({
      success: false,
      message: "Incorrect OTP.",
    });
  }

  challenge.verifiedAt = new Date();
  challenge.consumedAt = new Date();

  await challenge.save();

  // Revoke previous sessions for this email and purpose.
  await VendorSession.updateMany(
    {
      email,
      purpose,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    }
  );

  const token = createSessionToken();

  const expiresAt = new Date(
    Date.now() + SESSION_TTL_MS
  );

  await VendorSession.create({
    email,
    purpose,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  // Send HTTP-only session cookie.
  setSessionCookie(res, purpose, token);

  console.log("Candidate session created:", {
    purpose,
    cookieName: cookieNameFor(purpose),
    sameSite: getCookieOptions().sameSite,
    secure: getCookieOptions().secure,
    expiresAt,
  });

  return res.json({
    success: true,
    message:
      purpose === "DELETION"
        ? "Email verified. You can manage your candidate listings for 30 minutes."
        : "Email verified. You can submit multiple candidates for 30 minutes.",
    email,
    expiresAt,
    sessionDurationSeconds: 1800,
  });
}

// ==========================================
// SUBMISSION OTP
// ==========================================

exports.sendSubmissionOtp = async (req, res, next) => {
  try {
    return await requestOtp(req, res, "SUBMISSION");
  } catch (error) {
    next(error);
  }
};

exports.verifySubmissionOtp = async (req, res, next) => {
  try {
    return await verifyOtp(req, res, "SUBMISSION");
  } catch (error) {
    next(error);
  }
};

// ==========================================
// DELETION OTP
// ==========================================

exports.sendDeletionOtp = async (req, res, next) => {
  try {
    return await requestOtp(req, res, "DELETION");
  } catch (error) {
    next(error);
  }
};

exports.verifyDeletionOtp = async (req, res, next) => {
  try {
    return await verifyOtp(req, res, "DELETION");
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CREATE CANDIDATE SUBMISSION
// ==========================================

exports.createCandidateSubmission = async (req, res, next) => {
  try {
    const {
      candidateName,
      jobTitle,
      experience,
      visaStatus,
      location,
      availability,
      workMode,
      skills,
      summary,
      vendorCompanyName,
      candidateAuthorized,
      vendorDeclarationAccepted,
      policyAccepted,
    } = req.body;

    if (
      !candidateAuthorized ||
      !vendorDeclarationAccepted ||
      !policyAccepted
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please accept all required declarations before submitting.",
      });
    }

    const parsedExperience = Number(experience);

    if (
      !cleanString(candidateName, 120) ||
      !cleanString(jobTitle, 160) ||
      !Number.isFinite(parsedExperience) ||
      parsedExperience < 0 ||
      parsedExperience > 60 ||
      !cleanString(visaStatus, 60) ||
      !cleanString(location, 160) ||
      !cleanString(availability, 80) ||
      !cleanString(vendorCompanyName, 160)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please complete all required candidate and vendor fields correctly.",
      });
    }

    const normalizedSkills = Array.isArray(skills)
      ? [
          ...new Set(
            skills
              .map((skill) => cleanString(skill, 50))
              .filter(Boolean)
          ),
        ].slice(0, 40)
      : String(skills || "")
          .split(",")
          .map((skill) => cleanString(skill, 50))
          .filter(Boolean)
          .slice(0, 40);

    const expiresAt = new Date(
      Date.now() +
        LISTING_TTL_DAYS * 24 * 60 * 60 * 1000
    );

    const listing = await CandidateSubmission.create({
      candidateName: cleanString(candidateName, 120),
      jobTitle: cleanString(jobTitle, 160),
      experience: parsedExperience,
      visaStatus: cleanString(visaStatus, 60),
      location: cleanString(location, 160),
      availability: cleanString(availability, 80),

      workMode: [
        "Remote",
        "Hybrid",
        "Onsite",
        "Any",
      ].includes(workMode)
        ? workMode
        : "Any",

      skills: normalizedSkills,
      summary: cleanString(summary, 2000),

      vendorCompanyName: cleanString(
        vendorCompanyName,
        160
      ),

      // Never accept ownership email from frontend.
      vendorEmail: req.candidateVendor.email,

      expiresAt,
    });

    return res.status(201).json({
      success: true,
      message: "Candidate profile submitted successfully.",
      candidate: listing,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET LISTINGS BELONGING TO VERIFIED EMAIL
// ==========================================

exports.getMyCandidateListings = async (req, res, next) => {
  try {
    const now = new Date();

    await CandidateSubmission.updateMany(
      {
        vendorEmail: req.candidateVendor.email,
        status: "Active",
        expiresAt: {
          $lte: now,
        },
      },
      {
        $set: {
          status: "Expired",
        },
      }
    );

    const listings = await CandidateSubmission.find({
      vendorEmail: req.candidateVendor.email,
      status: {
        $ne: "Removed",
      },
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      listings,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// SOFT DELETE CANDIDATE LISTING
// ==========================================

exports.deleteCandidateListing = async (req, res, next) => {
  try {
    const listing = await CandidateSubmission.findOne({
      _id: req.params.id,
      vendorEmail: req.candidateVendor.email,
      status: {
        $ne: "Removed",
      },
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Candidate listing not found.",
      });
    }

    listing.status = "Removed";
    listing.removedAt = new Date();

    await listing.save();

    return res.json({
      success: true,
      message: "Candidate listing removed successfully.",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid candidate listing ID.",
      });
    }

    next(error);
  }
};

// ==========================================
// CHECK ACTIVE SUBMISSION SESSION
// ==========================================

exports.getSubmissionSession = async (req, res) => {
  return res.json({
    success: true,
    verified: true,
    email: req.candidateVendor.email,
    sessionDurationSeconds: 1800,
  });
};

// ==========================================
// END SUBMISSION SESSION
// ==========================================

exports.endSubmissionSession = async (req, res, next) => {
  try {
    await VendorSession.updateMany(
      {
        email: req.candidateVendor.email,
        purpose: "SUBMISSION",
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      }
    );

    clearSessionCookie(res, "SUBMISSION");

    return res.json({
      success: true,
      message: "Submission session ended.",
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// END DELETION SESSION
// ==========================================

exports.endDeletionSession = async (req, res, next) => {
  try {
    await VendorSession.updateMany(
      {
        email: req.candidateVendor.email,
        purpose: "DELETION",
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      }
    );

    clearSessionCookie(res, "DELETION");

    return res.json({
      success: true,
      message: "Deletion session ended.",
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET PUBLIC CANDIDATE DIRECTORY
// ==========================================

exports.getPublicCandidateListings = async (req, res, next) => {
  try {
    const now = new Date();

    // Mark expired active listings.
    await CandidateSubmission.updateMany(
      {
        status: "Active",
        expiresAt: {
          $lte: now,
        },
      },
      {
        $set: {
          status: "Expired",
        },
      }
    );

    // Fetch only public-safe information.
    const listings = await CandidateSubmission.find({
      status: "Active",
      expiresAt: {
        $gt: now,
      },
    })
      .select(
        [
          "candidateName",
          "jobTitle",
          "experience",
          "visaStatus",
          "location",
          "availability",
          "workMode",
          "skills",
          "vendorCompanyName",
          "verifiedAt",
          "createdAt",
          "expiresAt",
        ].join(" ")
      )
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: listings.length,
      candidates: listings,
    });
  } catch (error) {
    next(error);
  }
};

exports.createAdminCandidateSubmission = async (req, res, next) => {
  try {
    const {
      candidateName,
      jobTitle,
      experience,
      visaStatus,
      location,
      availability,
      workMode,
      skills,
      summary,
      vendorCompanyName,
    } = req.body;

    // Use the authenticated admin's email, never a frontend-supplied email.
    const adminEmail = String(
      req.admin?.email ||
      req.admin?.adminEmail ||
      process.env.ADMIN_EMAIL ||
      ""
    ).trim().toLowerCase();

    if (!adminEmail) {
      return res.status(500).json({
        success: false,
        message:
          "Admin email is missing. Add an email to the admin JWT or configure ADMIN_EMAIL.",
      });
    }

    const cleanString = (value, maxLength) =>
      String(value || "").trim().slice(0, maxLength);

    const parsedExperience = Number(experience);

    if (
      !candidateName ||
      !jobTitle ||
      experience === undefined ||
      experience === "" ||
      !visaStatus ||
      !location ||
      !availability
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required candidate details.",
      });
    }

    if (
      !Number.isFinite(parsedExperience) ||
      parsedExperience < 0 ||
      parsedExperience > 60
    ) {
      return res.status(400).json({
        success: false,
        message: "Experience must be between 0 and 60 years.",
      });
    }

    const normalizedSkills = (
      Array.isArray(skills)
        ? skills
        : typeof skills === "string"
          ? skills.split(",")
          : []
    )
      .map((skill) => cleanString(skill, 80))
      .filter(Boolean)
      .slice(0, 40);

    const allowedWorkModes = [
      "Remote",
      "Hybrid",
      "Onsite",
      "Any",
    ];

    const selectedWorkMode = allowedWorkModes.includes(workMode)
      ? workMode
      : "Any";

    const expiresAt = new Date(
      Date.now() + 60 * 24 * 60 * 60 * 1000
    );

    const candidate = await CandidateSubmission.create({
      candidateName: cleanString(candidateName, 120),
      jobTitle: cleanString(jobTitle, 160),
      experience: parsedExperience,
      visaStatus: cleanString(visaStatus, 60),
      location: cleanString(location, 160),
      availability: cleanString(availability, 80),
      workMode: selectedWorkMode,
      skills: normalizedSkills,
      summary: cleanString(summary, 2000),

      // Admin-created listings are associated with the authenticated admin.
      vendorEmail: adminEmail,
      vendorCompanyName: cleanString(
        vendorCompanyName || "TechBy Admin",
        160
      ),

      status: "Active",
      expiresAt,
    });

    return res.status(201).json({
      success: true,
      message: "Candidate created successfully by admin.",
      candidate,
    });
  } catch (error) {
    next(error);
  }
};
