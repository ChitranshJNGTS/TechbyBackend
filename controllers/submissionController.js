
// const mongoose = require("mongoose");
// const Submission = require("../models/Submission");
// const Candidate = require("../models/Candidate");
// const JobRequirement = require("../models/JobRequirement");

// const validId = (id) => mongoose.isValidObjectId(id);

// const STATUSES = [
//   "Submitted",
//   "Under Review",
//   "Submitted to Client",
//   "Interview Scheduled",
//   "Selected",
//   "Rejected",
//   "Backup",
// ];

// const getPagination = (query) => {
//   const page = Math.max(1, parseInt(query.page, 10) || 1);
//   const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
//   return { page, limit, skip: (page - 1) * limit };
// };

// // CREATE SUBMISSION
// exports.createSubmission = async (req, res) => {
//   try {
//     const { candidateId, jobId, vendorName, vendorEmail, recruiterNotes } =
//       req.body;

//     if (!validId(candidateId) || !validId(jobId)) {
//       return res.status(400).json({
//         success: false,
//         message: "Valid candidate and job IDs are required.",
//       });
//     }

//     const recruiterId = req.recruiter._id;

//     const [candidate, job] = await Promise.all([
//       Candidate.findOne({ _id: candidateId, recruiterId }),
//       JobRequirement.findOne({ _id: jobId, recruiterId }),
//     ]);

//     if (!candidate) {
//       return res.status(404).json({
//         success: false,
//         message: "Candidate not found in your database.",
//       });
//     }

//     if (!job) {
//       return res.status(404).json({
//         success: false,
//         message: "Job requirement not found.",
//       });
//     }

//     if (job.status !== "Active") {
//       return res.status(400).json({
//         success: false,
//         message: "You can only submit candidates to active jobs.",
//       });
//     }

//     const submission = await Submission.create({
//       recruiterId,
//       candidateId,
//       jobId,
//       vendorName: vendorName || candidate.vendorName || "",
//       vendorEmail: vendorEmail || candidate.vendorEmail || "",
//       recruiterNotes: recruiterNotes || "",
//       status: "Submitted",
//       statusHistory: [
//         {
//           status: "Submitted",
//           previousStatus: "",
//           note: "Candidate submitted against job requirement.",
//           changedBy: recruiterId,
//         },
//       ],
//     });

//     await Candidate.updateOne(
//       { _id: candidateId, recruiterId },
//       { $set: { status: "Submitted" } }
//     );

//     return res.status(201).json({
//       success: true,
//       message: "Candidate submitted successfully.",
//       submission,
//     });
//   } catch (error) {
//     if (error.code === 11000) {
//       return res.status(409).json({
//         success: false,
//         message: "This candidate has already been submitted for this job.",
//       });
//     }

//     console.error("Create submission error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Unable to create candidate submission.",
//     });
//   }
// };

// // GET ALL SUBMISSIONS
// exports.getSubmissions = async (req, res) => {
//   try {
//     const { page, limit, skip } = getPagination(req.query);
//     const filter = { recruiterId: req.recruiter._id };

//     if (req.query.status && req.query.status !== "All") {
//       filter.status = req.query.status;
//     }

//     if (req.query.jobId) {
//       if (!validId(req.query.jobId)) {
//         return res.status(400).json({ success: false, message: "Invalid job ID." });
//       }
//       filter.jobId = req.query.jobId;
//     }

//     if (req.query.candidateId) {
//       if (!validId(req.query.candidateId)) {
//         return res.status(400).json({
//           success: false,
//           message: "Invalid candidate ID.",
//         });
//       }
//       filter.candidateId = req.query.candidateId;
//     }

//     const [submissions, total] = await Promise.all([
//       Submission.find(filter)
//         .populate("candidateId", "name email phone currentRole experience skills location visaStatus resumeUrl linkedinUrl")
//         .populate("jobId", "jobTitle clientName location workMode employmentType status")
//         .sort({ createdAt: -1 })
//         .skip(skip)
//         .limit(limit)
//         .lean(),
//       Submission.countDocuments(filter),
//     ]);

//     return res.json({
//       success: true,
//       submissions,
//       pagination: {
//         total,
//         page,
//         limit,
//         pages: Math.ceil(total / limit),
//       },
//     });
//   } catch (error) {
//     console.error("Get submissions error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Unable to retrieve submissions.",
//     });
//   }
// };

// // GET SINGLE SUBMISSION
// exports.getSubmission = async (req, res) => {
//   try {
//     if (!validId(req.params.id)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid submission ID.",
//       });
//     }

//     const submission = await Submission.findOne({
//       _id: req.params.id,
//       recruiterId: req.recruiter._id,
//     })
//       .populate("candidateId")
//       .populate("jobId")
//       .populate("statusHistory.changedBy", "name email")
//       .lean();

//     if (!submission) {
//       return res.status(404).json({
//         success: false,
//         message: "Submission not found.",
//       });
//     }

//     return res.json({ success: true, submission });
//   } catch (error) {
//     console.error("Get submission error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Unable to retrieve submission.",
//     });
//   }
// };

// // UPDATE SUBMISSION STATUS
// exports.updateSubmissionStatus = async (req, res) => {
//   try {
//     const { status, note } = req.body;

//     if (!validId(req.params.id)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid submission ID.",
//       });
//     }

//     if (!STATUSES.includes(status)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid submission status.",
//       });
//     }

//     const recruiterId = req.recruiter._id;

//     const submission = await Submission.findOne({
//       _id: req.params.id,
//       recruiterId,
//     });

//     if (!submission) {
//       return res.status(404).json({
//         success: false,
//         message: "Submission not found.",
//       });
//     }

//     const previousStatus = submission.status;

//     if (previousStatus === status) {
//       return res.json({
//         success: true,
//         message: "Submission already has this status.",
//         submission,
//       });
//     }

//     submission.status = status;
//     submission.statusHistory.push({
//       status,
//       previousStatus,
//       note: typeof note === "string" ? note.trim() : "",
//       changedBy: recruiterId,
//       changedAt: new Date(),
//     });

//     await submission.save();

//     // Update candidate status based on its overall submissions.
//     const candidateSubmissions = await Submission.find({
//       recruiterId,
//       candidateId: submission.candidateId,
//     }).select("status");

//     const statuses = candidateSubmissions.map((item) => item.status);

//     let candidateStatus = "Available";

//     if (statuses.includes("Selected")) {
//       candidateStatus = "Placed";
//     } else if (statuses.includes("Interview Scheduled")) {
//       candidateStatus = "Interviewing";
//     } else if (statuses.includes("Submitted") ||
//                statuses.includes("Under Review") ||
//                statuses.includes("Submitted to Client") ||
//                statuses.includes("Backup")) {
//       candidateStatus = "Submitted";
//     }

//     await Candidate.updateOne(
//       { _id: submission.candidateId, recruiterId },
//       { $set: { status: candidateStatus } }
//     );

//     return res.json({
//       success: true,
//       message: "Submission status updated successfully.",
//       submission,
//     });
//   } catch (error) {
//     console.error("Update submission status error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Unable to update submission status.",
//     });
//   }
// };

// // UPDATE FEEDBACK AND RECRUITER NOTES
// exports.updateSubmissionFeedback = async (req, res) => {
//   try {
//     if (!validId(req.params.id)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid submission ID.",
//       });
//     }

//     const updates = {};

//     if (typeof req.body.feedback === "string") {
//       updates.feedback = req.body.feedback.trim();
//     }

//     if (typeof req.body.recruiterNotes === "string") {
//       updates.recruiterNotes = req.body.recruiterNotes.trim();
//     }

//     const submission = await Submission.findOneAndUpdate(
//       { _id: req.params.id, recruiterId: req.recruiter._id },
//       { $set: updates },
//       { new: true, runValidators: true }
//     );

//     if (!submission) {
//       return res.status(404).json({
//         success: false,
//         message: "Submission not found.",
//       });
//     }

//     return res.json({
//       success: true,
//       message: "Submission details updated.",
//       submission,
//     });
//   } catch (error) {
//     console.error("Update submission feedback error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Unable to update submission details.",
//     });
//   }
// };

// // GET STATUS HISTORY
// exports.getSubmissionHistory = async (req, res) => {
//   try {
//     if (!validId(req.params.id)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid submission ID.",
//       });
//     }

//     const submission = await Submission.findOne({
//       _id: req.params.id,
//       recruiterId: req.recruiter._id,
//     })
//       .select("status statusHistory")
//       .populate("statusHistory.changedBy", "name email")
//       .lean();

//     if (!submission) {
//       return res.status(404).json({
//         success: false,
//         message: "Submission not found.",
//       });
//     }

//     return res.json({
//       success: true,
//       currentStatus: submission.status,
//       history: submission.statusHistory,
//     });
//   } catch (error) {
//     console.error("Get submission history error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Unable to retrieve submission history.",
//     });
//   }
// };


const mongoose = require("mongoose");

const Submission = require("../models/Submission");
const Candidate = require("../models/Candidate");
const JobRequirement = require("../models/JobRequirement");

const validId = (id) => mongoose.isValidObjectId(id);

const STATUSES = [
  "Submitted",
  "Under Review",
  "Submitted to Client",
  "Interview Scheduled",
  "Selected",
  "Rejected",
  "Backup",
];

const CANDIDATE_SOURCES = [
  "Self Sourced",
  "Vendor",
  "Referral",
  "Other",
];

const VISA_STATUSES = [
  "US Citizen",
  "Green Card",
  "H1B",
  "H4 EAD",
  "L2 EAD",
  "OPT",
  "CPT",
  "Other",
  "Not Specified",
];

const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const getRecruiterId = (req) => req.recruiter?._id;

const normalizeSkills = (skills) => {
  if (Array.isArray(skills)) {
    return skills.map((skill) => String(skill).trim()).filter(Boolean);
  }

  if (typeof skills === "string") {
    return skills.split(",").map((skill) => skill.trim()).filter(Boolean);
  }

  return [];
};

const populateSubmission = (query) =>
  query
    .populate(
      "candidateId",
      "name email phone currentRole currentCompany experience skills location visaStatus resumeUrl linkedinUrl source vendorName vendorEmail availability status"
    )
    .populate(
      "jobId",
      "jobTitle clientName vendorName location workMode employmentType status requiredSkills payRate rateType currency"
    );

// CREATE SUBMISSION
// Accepts either:
// 1. Existing candidateId + jobId (old workflow)
// 2. jobId + candidate object (new workflow)
exports.createSubmission = async (req, res) => {
  let newlyCreatedCandidateId = null;

  try {
    const recruiterId = getRecruiterId(req);

    if (!recruiterId) {
      return res.status(401).json({
        success: false,
        message: "Recruiter authentication required.",
      });
    }

    const {
      candidateId,
      jobId,
      candidate,
      vendorName = "",
      vendorEmail = "",
      recruiterNotes = "",
    } = req.body;

    if (!validId(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid job requirement.",
      });
    }

    const job = await JobRequirement.findOne({
      _id: jobId,
      recruiterId,
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job requirement not found in your account.",
      });
    }

    if (job.status !== "Active") {
      return res.status(400).json({
        success: false,
        message: "You can only submit candidates to active jobs.",
      });
    }

    let candidateRecord = null;

    // OLD WORKFLOW: use an existing candidate ID.
    if (candidateId) {
      if (!validId(candidateId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid candidate ID.",
        });
      }

      candidateRecord = await Candidate.findOne({
        _id: candidateId,
        recruiterId,
      });

      if (!candidateRecord) {
        return res.status(404).json({
          success: false,
          message: "Candidate not found in your database.",
        });
      }
    } else {
      // NEW WORKFLOW: create or reuse a candidate from submitted details.
      if (!candidate || typeof candidate !== "object") {
        return res.status(400).json({
          success: false,
          message: "Candidate details are required.",
        });
      }

      const name = String(candidate.name || "").trim();
      const email = String(candidate.email || "").trim().toLowerCase();
      const phone = String(candidate.phone || "").trim();

      if (!name) {
        return res.status(400).json({
          success: false,
          message: "Candidate name is required.",
        });
      }

      if (!email && !phone) {
        return res.status(400).json({
          success: false,
          message: "Please provide a candidate email or phone number.",
        });
      }

      // Find an existing candidate belonging to this recruiter.
      const existingConditions = [];

      if (email) existingConditions.push({ email });
      if (phone) existingConditions.push({ phone });

      candidateRecord = await Candidate.findOne({
        recruiterId,
        $or: existingConditions,
      });

      const source = CANDIDATE_SOURCES.includes(candidate.source)
        ? candidate.source
        : "Self Sourced";

      const visaStatus = VISA_STATUSES.includes(candidate.visaStatus)
        ? candidate.visaStatus
        : "Not Specified";

      const experience = Number(candidate.experience || 0);

      if (!Number.isFinite(experience) || experience < 0) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid experience value.",
        });
      }

      const candidateData = {
        name,
        email,
        phone,
        currentRole: String(candidate.currentRole || "").trim(),
        currentCompany: String(candidate.currentCompany || "").trim(),
        experience,
        skills: normalizeSkills(candidate.skills),
        location: String(candidate.location || "").trim(),
        visaStatus,
        linkedinUrl: String(candidate.linkedinUrl || "").trim(),
        resumeUrl: String(candidate.resumeUrl || "").trim(),
        source,
        vendorName: String(vendorName || candidate.vendorName || "").trim(),
        vendorEmail: String(
          vendorEmail || candidate.vendorEmail || ""
        ).trim().toLowerCase(),
        availability: ["Available", "Not Available", "On Notice", "Unknown"].includes(
          candidate.availability
        )
          ? candidate.availability
          : "Unknown",
        notes: String(candidate.notes || "").trim(),
      };

      if (candidateRecord) {
        // Update the existing recruiter-owned candidate with the latest details.
        Object.assign(candidateRecord, candidateData);
        await candidateRecord.save();
      } else {
        candidateRecord = await Candidate.create({
          recruiterId,
          ...candidateData,
          status: "Submitted",
        });

        newlyCreatedCandidateId = candidateRecord._id;
      }
    }

    // Check duplicate before creating the submission.
    const duplicate = await Submission.findOne({
      recruiterId,
      candidateId: candidateRecord._id,
      jobId,
    });

    if (duplicate) {
      if (newlyCreatedCandidateId) {
        await Candidate.deleteOne({
          _id: newlyCreatedCandidateId,
          recruiterId,
        });

        newlyCreatedCandidateId = null;
      }

      return res.status(409).json({
        success: false,
        message: "This candidate has already been submitted for this job.",
      });
    }

    const submission = await Submission.create({
      recruiterId,
      candidateId: candidateRecord._id,
      jobId,
      vendorName: String(
        vendorName || candidateRecord.vendorName || ""
      ).trim(),
      vendorEmail: String(
        vendorEmail || candidateRecord.vendorEmail || ""
      ).trim().toLowerCase(),
      recruiterNotes: String(recruiterNotes || "").trim(),
      status: "Submitted",
      submittedAt: new Date(),
      statusHistory: [
        {
          status: "Submitted",
          previousStatus: "",
          note: "Candidate submitted against job requirement.",
          changedAt: new Date(),
          changedBy: recruiterId,
        },
      ],
    });

    await Candidate.updateOne(
      {
        _id: candidateRecord._id,
        recruiterId,
      },
      {
        $set: { status: "Submitted" },
      }
    );

    const populatedSubmission = await populateSubmission(
      Submission.findOne({
        _id: submission._id,
        recruiterId,
      })
    );

    return res.status(201).json({
      success: true,
      message: "Candidate submitted successfully.",
      submission: populatedSubmission,
    });
  } catch (error) {
    // Clean up a newly created candidate if submission creation failed.
    if (newlyCreatedCandidateId) {
      await Candidate.deleteOne({
        _id: newlyCreatedCandidateId,
        recruiterId: getRecruiterId(req),
      }).catch(() => {});
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This candidate has already been submitted for this job.",
      });
    }

    console.error("Create submission error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create candidate submission.",
    });
  }
};

// GET ALL SUBMISSIONS
exports.getSubmissions = async (req, res) => {
  try {
    const recruiterId = getRecruiterId(req);

    if (!recruiterId) {
      return res.status(401).json({
        success: false,
        message: "Recruiter authentication required.",
      });
    }

    const { page, limit, skip } = getPagination(req.query);
    const filter = { recruiterId };

    if (req.query.status && req.query.status !== "All") {
      if (!STATUSES.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid submission status.",
        });
      }

      filter.status = req.query.status;
    }

    if (req.query.jobId) {
      if (!validId(req.query.jobId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid job ID.",
        });
      }

      filter.jobId = req.query.jobId;
    }

    if (req.query.candidateId) {
      if (!validId(req.query.candidateId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid candidate ID.",
        });
      }

      filter.candidateId = req.query.candidateId;
    }

    const [submissions, total] = await Promise.all([
      populateSubmission(
        Submission.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
      )
        .populate("statusHistory.changedBy", "name email")
        .lean(),

      Submission.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      submissions,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get submissions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve submissions.",
    });
  }
};

// GET SINGLE SUBMISSION
exports.getSubmission = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission ID.",
      });
    }

    const submission = await Submission.findOne({
      _id: req.params.id,
      recruiterId: getRecruiterId(req),
    })
      .populate("candidateId")
      .populate("jobId")
      .populate("statusHistory.changedBy", "name email")
      .lean();

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    return res.json({
      success: true,
      submission,
    });
  } catch (error) {
    console.error("Get submission error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve submission.",
    });
  }
};

// UPDATE SUBMISSION STATUS
exports.updateSubmissionStatus = async (req, res) => {
  try {
    const recruiterId = getRecruiterId(req);
    const { status, note = "" } = req.body;

    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission ID.",
      });
    }

    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission status.",
      });
    }

    const submission = await Submission.findOne({
      _id: req.params.id,
      recruiterId,
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    const previousStatus = submission.status;
    const cleanNote = typeof note === "string" ? note.trim() : "";

    // Allow a note to be added even when the status has not changed.
    if (previousStatus === status && !cleanNote) {
      return res.json({
        success: true,
        message: "Submission already has this status.",
        submission,
      });
    }

    submission.status = status;

    submission.statusHistory.push({
      status,
      previousStatus,
      note: cleanNote,
      changedBy: recruiterId,
      changedAt: new Date(),
    });

    await submission.save();

    const candidateSubmissions = await Submission.find({
      recruiterId,
      candidateId: submission.candidateId,
    }).select("status");

    const candidateStatuses = candidateSubmissions.map((item) => item.status);

    let candidateStatus = "Available";

    if (candidateStatuses.includes("Selected")) {
      candidateStatus = "Placed";
    } else if (candidateStatuses.includes("Interview Scheduled")) {
      candidateStatus = "Interviewing";
    } else if (
      candidateStatuses.some((item) =>
        [
          "Submitted",
          "Under Review",
          "Submitted to Client",
          "Backup",
        ].includes(item)
      )
    ) {
      candidateStatus = "Submitted";
    }

    await Candidate.updateOne(
      {
        _id: submission.candidateId,
        recruiterId,
      },
      {
        $set: { status: candidateStatus },
      }
    );

    return res.json({
      success: true,
      message: "Submission status updated successfully.",
      submission,
    });
  } catch (error) {
    console.error("Update submission status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update submission status.",
    });
  }
};

// UPDATE FEEDBACK AND RECRUITER NOTES
exports.updateSubmissionFeedback = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission ID.",
      });
    }

    const updates = {};

    if (typeof req.body.feedback === "string") {
      updates.feedback = req.body.feedback.trim();
    }

    if (typeof req.body.recruiterNotes === "string") {
      updates.recruiterNotes = req.body.recruiterNotes.trim();
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "No valid submission fields were provided.",
      });
    }

    const submission = await Submission.findOneAndUpdate(
      {
        _id: req.params.id,
        recruiterId: getRecruiterId(req),
      },
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    return res.json({
      success: true,
      message: "Submission details updated.",
      submission,
    });
  } catch (error) {
    console.error("Update submission feedback error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update submission details.",
    });
  }
};

// GET STATUS HISTORY
exports.getSubmissionHistory = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission ID.",
      });
    }

    const submission = await Submission.findOne({
      _id: req.params.id,
      recruiterId: getRecruiterId(req),
    })
      .select("status statusHistory")
      .populate("statusHistory.changedBy", "name email")
      .lean();

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    return res.json({
      success: true,
      currentStatus: submission.status,
      history: submission.statusHistory,
    });
  } catch (error) {
    console.error("Get submission history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve submission history.",
    });
  }
};
