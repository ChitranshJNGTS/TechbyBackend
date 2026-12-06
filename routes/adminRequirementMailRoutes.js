
const express = require("express");
const router = express.Router();

const adminAuth = require("../middleware/adminMiddleware");

const {
  getRequirementMailJobs,sendRequirementMail
} = require("../controllers/adminRequirementMailController");

// Every route in this module requires a valid admin token.
router.use(adminAuth);

router.get("/jobs", getRequirementMailJobs);
router.post("/send", sendRequirementMail);
module.exports = router;
