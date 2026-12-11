const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const http = require("http");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");


// ================= CONFIG =================
dotenv.config();

// ================= DB =================
const connectDB = require("./config/db");
connectDB();

// ================= APP =================
const app = express();



// Trust the proxy so Express can read the real client IP.
app.set("trust proxy", 1);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// ================= SECURITY MIDDLEWARE =================
app.use(helmet());


// General API limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// Public jobs limiter
const publicJobsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many job listing requests. Please try again later.",
  },
});

// Authentication limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});


// ================= BODY PARSER =================
app.use(express.json());
app.use(cookieParser());

// ================= CORS =================
const allowedOrigins = [
  "http://localhost:5173",
  "https://glittering-banoffee-98234c.netlify.app",
  "https://techby.in",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Firebase-Token","x-admin-token",],
  })
);

// ================= CRON JOBS =================
require("./corn/productLifecycleCron");

// (optional fallback log cron)
const cron = require("node-cron");
cron.schedule("0 0 * * *", () => {
  console.log("🕒 Daily server cron heartbeat executed");
});

// ================= ROUTES =================
const authRoutes = require("./routes/AuthRoutes");
const jobRoutes = require("./routes/JobRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const userRoutes = require("./routes/UserRoutes");
const demoInterviewRoutes = require("./routes/DemoInterviewRoutes");
const paymentRoutes=require("./routes/paymentRoutes");
const newsRoutes = require("./routes/newsRoutes");
const recruiterRoutes = require("./routes/recruiterRoutes");

const jobRequirementRoutes = require("./routes/jobRequirementRoutes");
const candidateRoutes = require("./routes/candidateRoutes");
const submissionRoutes = require("./routes/submissionRoutes");
const vendorTrackerRoutes = require("./routes/vendorTrackerRoutes");
const publicJobRequirementRoutes = require("./routes/publicJobRequirementRoutes");
const emailApplicationRoutes = require("./routes/emailApplicationRoutes");
const adminRequirementMailRoutes = require(
  "./routes/adminRequirementMailRoutes"
);
const candidateSubmissionRoutes = require(
  "./routes/candidateSubmissionRoutes"
);
// Public job listings: higher request limit
app.use(
  "/api/recruiter/jobs/public",
  publicJobsLimiter
);

// Authentication: stricter limit
app.use("/api/auth", authLimiter);

// General API protection
app.use("/api", generalLimiter);

// API ROUTES
app.use("/api/payment", paymentRoutes);
app.use("/api/interviews", demoInterviewRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/users", userRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/news", newsRoutes);
app.use("/api/recruiters", recruiterRoutes);
app.use("/api/vendor-tracker", vendorTrackerRoutes);
app.use("/api/recruiter/jobs", jobRequirementRoutes,publicJobsLimiter);
app.use("/api/recruiter/candidates", candidateRoutes);
app.use("/api/recruiter/submissions", submissionRoutes);
app.use("/api/public-job-requirements", publicJobRequirementRoutes);
app.use("/api/email-applications", emailApplicationRoutes);
app.use(
  "/api/admin/requirement-mail",
  adminRequirementMailRoutes
);
app.use(
  "/api/candidate-submissions",
  candidateSubmissionRoutes
);
// ================= HEALTH CHECK =================
app.get("/", (req, res) => {
  res.send("🚀 Server running successfully");
});

// ================= GLOBAL ERROR HANDLER =================
app.use((err, req, res, next) => {
  console.error("🔥 Global Error:", err.message);

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

const PORT = process.env.PORT || 5000;

// ================= SERVER =================
const server = http.createServer(app);



// ================= START SERVER =================
server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});