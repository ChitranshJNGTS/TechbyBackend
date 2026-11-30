
const mongoose = require("mongoose");
const JobRequirement = require("../models/JobRequirement");

const formatJob = (job) => {
  const data = job.toObject ? job.toObject() : job;

  const experience =
    data.experienceMin || data.experienceMax
      ? `${data.experienceMin || 0}-${data.experienceMax || 0} Years`
      : "";

  const rate =
    data.payRate !== null && data.payRate !== undefined
      ? `${data.currency || "USD"} ${data.payRate} / ${data.rateType || "Hourly"}`
      : "";

  return {
    _id: data._id,
    title: data.jobTitle,
    jobTitle: data.jobTitle,

    clientName: data.clientName || "",
    client: data.clientName || "",

    workEmail: data.recruiterEmail || "",
    recruiterWorkEmail: data.recruiterEmail || "",

    recruiterName: data.recruiterName || "",

    location: data.location || "",
    workMode: data.workMode || "Onsite",
    employmentType: data.employmentType || "Contract",

    rate,
    payRate: data.payRate,
    currency: data.currency || "USD",
    rateType: data.rateType || "Hourly",

    skills: data.requiredSkills || [],
    requiredSkills: data.requiredSkills || [],

    description: data.jobDescription || "",
    jobDescription: data.jobDescription || "",

    experience,
    experienceRequired: experience,

    responsibilities: data.responsibilities || [],
    qualifications: data.qualifications || [],
    requirements: data.requirements || [],
    benefits: data.benefits || [],

    openings: data.openings || 1,
    jobType: data.jobType || "",
    industry: data.industry || "",
    category: data.category || "",

    status: data.status || "Active",
    vendorVisible: data.vendorVisible !== false,

    postedAt: data.createdAt,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
};

// CREATE INDEPENDENT JOB
exports.createPublicJob = async (req, res) => {
  try {
    const {
      jobTitle,
      title,
      clientName,
      client,
      recruiterName,
      recruiterEmail,
      recruiterWorkEmail,
      workEmail,
      vendorName,
      location,
      workMode,
      employmentType,
      experienceMin,
      experienceMax,
      requiredSkills,
      skills,
      jobDescription,
      description,
      responsibilities,
      qualifications,
      requirements,
      benefits,
      payRate,
      rateType,
      currency,
      openings,
      jobType,
      industry,
      category,
      priority,
      clientDeadline,
      vendorVisible,
      status,
    } = req.body;

    const finalTitle = (jobTitle || title || "").trim();
    const finalLocation = (location || "").trim();
    const finalDescription = (jobDescription || description || "").trim();

    if (!finalTitle || !finalLocation || !finalDescription) {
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
        message: "Invalid experience range.",
      });
    }

    const finalRate =
      payRate === "" || payRate === null || payRate === undefined
        ? null
        : Number(payRate);

    if (
      finalRate !== null &&
      (!Number.isFinite(finalRate) || finalRate < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid pay rate.",
      });
    }

    const finalOpenings = Number(openings ?? 1);

    if (!Number.isInteger(finalOpenings) || finalOpenings < 1) {
      return res.status(400).json({
        success: false,
        message: "Openings must be at least 1.",
      });
    }

    const allowedModes = ["Remote", "Hybrid", "Onsite"];
    const allowedEmploymentTypes = [
      "Contract",
      "Full-time",
      "Part-time",
      "Contract-to-Hire",
    ];
    const allowedRateTypes = ["Hourly", "Annual", "Monthly"];
    const allowedStatuses = ["Active", "On Hold", "Closed"];
    const allowedPriorities = ["Low", "Medium", "High", "Urgent"];

    const finalWorkMode = workMode || "Onsite";
    const finalEmploymentType = employmentType || "Contract";
    const finalRateType = rateType || "Hourly";
    const finalStatus = status || "Active";
    const finalPriority = priority || "Medium";

    if (!allowedModes.includes(finalWorkMode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work mode.",
      });
    }

    if (!allowedEmploymentTypes.includes(finalEmploymentType)) {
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

    if (!allowedStatuses.includes(finalStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job status.",
      });
    }

    if (!allowedPriorities.includes(finalPriority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority.",
      });
    }

    const finalRecruiterEmail = (
      recruiterEmail ||
      recruiterWorkEmail ||
      workEmail ||
      ""
    ).trim().toLowerCase();

    const job = await JobRequirement.create({
      // No recruiter login is required.
      recruiterId: null,

      recruiterName: recruiterName || "",
      recruiterEmail: finalRecruiterEmail,

      jobTitle: finalTitle,
      clientName: clientName || client || "",
      vendorName: vendorName || "",

      location: finalLocation,
      workMode: finalWorkMode,
      employmentType: finalEmploymentType,

      experienceMin: minExp,
      experienceMax: maxExp,

      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills
        : Array.isArray(skills)
        ? skills
        : [],

      jobDescription: finalDescription,

      responsibilities: Array.isArray(responsibilities)
        ? responsibilities
        : [],

      qualifications: Array.isArray(qualifications)
        ? qualifications
        : [],

      requirements: Array.isArray(requirements)
        ? requirements
        : [],

      benefits: Array.isArray(benefits)
        ? benefits
        : [],

      payRate: finalRate,
      rateType: finalRateType,
      currency: currency || "USD",
      openings: finalOpenings,

      jobType: jobType || "",
      industry: industry || "",
      category: category || "",

      priority: finalPriority,
      status: finalStatus,
      vendorVisible: vendorVisible !== false,

      clientDeadline: clientDeadline || null,
    });

    return res.status(201).json({
      success: true,
      message: "Job requirement created successfully.",
      job: formatJob(job),
    });
  } catch (error) {
    console.error("Create independent job error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create job requirement.",
    });
  }
};

// GET PUBLIC JOBS
exports.getPublicJobs = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const filter = {
      status: "Active",
      vendorVisible: true,
    };

    if (req.query.search?.trim()) {
      const search = req.query.search.trim().slice(0, 100);

      filter.$or = [
        { jobTitle: { $regex: search, $options: "i" } },
        { clientName: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
        { requiredSkills: { $regex: search, $options: "i" } },
      ];
    }

    const [jobs, total] = await Promise.all([
      JobRequirement.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      JobRequirement.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      jobs: jobs.map(formatJob),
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

// GET SINGLE PUBLIC JOB
exports.getPublicJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const job = await JobRequirement.findOne({
      _id: req.params.id,
      status: "Active",
      vendorVisible: true,
    }).lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.json({
      success: true,
      job: formatJob(job),
    });
  } catch (error) {
    console.error("Get public job error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve job.",
    });
  }
};
