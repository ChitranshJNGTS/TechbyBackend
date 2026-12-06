// const express = require("express");
// const router = express.Router();
// const allowRecruiterOrAdmin = require("../middleware/allowRecruiterOrAdmin");
// const {
//   verifyFirebaseToken,
//   requireRecruiter,
// } = require("../middleware/recruiterAuth");

// const {
//   createJob,
//   getJobs,
//   getPublicJobs,
//   getJob,
//   updateJob,
//   updateJobStatus,
//   deleteJob,
// } = require("../controllers/jobRequirementController");

// // PUBLIC API - No token required
// router.get("/public", getPublicJobs);

// // All routes below this point require recruiter authentication
// router.use(verifyFirebaseToken, requireRecruiter);

// router.post("/", createJob);
// router.get("/", getJobs);
// router.get("/:id", getJob);
// router.patch("/:id", updateJob);
// router.patch("/:id/status", updateJobStatus);
// router.delete(
//   "/:id",
//   allowRecruiterOrAdmin,
//   deleteJob
// );

// module.exports = router; 



const express = require("express");
const router = express.Router();

const allowRecruiterOrAdmin = require("../middleware/allowRecruiterOrAdmin");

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

// PUBLIC API
router.get("/public", getPublicJobs);

// RECRUITER ONLY
router.post("/", verifyFirebaseToken, requireRecruiter, createJob);

// ADMIN OR RECRUITER
router.get("/", allowRecruiterOrAdmin, getJobs);
router.get("/:id", allowRecruiterOrAdmin, getJob);
router.patch("/:id", verifyFirebaseToken, requireRecruiter, updateJob);
router.patch("/:id/status", verifyFirebaseToken, requireRecruiter, updateJobStatus);
router.delete("/:id", allowRecruiterOrAdmin, deleteJob);

module.exports = router;
