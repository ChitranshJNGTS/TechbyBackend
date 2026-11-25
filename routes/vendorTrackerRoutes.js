
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  searchVendorSubmissions,
} = require("../controllers/vendorTrackerController");

const router = express.Router();

const vendorTrackerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  
message: {
  success: false,
  message:
    "You have reached the maximum number of search attempts. For security purposes, please try again after 15 minutes.",
},

});

router.post(
  "/search",
  vendorTrackerLimiter,
  searchVendorSubmissions
);

module.exports = router;
