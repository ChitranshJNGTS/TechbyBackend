
const express = require("express");
const router = express.Router();

const {
  registerRecruiter,
  getMyProfile,
  updateMyProfile,
} = require("../controllers/recruiterController");

const {
  verifyFirebaseToken,
  requireRecruiter,
} = require("../middleware/recruiterAuth");

// Firebase authenticated users can create their recruiter profile
router.post("/register", verifyFirebaseToken, registerRecruiter);

// Only registered, active recruiters can access these
router.get("/me", verifyFirebaseToken, requireRecruiter, getMyProfile);

router.patch("/profile", verifyFirebaseToken, requireRecruiter, updateMyProfile);

module.exports = router;
