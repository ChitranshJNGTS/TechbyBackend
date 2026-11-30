// const Submission = require("../models/Submission");
// const JobRequirement = require("../models/JobRequirement");
// const Recruiter = require("../models/Recruiter");

// // Normalize recruiter names.
// const normalizeName = (value = "") =>
//   String(value).trim().replace(/\s+/g, " ").toLowerCase();

// // Escape special regex characters.
// const escapeRegex = (value = "") =>
//   String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// // Get recruiter name.
// const getRecruiterName = (recruiter) => {
//   if (!recruiter) return "";

//   return (
//     recruiter.name ||
//     recruiter.fullName ||
//     recruiter.displayName ||
//     [recruiter.firstName, recruiter.lastName]
//       .filter(Boolean)
//       .join(" ")
//   );
// };

// // Format job rate.
// const formatRate = (job) => {
//   if (job.payRate === null || job.payRate === undefined) {
//     return "Contact recruiter";
//   }

//   const currency = job.currency || "USD";
//   const rate = Number(job.payRate).toLocaleString("en-US");
//   const rateType = job.rateType || "Hourly";

//   return `${currency} ${rate} / ${rateType}`;
// };

// // Safely return only vendor-approved history.

// const getSafeHistory = (history = []) => {
//   return history.map((entry) => ({
//     status: entry.status || "Updated",
//     previousStatus: entry.previousStatus || "",
//     date: entry.changedAt || null,
//     note:
//       entry.vendorNote?.trim() ||
//       "Status updated. No additional information shared.",
//   }));
// };


// // POST /api/vendor-tracker/search
// exports.searchVendorSubmissions = async (req, res) => {
//   try {
//     const originalRecruiterName = String(
//       req.body.recruiterName || ""
//     )
//       .trim()
//       .replace(/\s+/g, " ");

//     const recruiterName = normalizeName(originalRecruiterName);

//     const vendorEmail = String(req.body.vendorEmail || "")
//       .trim()
//       .toLowerCase();

//     // Validate recruiter name.
//     if (!recruiterName || recruiterName.length > 150) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide a valid recruiter name.",
//       });
//     }

//     // Validate vendor email.
//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

//     if (!vendorEmail || !emailRegex.test(vendorEmail)) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide a valid vendor email address.",
//       });
//     }

//     // Find recruiter.
//     const exactName = new RegExp(
//       `^${escapeRegex(originalRecruiterName)}$`,
//       "i"
//     );

//     const recruiters = await Recruiter.find({
//       $or: [
//         { name: exactName },
//         { fullName: exactName },
//         { displayName: exactName },
//         {
//           $expr: {
//             $eq: [
//               {
//                 $toLower: {
//                   $trim: {
//                     input: {
//                       $concat: [
//                         { $ifNull: ["$firstName", ""] },
//                         " ",
//                         { $ifNull: ["$lastName", ""] },
//                       ],
//                     },
//                   },
//                 },
//               },
//               recruiterName,
//             ],
//           },
//         },
//       ],
//     })
//       .select("name fullName displayName firstName lastName")
//       .lean();

//     const matchingRecruiters = recruiters.filter(
//       (recruiter) =>
//         normalizeName(getRecruiterName(recruiter)) === recruiterName
//     );

//     if (matchingRecruiters.length > 1) {
//       return res.status(409).json({
//         success: false,
//         message:
//           "Multiple recruiters have this name. Please contact TechBy support.",
//       });
//     }

//     if (matchingRecruiters.length === 0) {
//       return res.status(200).json({
//         success: true,
//         recruiterFound: false,
//         submissions: [],
//         jobs: [],
//         message: "No recruiter found with this name.",
//       });
//     }

//     const matchedRecruiter = matchingRecruiters[0];

//     // =========================================
//     // 1. FETCH PUBLIC JOBS
//     // =========================================

//     const jobs = await JobRequirement.find({
//       recruiterId: matchedRecruiter._id,
//       status: "Active",
//       vendorVisible: true,
//     })
//       .select("-__v")
//       .sort({ createdAt: -1 })
//       .lean();

//     const safeJobs = jobs.map((job) => ({
//       _id: job._id,

//       // Basic job details
//       title: job.jobTitle || job.title || "Untitled Position",
//       jobTitle: job.jobTitle || job.title || "Untitled Position",

//       clientName: job.clientName || "",
//       client: job.clientName || "",

//       location: job.location || "",
//       workMode: job.workMode || "",
//       employmentType: job.employmentType || "",

//       // Compensation
//       rate: formatRate(job),
//       payRate: job.payRate ?? null,
//       currency: job.currency || "USD",
//       rateType: job.rateType || "Hourly",

//       // Job requirements
//       skills: job.requiredSkills || job.skills || [],
//       requiredSkills: job.requiredSkills || job.skills || [],

//       description:
//         job.jobDescription || job.description || "",

//       jobDescription:
//         job.jobDescription || job.description || "",

//       // Additional job information
//       experience: job.experience || job.experienceRequired || "",
//       experienceRequired:
//         job.experienceRequired || job.experience || "",

//       responsibilities: job.responsibilities || [],
//       qualifications: job.qualifications || [],
//       requirements: job.requirements || [],
//       benefits: job.benefits || [],

//       openings: job.openings ?? null,
//       jobType: job.jobType || "",
//       industry: job.industry || "",
//       category: job.category || "",

//       // Dates and visibility
//       status: job.status,
//       vendorVisible: job.vendorVisible,
//       postedAt: job.createdAt,
//       createdAt: job.createdAt,
//       updatedAt: job.updatedAt,
//     }));

//     // =========================================
//     // 2. FETCH VENDOR SUBMISSIONS
//     // =========================================

//     const submissions = await Submission.find({
//       recruiterId: matchedRecruiter._id,
//       vendorEmail: {
//         $regex: `^${escapeRegex(vendorEmail)}$`,
//         $options: "i",
//       },
//     })
//       .select(
//         [
//           "vendorName",
//           "vendorEmail",
//           "candidateId",
//           "jobId",
//           "status",
//           "submittedAt",
//           "updatedAt",
//           "createdAt",
//           "vendorFeedback",
//           "statusHistory.status",
//           "statusHistory.previousStatus",
//           "statusHistory.vendorNote",
//           "statusHistory.changedAt",
//         ].join(" ")
//       )
//       .populate({
//         path: "candidateId",
//         select: "name",
//       })
//       .populate({
//         path: "jobId",
//         select: "jobTitle clientName location workMode employmentType",
//       })
//       .sort({ submittedAt: -1 })
//       .lean();

//     const safeSubmissions = submissions.map((submission) => {
//       const candidate = submission.candidateId || {};
//       const job = submission.jobId || {};

//       return {
//         _id: submission._id,

//         // Vendor details
//         vendorName: submission.vendorName || "",
//         vendorEmail: submission.vendorEmail || "",

//         // Candidate details
//         candidateName: candidate.name || "Candidate",

//         // Job details
//         jobId: job._id || submission.jobId?._id || null,
//         position: job.jobTitle || "Position not available",
//         jobTitle: job.jobTitle || "Position not available",
//         client: job.clientName || "Not specified",
//         clientName: job.clientName || "Not specified",
//         location: job.location || "",
//         workMode: job.workMode || "",
//         employmentType: job.employmentType || "",

//         // Submission status
//         status: submission.status,
//         submittedAt: submission.submittedAt,
//         updatedAt: submission.updatedAt,
//         createdAt: submission.createdAt,

//         // Vendor-approved feedback only
//         publicFeedback: submission.vendorFeedback || "",
//         vendorFeedback: submission.vendorFeedback || "",

//         // Vendor-approved history only
//         statusHistory: getSafeHistory(
//           submission.statusHistory
//         ),
//       };
//     });

//     // =========================================
//     // 3. RESPONSE
//     // =========================================

//     return res.status(200).json({
//       success: true,
//       recruiterFound: true,
//       recruiterName: getRecruiterName(matchedRecruiter),

//       totalJobs: safeJobs.length,
//       totalSubmissions: safeSubmissions.length,

//       jobs: safeJobs,
//       submissions: safeSubmissions,

//       trackingEnabled: true,
//     });
//   } catch (error) {
//     console.error("Vendor Tracker search error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Unable to retrieve vendor tracking records.",
//     });
//   }
// };





























const Submission = require("../models/Submission");
const JobRequirement = require("../models/JobRequirement");
const Recruiter = require("../models/Recruiter");

// =========================================
// HELPERS
// =========================================

// Normalize recruiter names.
const normalizeName = (value = "") =>
  String(value).trim().replace(/\s+/g, " ").toLowerCase();

// Escape special regex characters.
const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get recruiter name.
const getRecruiterName = (recruiter) => {
  if (!recruiter) return "";

  return (
    recruiter.name ||
    recruiter.fullName ||
    recruiter.displayName ||
    [recruiter.firstName, recruiter.lastName]
      .filter(Boolean)
      .join(" ")
  );
};

// Format job rate.
const formatRate = (job) => {
  if (job.payRate === null || job.payRate === undefined) {
    return "Contact recruiter";
  }

  const currency = job.currency || "USD";
  const rate = Number(job.payRate).toLocaleString("en-US");
  const rateType = job.rateType || "Hourly";

  return `${currency} ${rate} / ${rateType}`;
};

// Safely return vendor-visible status history.
const getSafeHistory = (history = []) => {
  if (!Array.isArray(history)) return [];

  return history.map((entry) => ({
    status: entry.status || "Updated",
    previousStatus: entry.previousStatus || "",
    date: entry.changedAt || null,
    note: entry.note?.trim() || "No note available.",
  }));
};

// =========================================
// POST /api/vendor-tracker/search
// =========================================

exports.searchVendorSubmissions = async (req, res) => {
  try {
    const originalRecruiterName = String(
      req.body.recruiterName || ""
    )
      .trim()
      .replace(/\s+/g, " ");

    const recruiterName = normalizeName(originalRecruiterName);

    const vendorEmail = String(req.body.vendorEmail || "")
      .trim()
      .toLowerCase();

    // =========================================
    // VALIDATION
    // =========================================

    if (!recruiterName || recruiterName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid recruiter name.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!vendorEmail || !emailRegex.test(vendorEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid vendor email address.",
      });
    }

    // =========================================
    // FIND RECRUITER
    // =========================================

    const exactName = new RegExp(
      `^${escapeRegex(originalRecruiterName)}$`,
      "i"
    );

    const recruiters = await Recruiter.find({
      $or: [
        { name: exactName },
        { fullName: exactName },
        { displayName: exactName },
        {
          $expr: {
            $eq: [
              {
                $toLower: {
                  $trim: {
                    input: {
                      $concat: [
                        { $ifNull: ["$firstName", ""] },
                        " ",
                        { $ifNull: ["$lastName", ""] },
                      ],
                    },
                  },
                },
              },
              recruiterName,
            ],
          },
        },
      ],
    })
      .select(
        "_id name fullName displayName firstName lastName workEmail"
      )
      .lean();

    const matchingRecruiters = recruiters.filter(
      (recruiter) =>
        normalizeName(getRecruiterName(recruiter)) === recruiterName
    );

    if (matchingRecruiters.length > 1) {
      return res.status(409).json({
        success: false,
        message:
          "Multiple recruiters have this name. Please contact TechBy support.",
      });
    }

    if (matchingRecruiters.length === 0) {
      return res.status(200).json({
        success: true,
        recruiterFound: false,
        recruiterWorkEmail: "",
        submissions: [],
        jobs: [],
        message: "No recruiter found with this name.",
      });
    }

    const matchedRecruiter = matchingRecruiters[0];

    // Only the official work email is exposed.
    const recruiterWorkEmail = String(
      matchedRecruiter.workEmail || ""
    )
      .trim()
      .toLowerCase();

    // =========================================
    // 1. FETCH PUBLIC JOBS
    // =========================================

    const jobs = await JobRequirement.find({
      recruiterId: matchedRecruiter._id,
      status: "Active",
      vendorVisible: true,
    })
      .select("-__v")
      .sort({ createdAt: -1 })
      .lean();

    const safeJobs = jobs.map((job) => ({
      _id: job._id,

      // Basic job details
      title: job.jobTitle || job.title || "Untitled Position",
      jobTitle: job.jobTitle || job.title || "Untitled Position",

      clientName: job.clientName || "",
      client: job.clientName || "",

      // Recruiter's official work email
      workEmail: recruiterWorkEmail,
      recruiterWorkEmail: recruiterWorkEmail,

      // Location and employment
      location: job.location || "",
      workMode: job.workMode || "",
      employmentType: job.employmentType || "",

      // Compensation
      rate: formatRate(job),
      payRate: job.payRate ?? null,
      currency: job.currency || "USD",
      rateType: job.rateType || "Hourly",

      // Job requirements
      skills: job.requiredSkills || job.skills || [],
      requiredSkills: job.requiredSkills || job.skills || [],

      description:
        job.jobDescription || job.description || "",

      jobDescription:
        job.jobDescription || job.description || "",

      // Additional job information
      experience: job.experience || job.experienceRequired || "",

      experienceRequired:
        job.experienceRequired || job.experience || "",

      responsibilities: job.responsibilities || [],
      qualifications: job.qualifications || [],
      requirements: job.requirements || [],
      benefits: job.benefits || [],

      openings: job.openings ?? null,
      jobType: job.jobType || "",
      industry: job.industry || "",
      category: job.category || "",

      // Dates and visibility
      status: job.status,
      vendorVisible: job.vendorVisible,
      postedAt: job.createdAt,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
    }));

    // =========================================
    // 2. FETCH VENDOR SUBMISSIONS
    // =========================================

    const submissions = await Submission.find({
      recruiterId: matchedRecruiter._id,
      vendorEmail: {
        $regex: `^${escapeRegex(vendorEmail)}$`,
        $options: "i",
      },
    })
      .select(
        [
          "vendorName",
          "vendorEmail",
          "candidateId",
          "jobId",
          "status",
          "submittedAt",
          "updatedAt",
          "createdAt",
          "vendorFeedback",
          "statusHistory.status",
          "statusHistory.previousStatus",
          "statusHistory.note",
          "statusHistory.changedAt",
        ].join(" ")
      )
      .populate({
        path: "candidateId",
        select: "name",
      })
      .populate({
        path: "jobId",
        select:
          "jobTitle clientName location workMode employmentType",
      })
      .sort({ submittedAt: -1 })
      .lean();

    const safeSubmissions = submissions.map((submission) => {
      const candidate = submission.candidateId || {};
      const job = submission.jobId || {};

      return {
        _id: submission._id,

        // Vendor details
        vendorName: submission.vendorName || "",
        vendorEmail: submission.vendorEmail || "",

        // Candidate details
        candidateName: candidate.name || "Candidate",

        // Job details
        jobId: job._id || null,
        position: job.jobTitle || "Position not available",
        jobTitle: job.jobTitle || "Position not available",
        client: job.clientName || "Not specified",
        clientName: job.clientName || "Not specified",
        location: job.location || "",
        workMode: job.workMode || "",
        employmentType: job.employmentType || "",

        // Submission status
        status: submission.status,
        submittedAt: submission.submittedAt,
        updatedAt: submission.updatedAt,
        createdAt: submission.createdAt,

        // Vendor-approved feedback only
        publicFeedback: submission.vendorFeedback || "",
        vendorFeedback: submission.vendorFeedback || "",

        // Vendor-visible status history
        statusHistory: getSafeHistory(
          submission.statusHistory || []
        ),
      };
    });

    // =========================================
    // 3. RESPONSE
    // =========================================

    return res.status(200).json({
      success: true,
      recruiterFound: true,

      recruiterName: getRecruiterName(matchedRecruiter),

      // Official recruiter contact email
      recruiterWorkEmail: recruiterWorkEmail,

      totalJobs: safeJobs.length,
      totalSubmissions: safeSubmissions.length,

      jobs: safeJobs,
      submissions: safeSubmissions,

      trackingEnabled: true,
    });
  } catch (error) {
    console.error("Vendor Tracker search error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve vendor tracking records.",
    });
  }
};
