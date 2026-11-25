
const express = require("express");
const router = express.Router();

const {
  verifyFirebaseToken,
  requireRecruiter,
} = require("../middleware/recruiterAuth");

const {
  createCandidate,
  getCandidates,
  getCandidate,
  updateCandidate,
  deleteCandidate,
} = require("../controllers/candidateController");

router.use(verifyFirebaseToken, requireRecruiter);

router.post("/", createCandidate);
router.get("/", getCandidates);
router.get("/:id", getCandidate);
router.patch("/:id", updateCandidate);
router.delete("/:id", deleteCandidate);

module.exports = router;
