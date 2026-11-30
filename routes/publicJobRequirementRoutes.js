
const express = require("express");
const router = express.Router();

const verifyPublicJobApiKey = require("../middleware/publicJobApiKey");

const {
  createPublicJob,
  getPublicJobs,
  getPublicJob,
} = require("../controllers/publicJobRequirementController");

// Create job - API key required, Firebase login not required
router.post("/", createPublicJob);

// Public job listing
router.get("/", getPublicJobs);

// Public single job
router.get("/:id", getPublicJob);

module.exports = router;
