
const mongoose = require("mongoose");
const JobRequirement = require("../models/JobRequirement");
const Submission = require("../models/Submission");

const validId = (id) => mongoose.isValidObjectId(id);

const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// Check whether the authenticated user is an admin
const isAdminUser = (req) => {
  return !!req.admin || req.authRole === "admin";
};

// CREATE JOB - Recruiter only
exports.createJob = async (req, res) => {
  try {
    const {
      jobTitle,
      clientName,
      vendorName,
      location,
      workMode,
      employmentType,
      experienceMin,
      experienceMax,
      visaType,
      taxTerm,
      requiredSkills,
      jobDescription,
      payRate,
      rateType,
      currency,
      openings,
      priority,
      clientDeadline,
    } = req.body;

    if (!jobTitle?.trim() || !location?.trim() || !jobDescription?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Job title, location and job description are required.",
      });
    }

    const minExp = Number(experienceMin ?? 0);
    const maxExp = Number(experienceMax ?? 0);

    if (
      !Number.isFinite(minExp) ||
      !Number.isFinite(maxExp) ||
      minExp < 0 ||
      maxExp < minExp
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid experience range.",
      });
    }

    const normalizedVisaTypes = Array.isArray(visaType)
      ? visaType.map((item) => String(item).trim()).filter(Boolean)
      : typeof visaType === "string"
        ? visaType.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean)
        : [];

    const normalizedTaxTerms = Array.isArray(taxTerm)
      ? taxTerm.map((item) => String(item).trim()).filter(Boolean)
      : typeof taxTerm === "string"
        ? taxTerm.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean)
        : [];

    const job = await JobRequirement.create({
      recruiterId: req.recruiter._id,

      jobTitle,
      clientName,
      vendorName,
      location,
      workMode,
      employmentType,

      experienceMin: minExp,
      experienceMax: maxExp,

      visaType: normalizedVisaTypes,
      taxTerm: normalizedTaxTerms,

      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills
        : [],

      jobDescription,

      payRate: payRate === "" || payRate == null ? null : Number(payRate),
      rateType,
      currency,
      openings,
      priority,
      clientDeadline: clientDeadline || null,
    });

    return res.status(201).json({
      success: true,
      message: "Job requirement created successfully.",
      job,
    });
  } catch (error) {
    console.error("Create job error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create job requirement.",
    });
  }
};

// GET ALL JOBS
// Admin: all recruiters' jobs
// Recruiter: only their own jobs
exports.getJobs = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);

    const isAdmin = isAdminUser(req);

    const filter = {};

    if (!isAdmin) {
      if (!req.recruiter) {
        return res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
      }

      filter.recruiterId = req.recruiter._id;
    }

    if (req.query.status && req.query.status !== "All") {
      filter.status = req.query.status;
    }

    if (req.query.workMode && req.query.workMode !== "All") {
      filter.workMode = req.query.workMode;
    }

    if (req.query.search?.trim()) {
      const search = req.query.search.trim().slice(0, 100);
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { jobTitle: { $regex: safeSearch, $options: "i" } },
        { clientName: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
        { requiredSkills: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const [jobs, total] = await Promise.all([
      JobRequirement.find(filter)
        .populate({
          path: "recruiterId",
          select: "name email workEmail recruiterWorkEmail",
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      JobRequirement.countDocuments(filter),
    ]);

    const formattedJobs = jobs.map((job) => {
      const recruiter =
        job.recruiterId &&
        typeof job.recruiterId === "object"
          ? job.recruiterId
          : {};

      return {
        ...job,

        recruiterId: recruiter._id || job.recruiterId || null,

        recruiterName:
          recruiter.name ||
          job.recruiterName ||
          "",

        recruiterEmail:
          recruiter.workEmail ||
          recruiter.recruiterWorkEmail ||
          recruiter.email ||
          job.recruiterEmail ||
          job.recruiterWorkEmail ||
          job.workEmail ||
          "",
      };
    });

    return res.json({
      success: true,
      jobs: formattedJobs,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get jobs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve job requirements.",
    });
  }
};

// GET SINGLE JOB
// Admin: any job
// Recruiter: own job only
exports.getJob = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const isAdmin = isAdminUser(req);

    const filter = {
      _id: req.params.id,
    };

    if (!isAdmin) {
      if (!req.recruiter) {
        return res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
      }

      filter.recruiterId = req.recruiter._id;
    }

    const job = await JobRequirement.findOne(filter)
      .populate({
        path: "recruiterId",
        select: "name email workEmail recruiterWorkEmail",
      })
      .lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    const recruiter =
      job.recruiterId &&
      typeof job.recruiterId === "object"
        ? job.recruiterId
        : {};

    const submissionFilter = {
      jobId: job._id,
    };

    if (!isAdmin) {
      submissionFilter.recruiterId = req.recruiter._id;
    }

    const submissionCount = await Submission.countDocuments(
      submissionFilter
    );

    return res.json({
      success: true,
      job: {
        ...job,
        recruiterId: recruiter._id || job.recruiterId || null,
        recruiterName: recruiter.name || job.recruiterName || "",
        recruiterEmail:
          recruiter.workEmail ||
          recruiter.recruiterWorkEmail ||
          recruiter.email ||
          job.recruiterEmail ||
          job.recruiterWorkEmail ||
          job.workEmail ||
          "",
        submissionCount,
      },
    });
  } catch (error) {
    console.error("Get job error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve job.",
    });
  }
};

// UPDATE JOB - Recruiter only
exports.updateJob = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const allowedFields = [
      "jobTitle",
      "clientName",
      "vendorName",
      "location",
      "workMode",
      "employmentType",
      "experienceMin",
      "experienceMax",
      "visaType",
      "taxTerm",
      "requiredSkills",
      "jobDescription",
      "payRate",
      "rateType",
      "currency",
      "openings",
      "priority",
      "clientDeadline",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (
      updates.experienceMin !== undefined ||
      updates.experienceMax !== undefined
    ) {
      const current = await JobRequirement.findOne({
        _id: req.params.id,
        recruiterId: req.recruiter._id,
      }).lean();

      if (!current) {
        return res.status(404).json({
          success: false,
          message: "Job not found.",
        });
      }

      const min = Number(updates.experienceMin ?? current.experienceMin);
      const max = Number(updates.experienceMax ?? current.experienceMax);

      if (
        !Number.isFinite(min) ||
        !Number.isFinite(max) ||
        min < 0 ||
        max < min
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid experience range.",
        });
      }

      updates.experienceMin = min;
      updates.experienceMax = max;
    }

    const job = await JobRequirement.findOneAndUpdate(
      {
        _id: req.params.id,
        recruiterId: req.recruiter._id,
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.json({
      success: true,
      message: "Job updated successfully.",
      job,
    });
  } catch (error) {
    console.error("Update job error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update job.",
    });
  }
};

// UPDATE JOB STATUS - Recruiter only
exports.updateJobStatus = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const allowed = ["Active", "On Hold", "Closed"];
    const { status } = req.body;

    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job status.",
      });
    }

    const job = await JobRequirement.findOneAndUpdate(
      {
        _id: req.params.id,
        recruiterId: req.recruiter._id,
      },
      { $set: { status } },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.json({
      success: true,
      message: "Job status updated.",
      job,
    });
  } catch (error) {
    console.error("Update job status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update job status.",
    });
  }
};

// DELETE JOB
// Admin can delete any job
// Recruiter can delete own job only
// Jobs with submissions cannot be deleted
exports.deleteJob = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const isAdmin = isAdminUser(req);

    const filter = {
      _id: req.params.id,
    };

    if (!isAdmin) {
      if (!req.recruiter) {
        return res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
      }

      filter.recruiterId = req.recruiter._id;
    }

    const job = await JobRequirement.findOne(filter);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found or you are not authorized to delete it.",
      });
    }

    const submissionCount = await Submission.countDocuments({
      jobId: job._id,
    });

    if (submissionCount > 0) {
      return res.status(409).json({
        success: false,
        message: "This job has submissions. Close it instead of deleting it.",
      });
    }

    await job.deleteOne();

    return res.json({
      success: true,
      message: isAdmin
        ? "Job deleted successfully by admin."
        : "Job deleted successfully.",
    });
  } catch (error) {
    console.error("Delete job error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete job.",
    });
  }
};

// GET PUBLIC JOBS - No login required
exports.getPublicJobs = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);

    const filter = {
      status: "Active",
      vendorVisible: true,
    };

    if (req.query.workMode && req.query.workMode !== "All") {
      filter.workMode = req.query.workMode;
    }

    if (
      req.query.employmentType &&
      req.query.employmentType !== "All"
    ) {
      filter.employmentType = req.query.employmentType;
    }

    if (req.query.search?.trim()) {
      const search = req.query.search.trim().slice(0, 100);
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { jobTitle: { $regex: safeSearch, $options: "i" } },
        { clientName: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
        { requiredSkills: { $regex: safeSearch, $options: "i" } },
      ];
    }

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

    const formattedJobs = jobs.map((job) => {
      const recruiter =
        job.recruiterId &&
        typeof job.recruiterId === "object"
          ? job.recruiterId
          : {};

      const officialEmail = String(
        recruiter._id
          ? (
              recruiter.workEmail ||
              recruiter.recruiterWorkEmail ||
              job.recruiterEmail ||
              job.recruiterWorkEmail ||
              job.workEmail ||
              ""
            )
          : (
              job.recruiterEmail ||
              job.recruiterWorkEmail ||
              job.workEmail ||
              ""
            )
      )
        .trim()
        .toLowerCase();

      return {
        ...job,
        recruiterId: recruiter._id || null,
        recruiterName: recruiter.name || job.recruiterName || "",
        recruiterEmail: officialEmail,
        recruiterWorkEmail: officialEmail,
        workEmail: officialEmail,
      };
    });

    return res.json({
      success: true,
      jobs: formattedJobs,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get public jobs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve jobs.",
    });
  }
};
