
const express = require("express");
const router = express.Router();
const adminAuth = require("../middleware/adminMiddleware");
const controller = require(
  "../controllers/candidateSubmissionController"
);

const {
  requireCandidateSession,
} = require("../middleware/candidateSessionAuth");

// Email verification
router.post(
  "/send-otp",
  controller.sendSubmissionOtp
);

router.post(
  "/verify-otp",
  controller.verifySubmissionOtp
);

// Submission session
router.get(
  "/session",
  requireCandidateSession("SUBMISSION"),
  controller.getSubmissionSession
);

router.post(
  "/session/end",
  requireCandidateSession("SUBMISSION"),
  controller.endSubmissionSession
);

// Public candidate directory
router.get(
  "/public",
  controller.getPublicCandidateListings
);
// Candidate submission
router.post(
  "/create",
  requireCandidateSession("SUBMISSION"),
  controller.createCandidateSubmission
);

// Deletion email verification
router.post(
  "/delete/send-otp",
  controller.sendDeletionOtp
);

router.post(
  "/delete/verify-otp",
  controller.verifyDeletionOtp
);

// Vendor listing management
router.get(
  "/my-listings",
  requireCandidateSession("DELETION"),
  controller.getMyCandidateListings
);

router.delete(
  "/:id",
  requireCandidateSession("DELETION"),
  controller.deleteCandidateListing
);

router.post(
  "/delete/session/end",
  requireCandidateSession("DELETION"),
  controller.endDeletionSession
);
// Admin candidate creation — no OTP or candidate session required
router.post(
  "/admin/create",
  adminAuth,
  controller.createAdminCandidateSubmission
);

module.exports = router;
