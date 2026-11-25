
const express = require("express");
const router = express.Router();

const {
  verifyFirebaseToken,
  requireRecruiter,
} = require("../middleware/recruiterAuth");

const {
  createSubmission,
  getSubmissions,
  getSubmission,
  updateSubmissionStatus,
  updateSubmissionFeedback,
  getSubmissionHistory,
} = require("../controllers/submissionController");

router.use(verifyFirebaseToken, requireRecruiter);

router.post("/", createSubmission);
router.get("/", getSubmissions);
router.get("/:id", getSubmission);
router.patch("/:id/status", updateSubmissionStatus);
router.patch("/:id/feedback", updateSubmissionFeedback);
router.get("/:id/history", getSubmissionHistory);

module.exports = router;
