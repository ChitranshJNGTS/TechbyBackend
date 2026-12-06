
const mongoose = require("mongoose");
const JobRequirement = require("../models/JobRequirement");

// ==========================================
// PAGINATION
// ==========================================
const getPagination = (query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);

  const limit = Math.min(
    100,
    Math.max(1, Number(query.limit) || 10)
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// ==========================================
// NORMALIZE ARRAY FIELDS
// ==========================================
const normalizeArray = (value) => {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/[,;\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

// ==========================================
// FORMAT PUBLIC JOB
// ==========================================
const formatJob = (job) => {
  if (!job) return null;

  const data = job.toObject
    ? job.toObject()
    : job;

  const recruiter =
    data.recruiterId &&
    typeof data.recruiterId === "object"
      ? data.recruiterId
      : {};

  // Authenticated jobs:
  // Prefer the current official recruiter work email.
  //
  // Independent public jobs:
  // Use the email saved in JobRequirement.

  const officialEmail = String(
    recruiter.workEmail ||
    recruiter.recruiterWorkEmail ||
    data.recruiterEmail ||
    data.recruiterWorkEmail ||
    data.workEmail ||
    ""
  )
    .trim()
    .toLowerCase();

  return {
    ...data,

    recruiterId:
      recruiter._id ||
      data.recruiterId ||
      null,

    recruiterName:
      recruiter.name ||
      data.recruiterName ||
      "",

    recruiterEmail: officialEmail,
    recruiterWorkEmail: officialEmail,
    workEmail: officialEmail,
  };
};

// ==========================================
// CREATE PUBLIC JOB
// POST /api/public-jobs
// ==========================================
exports.createPublicJob = async (req, res, next) => {
  try {
    const {
      jobTitle,
      title,
      vendorName,
      recruiterName,
      recruiterEmail,
      recruiterWorkEmail,
      workEmail,
      clientName,
      location,
      workMode,
      employmentType,
      experienceMin,
      experienceMax,
      requiredSkills,
      jobDescription,
      description,
      payRate,
      rateType,
      currency,
      openings,
      visaType,
      taxTerm,
      priority,
    } = req.body;

    // --------------------------------------
    // BASIC FIELD NORMALIZATION
    // --------------------------------------
    const finalJobTitle = String(
      jobTitle || title || ""
    ).trim();

    const finalDescription = String(
      jobDescription || description || ""
    ).trim();

    const finalRecruiterEmail = String(
      recruiterEmail ||
      recruiterWorkEmail ||
      workEmail ||
      ""
    )
      .trim()
      .toLowerCase();

    const finalLocation = String(
      location || ""
    ).trim();

    // --------------------------------------
    // REQUIRED FIELD VALIDATION
    // --------------------------------------
    if (!finalJobTitle) {
      return res.status(400).json({
        success: false,
        message: "Job title is required.",
      });
    }

    if (!finalLocation) {
      return res.status(400).json({
        success: false,
        message: "Location is required.",
      });
    }

    if (!finalDescription) {
      return res.status(400).json({
        success: false,
        message: "Job description is required.",
      });
    }

    if (!finalRecruiterEmail) {
      return res.status(400).json({
        success: false,
        message: "Recruiter work email is required.",
      });
    }

    const validEmail =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!validEmail.test(finalRecruiterEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid recruiter email.",
      });
    }

    // --------------------------------------
    // ENUM VALIDATION
    // --------------------------------------
    const finalWorkMode = workMode || "Remote";

    const finalEmploymentType =
      employmentType || "Contract";

    const finalRateType = rateType || "Hourly";

    const finalPriority = priority || "Medium";

    const allowedWorkModes = [
      "Remote",
      "Hybrid",
      "Onsite",
    ];

    const allowedEmploymentTypes = [
      "Contract",
      "Full-time",
      "Part-time",
      "Contract-to-Hire",
    ];

    const allowedRateTypes = [
      "Hourly",
      "Annual",
      "Monthly",
    ];

    const allowedPriorities = [
      "Low",
      "Medium",
      "High",
      "Urgent",
    ];

    if (!allowedWorkModes.includes(finalWorkMode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work mode.",
      });
    }

    if (
      !allowedEmploymentTypes.includes(
        finalEmploymentType
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid employment type.",
      });
    }

    if (!allowedRateTypes.includes(finalRateType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid rate type.",
      });
    }

    if (!allowedPriorities.includes(finalPriority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority.",
      });
    }

    // --------------------------------------
    // EXPERIENCE VALIDATION
    // --------------------------------------
    const minExperience = Number(
      experienceMin ?? 0
    );

    const maxExperience = Number(
      experienceMax ?? 0
    );

    if (
      !Number.isFinite(minExperience) ||
      !Number.isFinite(maxExperience) ||
      minExperience < 0 ||
      maxExperience < minExperience
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid experience range.",
      });
    }

    // --------------------------------------
    // PAY RATE VALIDATION
    // --------------------------------------
    const finalPayRate =
      payRate === "" || payRate == null
        ? null
        : Number(payRate);

    if (
      finalPayRate !== null &&
      (
        !Number.isFinite(finalPayRate) ||
        finalPayRate < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid pay rate.",
      });
    }

    // --------------------------------------
    // OPENINGS VALIDATION
    // --------------------------------------
    const finalOpenings =
      openings === "" || openings == null
        ? 1
        : Number(openings);

    if (
      !Number.isInteger(finalOpenings) ||
      finalOpenings < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Openings must be at least 1.",
      });
    }

    // --------------------------------------
    // CREATE INDEPENDENT PUBLIC JOB
    // --------------------------------------
    const job = await JobRequirement.create({
      // Independent public job
      recruiterId: null,

      recruiterName: String(
        recruiterName || ""
      ).trim(),

      // IMPORTANT: Save the recruiter email
      // directly in the JobRequirement document.
      recruiterEmail: finalRecruiterEmail,

      vendorName: String(
        vendorName || ""
      ).trim(),

      vendorVisible: true,

      jobTitle: finalJobTitle,

      visaType: normalizeArray(visaType),

      taxTerm: normalizeArray(taxTerm),

      clientName: String(
        clientName || ""
      ).trim(),

      location: finalLocation,

      workMode: finalWorkMode,

      employmentType: finalEmploymentType,

      experienceMin: minExperience,

      experienceMax: maxExperience,

      requiredSkills: normalizeArray(
        requiredSkills
      ),

      jobDescription: finalDescription,

      payRate: finalPayRate,

      rateType: finalRateType,

      currency: String(currency || "USD").trim(),

      openings: finalOpenings,

      status: "Active",

      priority: finalPriority,
    });

    return res.status(201).json({
      success: true,
      message: "Public job created successfully.",
      job: formatJob(job),
    });

  } catch (error) {
    console.error("Create public job error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

// ==========================================
// GET ALL PUBLIC JOBS
// GET /api/public-jobs
// ==========================================
exports.getPublicJobs = async (req, res, next) => {
  try {
    const {
      page,
      limit,
      skip,
    } = getPagination(req.query);

    const {
      search,
      workMode,
      employmentType,
    } = req.query;

    const filter = {
      status: "Active",
      vendorVisible: true,
    };

    // --------------------------------------
    // WORK MODE FILTER
    // --------------------------------------
    if (workMode && workMode !== "All") {
      filter.workMode = workMode;
    }

    // --------------------------------------
    // EMPLOYMENT TYPE FILTER
    // --------------------------------------
    if (
      employmentType &&
      employmentType !== "All"
    ) {
      filter.employmentType = employmentType;
    }

    // --------------------------------------
    // SEARCH FILTER
    // --------------------------------------
    if (search && String(search).trim()) {
      const searchRegex = new RegExp(
        String(search)
          .trim()
          .slice(0, 100)
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      filter.$or = [
        { jobTitle: searchRegex },
        { clientName: searchRegex },
        { location: searchRegex },
        { requiredSkills: searchRegex },
        { jobDescription: searchRegex },
      ];
    }

    // --------------------------------------
    // FETCH JOBS
    // --------------------------------------
    const [jobs, total] = await Promise.all([
      JobRequirement.find(filter)
        .populate({
          path: "recruiterId",
          select: "name workEmail recruiterWorkEmail",
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-__v")
        .lean(),

      JobRequirement.countDocuments(filter),
    ]);

    // --------------------------------------
    // FORMAT JOBS
    // --------------------------------------
    const formattedJobs = jobs.map(formatJob);

    return res.status(200).json({
      success: true,

      jobs: formattedJobs,

      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    });

  } catch (error) {
    console.error("Get public jobs error:", error);
    next(error);
  }
};

// ==========================================
// GET SINGLE PUBLIC JOB
// GET /api/public-jobs/:id
// ==========================================
exports.getPublicJob = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const job = await JobRequirement.findOne({
      _id: id,
      status: "Active",
      vendorVisible: true,
    })
      .populate({
        path: "recruiterId",
        select: "name workEmail recruiterWorkEmail",
      })
      .select("-__v")
      .lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.status(200).json({
      success: true,
      job: formatJob(job),
    });

  } catch (error) {
    console.error("Get single public job error:", error);
    next(error);
  }
};
