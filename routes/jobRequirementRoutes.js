const express = require("express");
const router = express.Router();

const {
  verifyFirebaseToken,
  requireRecruiter,
} = require("../middleware/recruiterAuth");

const {
  createJob,
  getJobs,
  getPublicJobs,
  getJob,
  updateJob,
  updateJobStatus,
  deleteJob,
} = require("../controllers/jobRequirementController");

// PUBLIC API - No token required
router.get("/public", getPublicJobs);

// All routes below this point require recruiter authentication
router.use(verifyFirebaseToken, requireRecruiter);

router.post("/", createJob);
router.get("/", getJobs);
router.get("/:id", getJob);
router.patch("/:id", updateJob);
router.patch("/:id/status", updateJobStatus);
router.delete("/:id", deleteJob);

module.exports = router;