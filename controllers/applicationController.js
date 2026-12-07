
// const nodemailer = require("nodemailer");
// const mongoose = require("mongoose");
// const JobRequirement = require("../models/JobRequirement");

// // ==========================================
// // HELPERS
// // ==========================================

// const escapeHtml = (value = "") =>
//   String(value).replace(/[&<>"']/g, (char) => {
//     const entities = {
//       "&": "&amp;",
//       "<": "&lt;",
//       ">": "&gt;",
//       '"': "&quot;",
//       "'": "&#39;",
//     };

//     return entities[char];
//   });

// const isValidEmail = (email) =>
//   /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
//     String(email || "").trim()
//   );

// // ==========================================
// // SMTP TRANSPORTER
// // ==========================================

// const transporter = nodemailer.createTransport({
//   host: process.env.SMTP_HOST,
//   port: Number(process.env.SMTP_PORT || 465),
//   secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
//   auth: {
//     user: process.env.SMTP_USER,
//     pass: process.env.SMTP_PASS,
//   },
//   connectionTimeout: 15000,
//   greetingTimeout: 15000,
//   socketTimeout: 30000,
// });

// // ==========================================
// // SUBMIT JOB APPLICATION
// // ==========================================

// const submitJobApplication = async (req, res) => {
//   try {
//     const {
//       jobId,
//       fullName,
//       openToRelocate,
//       visaStatus,
//       vendorName,
//       vendorEmail,
//     } = req.body || {};

//     // ======================================
//     // 1. NORMALIZE INPUTS
//     // ======================================

//     const cleanJobId = String(jobId || "").trim();
//     const cleanFullName = String(fullName || "").trim();
//     const cleanRelocation = String(openToRelocate || "").trim();
//     const cleanVisaStatus = String(visaStatus || "").trim();
//     const cleanVendorName = String(vendorName || "").trim();
//     const cleanVendorEmail = String(vendorEmail || "")
//       .trim()
//       .toLowerCase();

//     // ======================================
//     // 2. REQUIRED FIELD VALIDATION
//     // ======================================

//     if (
//       !cleanJobId ||
//       !cleanFullName ||
//       !cleanRelocation ||
//       !cleanVisaStatus ||
//       !cleanVendorName ||
//       !cleanVendorEmail
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please complete all required fields.",
//       });
//     }

//     // ======================================
//     // 3. JOB ID VALIDATION
//     // ======================================

//     if (!mongoose.Types.ObjectId.isValid(cleanJobId)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid job ID.",
//       });
//     }

//     // ======================================
//     // 4. CANDIDATE NAME VALIDATION
//     // ======================================

//     if (cleanFullName.length > 100) {
//       return res.status(400).json({
//         success: false,
//         message: "Candidate name cannot exceed 100 characters.",
//       });
//     }

//     // ======================================
//     // 5. RELOCATION VALIDATION
//     // ======================================

//     if (!["Yes", "No"].includes(cleanRelocation)) {
//       return res.status(400).json({
//         success: false,
//         message: "Please select a valid relocation option.",
//       });
//     }

//     // ======================================
//     // 6. VISA STATUS VALIDATION
//     // ======================================

//     const allowedVisaStatuses = [
//       "US Citizen",
//       "Green Card",
//       "H1B",
//       "H4 EAD",
//       "L2 EAD",
//       "OPT",
//       "CPT",
//       "Other",
//       "Not Specified",
//     ];

//     if (!allowedVisaStatuses.includes(cleanVisaStatus)) {
//       return res.status(400).json({
//         success: false,
//         message: "Please select a valid visa status.",
//       });
//     }

//     // ======================================
//     // 7. VENDOR VALIDATION
//     // ======================================

//     if (
//       cleanVendorName.length > 150 ||
//       cleanVendorEmail.length > 254
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Vendor information exceeds the allowed length.",
//       });
//     }

//     if (!isValidEmail(cleanVendorEmail)) {
//       return res.status(400).json({
//         success: false,
//         message: "Please enter a valid vendor email address.",
//       });
//     }

//     // ======================================
//     // 8. RESUME VALIDATION
//     // ======================================

//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message: "Please upload the candidate's resume.",
//       });
//     }

//     const allowedMimeTypes = [
//       "application/pdf",
//       "application/msword",
//       "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
//     ];

//     const allowedExtensions = /\.(pdf|doc|docx)$/i;

//     if (
//       !allowedMimeTypes.includes(req.file.mimetype) ||
//       !allowedExtensions.test(req.file.originalname || "")
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Only PDF, DOC and DOCX resumes are accepted.",
//       });
//     }

//     if (
//       !Buffer.isBuffer(req.file.buffer) ||
//       req.file.size > 5 * 1024 * 1024
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Resume must not exceed 5 MB.",
//       });
//     }

//     // ======================================
//     // 9. FETCH JOB AND RECRUITER EMAIL
//     // ======================================

//     const job = await JobRequirement.findById(cleanJobId)
//       .populate("recruiterId", "workEmail name")
//       .lean();

//     if (!job) {
//       return res.status(404).json({
//         success: false,
//         message: "This job is no longer available.",
//       });
//     }

//     // ======================================
//     // 10. CHECK JOB STATUS
//     // ======================================

//     if (String(job.status || "Active").toLowerCase() !== "active") {
//       return res.status(400).json({
//         success: false,
//         message: "Applications are not currently open for this job.",
//       });
//     }

//     // ======================================
//     // 11. RESOLVE RECRUITER EMAIL
//     // ======================================

//     const recruiterEmail = String(
//       job.recruiterId?.workEmail ||
//       job.recruiterWorkEmail ||
//       job.workEmail ||
//       job.recruiterEmail ||
//       ""
//     )
//       .trim()
//       .toLowerCase();

//     console.log("Recruiter email lookup:", {
//       jobId: String(job._id),
//       recruiterId: job.recruiterId?._id || null,
//       resolvedEmail: recruiterEmail || null,
//     });

//     if (!recruiterEmail) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Recruiter's official work email is unavailable. Please contact the recruiter.",
//       });
//     }

//     if (!isValidEmail(recruiterEmail)) {
//       return res.status(400).json({
//         success: false,
//         message: "Recruiter's official work email is invalid.",
//       });
//     }

//     // ======================================
//     // 12. SMTP CONFIGURATION VALIDATION
//     // ======================================

//     const senderEmail = String(process.env.SMTP_USER || "")
//       .trim()
//       .toLowerCase();

//     if (!senderEmail || !isValidEmail(senderEmail)) {
//       throw new Error("SMTP_USER is missing or invalid.");
//     }

//     if (!process.env.SMTP_HOST || !process.env.SMTP_PASS) {
//       throw new Error("SMTP configuration is incomplete.");
//     }

//     // ======================================
//     // 13. JOB INFORMATION
//     // ======================================

//     const jobTitle = String(
//       job.jobTitle || job.title || "Job Opportunity"
//     );

//     const clientName = String(
//       job.clientName || job.client || "Not specified"
//     );

//     const location = String(job.location || "Not specified");

//     const jobIdText = String(job._id);

//     // ======================================
//     // 14. ESCAPE HTML VALUES
//     // ======================================

//     const safeJobTitle = escapeHtml(jobTitle);
//     const safeClient = escapeHtml(clientName);
//     const safeLocation = escapeHtml(location);
//     const safeJobId = escapeHtml(jobIdText);

//     const safeFullName = escapeHtml(cleanFullName);
//     const safeRelocation = escapeHtml(cleanRelocation);
//     const safeVisaStatus = escapeHtml(cleanVisaStatus);

//     const safeVendorName = escapeHtml(cleanVendorName);
//     const safeVendorEmail = escapeHtml(cleanVendorEmail);

//     // ======================================
//     // 15. PROFESSIONAL HTML EMAIL
//     // ======================================

//     const html = `
// <!DOCTYPE html>
// <html>
// <head>
//   <meta charset="UTF-8" />
//   <meta name="viewport" content="width=device-width, initial-scale=1.0" />
//   <title>Candidate Submission</title>
// </head>

// <body style="
//   margin:0;
//   padding:30px 15px;
//   background-color:#f1f5f9;
//   font-family:Arial,Helvetica,sans-serif;
//   color:#334155;
// ">

//   <div style="
//     max-width:650px;
//     margin:0 auto;
//     background:#ffffff;
//     border:1px solid #e2e8f0;
//     border-radius:10px;
//     overflow:hidden;
//   ">

//     <!-- HEADER -->

//     <div style="
//       background:#0f2922;
//       padding:25px 30px;
//       color:#ffffff;
//     ">

//       <img
//   src="https://res.cloudinary.com/duju3znom/image/upload/v1796648663/Gemini_Generated_Image_m92r5pm92r5pm92r_1.png"
//   alt="TechBy Logo"
//   width="160"
//   style="
//     display:block;
//     width:160px;
//     max-width:100%;
//     height:auto;
//     border:0;
//     outline:none;
//     text-decoration:none;
//   "
// />

//       <p style="
//         margin:8px 0 0;
//         font-size:14px;
//         color:#d1d5db;
//       ">
//         Candidate Submission Notification
//       </p>

//     </div>

//     <!-- EMAIL CONTENT -->

//     <div style="padding:30px;">

//       <p style="
//         margin:0 0 18px;
//         font-size:15px;
//         line-height:1.7;
//       ">
//         Hello,
//       </p>

//       <p style="
//         margin:0 0 25px;
//         font-size:14px;
//         line-height:1.8;
//         color:#475569;
//       ">
//         A vendor has submitted a candidate for the following job
//         opportunity through the TechBy recruitment platform.
//         Please review the candidate details and attached resume.
//       </p>

//       <!-- JOB DETAILS -->

//       <h3 style="
//         margin:0 0 12px;
//         padding-bottom:10px;
//         border-bottom:2px solid #10b981;
//         color:#0f766e;
//         font-size:16px;
//       ">
//         Job Details
//       </h3>

//       <table style="
//         width:100%;
//         border-collapse:collapse;
//         font-size:14px;
//       ">

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;width:35%;">
//             <strong>Position</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             ${safeJobTitle}
//           </td>
//         </tr>

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             <strong>Client</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             ${safeClient}
//           </td>
//         </tr>

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             <strong>Location</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             ${safeLocation}
//           </td>
//         </tr>

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             <strong>Job ID</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             ${safeJobId}
//           </td>
//         </tr>

//       </table>

//       <!-- CANDIDATE DETAILS -->

//       <h3 style="
//         margin:28px 0 12px;
//         padding-bottom:10px;
//         border-bottom:2px solid #10b981;
//         color:#0f766e;
//         font-size:16px;
//       ">
//         Candidate Details
//       </h3>

//       <table style="
//         width:100%;
//         border-collapse:collapse;
//         font-size:14px;
//       ">

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;width:35%;">
//             <strong>Candidate Name</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             ${safeFullName}
//           </td>
//         </tr>

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             <strong>Open to Relocate</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             ${safeRelocation}
//           </td>
//         </tr>

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             <strong>Visa / Work Authorization</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             ${safeVisaStatus}
//           </td>
//         </tr>

//       </table>

//       <!-- VENDOR DETAILS -->

//       <h3 style="
//         margin:28px 0 12px;
//         padding-bottom:10px;
//         border-bottom:2px solid #10b981;
//         color:#0f766e;
//         font-size:16px;
//       ">
//         Vendor Contact Details
//       </h3>

//       <table style="
//         width:100%;
//         border-collapse:collapse;
//         font-size:14px;
//       ">

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;width:35%;">
//             <strong>Vendor Name</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             ${safeVendorName}
//           </td>
//         </tr>

//         <tr>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             <strong>Vendor Email</strong>
//           </td>
//           <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
//             <a
//               href="mailto:${safeVendorEmail}"
//               style="color:#059669;text-decoration:none;"
//             >
//               ${safeVendorEmail}
//             </a>
//           </td>
//         </tr>

//       </table>

//       <!-- RESUME NOTICE -->

//       <div style="
//         margin-top:28px;
//         padding:16px;
//         background:#ecfdf5;
//         border:1px solid #a7f3d0;
//         border-radius:7px;
//       ">

//         <p style="
//           margin:0;
//           color:#065f46;
//           font-size:14px;
//           line-height:1.7;
//         ">
//           <strong>Resume Attached</strong><br/>
//           The candidate's resume is attached to this email
//           for your review.
//         </p>

//       </div>

//       <!-- CLOSING -->

//       <p style="
//         margin:28px 0 8px;
//         font-size:14px;
//         line-height:1.7;
//         color:#475569;
//       ">
//         Please contact the vendor directly if you require
//         any additional information about this candidate.
//       </p>

//       <p style="
//         margin:20px 0 0;
//         font-size:14px;
//         line-height:1.7;
//         color:#334155;
//       ">
//         Best regards,<br/>
//         <strong>TechBy Recruitment Team</strong>
//       </p>

//     </div>

//     <!-- FOOTER -->

//     <div style="
//       padding:18px 30px;
//       background:#f8fafc;
//       border-top:1px solid #e2e8f0;
//       text-align:center;
//     ">

//       <p style="
//         margin:0;
//         font-size:12px;
//         line-height:1.7;
//         color:#64748b;
//       ">
//         This is an automated notification from TechBy.
//         <br/>
//         <a
//           href="https://techby.in"
//           style="color:#059669;text-decoration:none;font-weight:600;"
//         >
//           www.techby.in
//         </a>
//       </p>

//     </div>

//   </div>

// </body>
// </html>
// `;

//     // ======================================
//     // 16. PLAIN TEXT EMAIL
//     // ======================================

//     const text = `
// CANDIDATE SUBMISSION NOTIFICATION
// TECHBY RECRUITMENT PLATFORM

// A vendor has submitted a candidate for the following job opportunity.

// JOB DETAILS
// --------------------------------
// Position: ${jobTitle}
// Client: ${clientName}
// Location: ${location}
// Job ID: ${jobIdText}

// CANDIDATE DETAILS
// --------------------------------
// Candidate Name: ${cleanFullName}
// Open to Relocate: ${cleanRelocation}
// Visa / Work Authorization: ${cleanVisaStatus}

// VENDOR CONTACT DETAILS
// --------------------------------
// Vendor Name: ${cleanVendorName}
// Vendor Email: ${cleanVendorEmail}

// RESUME
// --------------------------------
// The candidate's resume is attached to this email.

// Please contact the vendor directly if you require additional information.

// Best regards,
// TechBy Recruitment Team
// https://techby.in
// `.trim();

//     // ======================================
//     // 17. SEND EMAIL ONLY TO RECRUITER
//     // ======================================

//     const safeAttachmentName = String(
//       req.file.originalname || "resume"
//     )
//       .replace(/[\r\n"]/g, "_")
//       .slice(0, 150);

//     const info = await transporter.sendMail({
//       from: {
//         name:
//           process.env.APPLICATION_FROM_NAME ||
//           "TechBy Recruitment",
//         address: senderEmail,
//       },

//       // The recruiter is the only recipient.
//       to: recruiterEmail,

//       // Replies from the recruiter go directly to the vendor.
//       replyTo: cleanVendorEmail,

//       subject: `Candidate Submission: ${jobTitle}`,

//       text,
//       html,

//       attachments: [
//         {
//           filename: safeAttachmentName,
//           content: req.file.buffer,
//           contentType: req.file.mimetype,
//         },
//       ],
//     });

//     // ======================================
//     // 18. LOG SUCCESS
//     // ======================================

//     console.log("Job application email sent successfully:", {
//       jobId: jobIdText,
//       recipient: recruiterEmail,
//       vendorName: cleanVendorName,
//       vendorEmail: cleanVendorEmail,
//       messageId: info.messageId,
//     });

//     // ======================================
//     // 19. SUCCESS RESPONSE
//     // ======================================

//     return res.status(200).json({
//       success: true,
//       message:
//         "Candidate application and resume have been successfully sent to the recruiter.",
//     });

//   } catch (error) {
//     console.error("Job application email error:", {
//       message: error.message,
//       code: error.code,
//       response: error.response,
//       responseCode: error.responseCode,
//       command: error.command,
//     });

//     return res.status(500).json({
//       success: false,
//       message:
//         "Unable to submit your application right now. Please try again later.",
//     });
//   }
// };

// module.exports = { submitJobApplication };


























const nodemailer = require("nodemailer");
const mongoose = require("mongoose");
const JobRequirement = require("../models/JobRequirement");

// ==========================================
// HELPERS
// ==========================================

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());

// ==========================================
// APPLICATION SMTP TRANSPORTER
// ==========================================

const applicationSenderEmail = String(
  process.env.APPLICATION_SMTP_USER || ""
).trim().toLowerCase();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure:
    String(process.env.SMTP_SECURE || "true").toLowerCase() === "true",
  auth: {
    user: process.env.APPLICATION_SMTP_USER,
    pass: process.env.APPLICATION_SMTP_PASS,
  },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 30000,
});

// ==========================================
// SUBMIT JOB APPLICATION
// ==========================================

const submitJobApplication = async (req, res) => {
  try {
    const {
      jobId,
      fullName,
      openToRelocate,
      visaStatus,
      vendorName,
      vendorEmail,
    } = req.body || {};

    // ======================================
    // 1. NORMALIZE INPUTS
    // ======================================

    const cleanJobId = String(jobId || "").trim();
    const cleanFullName = String(fullName || "").trim();
    const cleanRelocation = String(openToRelocate || "").trim();
    const cleanVisaStatus = String(visaStatus || "").trim();
    const cleanVendorName = String(vendorName || "").trim();
    const cleanVendorEmail = String(vendorEmail || "")
      .trim()
      .toLowerCase();

    // ======================================
    // 2. REQUIRED FIELD VALIDATION
    // ======================================

    if (
      !cleanJobId ||
      !cleanFullName ||
      !cleanRelocation ||
      !cleanVisaStatus ||
      !cleanVendorName ||
      !cleanVendorEmail
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields.",
      });
    }

    // ======================================
    // 3. JOB ID VALIDATION
    // ======================================

    if (!mongoose.Types.ObjectId.isValid(cleanJobId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    // ======================================
    // 4. CANDIDATE NAME VALIDATION
    // ======================================

    if (cleanFullName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Candidate name cannot exceed 100 characters.",
      });
    }

    // ======================================
    // 5. RELOCATION VALIDATION
    // ======================================

    if (!["Yes", "No"].includes(cleanRelocation)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid relocation option.",
      });
    }

    // ======================================
    // 6. VISA STATUS VALIDATION
    // ======================================

    const allowedVisaStatuses = [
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

    if (!allowedVisaStatuses.includes(cleanVisaStatus)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid visa status.",
      });
    }

    // ======================================
    // 7. VENDOR VALIDATION
    // ======================================

    if (
      cleanVendorName.length > 150 ||
      cleanVendorEmail.length > 254
    ) {
      return res.status(400).json({
        success: false,
        message: "Vendor information exceeds the allowed length.",
      });
    }

    if (!isValidEmail(cleanVendorEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid vendor email address.",
      });
    }

    // ======================================
    // 8. RESUME VALIDATION
    // ======================================

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload the candidate's resume.",
      });
    }

    const allowedMimeTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    const allowedExtensions = /\.(pdf|doc|docx)$/i;

    if (
      !allowedMimeTypes.includes(req.file.mimetype) ||
      !allowedExtensions.test(req.file.originalname || "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Only PDF, DOC and DOCX resumes are accepted.",
      });
    }

    if (
      !Buffer.isBuffer(req.file.buffer) ||
      req.file.size > 5 * 1024 * 1024
    ) {
      return res.status(400).json({
        success: false,
        message: "Resume must not exceed 5 MB.",
      });
    }

    // ======================================
    // 9. FETCH JOB AND RECRUITER EMAIL
    // ======================================

    const job = await JobRequirement.findById(cleanJobId)
      .populate("recruiterId", "workEmail name")
      .lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "This job is no longer available.",
      });
    }

    // ======================================
    // 10. CHECK JOB STATUS
    // ======================================

    if (String(job.status || "Active").toLowerCase() !== "active") {
      return res.status(400).json({
        success: false,
        message: "Applications are not currently open for this job.",
      });
    }

    // ======================================
    // 11. RESOLVE RECRUITER EMAIL
    // ======================================

    const recruiterEmail = String(
      job.recruiterId?.workEmail ||
      job.recruiterWorkEmail ||
      job.workEmail ||
      job.recruiterEmail ||
      ""
    ).trim().toLowerCase();

    console.log("Recruiter email lookup:", {
      jobId: String(job._id),
      recruiterId: job.recruiterId?._id || null,
      resolvedEmail: recruiterEmail || null,
    });

    if (!recruiterEmail) {
      return res.status(400).json({
        success: false,
        message:
          "Recruiter's official work email is unavailable. Please contact the recruiter.",
      });
    }

    if (!isValidEmail(recruiterEmail)) {
      return res.status(400).json({
        success: false,
        message: "Recruiter's official work email is invalid.",
      });
    }

    // ======================================
    // 12. APPLICATION SMTP VALIDATION
    // ======================================

    if (!applicationSenderEmail || !isValidEmail(applicationSenderEmail)) {
      throw new Error(
        "APPLICATION_SMTP_USER is missing or invalid."
      );
    }

    if (
      !process.env.SMTP_HOST ||
      !process.env.APPLICATION_SMTP_PASS
    ) {
      throw new Error(
        "Application SMTP configuration is incomplete."
      );
    }

    // ======================================
    // 13. JOB INFORMATION
    // ======================================

    const jobTitle = String(
      job.jobTitle || job.title || "Job Opportunity"
    );

    const clientName = String(
      job.clientName || job.client || "Not specified"
    );

    const location = String(job.location || "Not specified");
    const jobIdText = String(job._id);

    // ======================================
    // 14. ESCAPE HTML VALUES
    // ======================================

    const safeJobTitle = escapeHtml(jobTitle);
    const safeClient = escapeHtml(clientName);
    const safeLocation = escapeHtml(location);
    const safeJobId = escapeHtml(jobIdText);

    const safeFullName = escapeHtml(cleanFullName);
    const safeRelocation = escapeHtml(cleanRelocation);
    const safeVisaStatus = escapeHtml(cleanVisaStatus);

    const safeVendorName = escapeHtml(cleanVendorName);
    const safeVendorEmail = escapeHtml(cleanVendorEmail);

    // ======================================
    // 15. HTML EMAIL
    // ======================================

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Candidate Submission</title>
</head>

<body style="margin:0;padding:30px 15px;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#334155;">

  <div style="max-width:650px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">

    <div style="background:#0f2922;padding:25px 30px;color:#ffffff;">

      <img
        src="https://res.cloudinary.com/duju3znom/image/upload/v1796648663/Gemini_Generated_Image_m92r5pm92r5pm92r_1.png"
        alt="TechBy Logo"
        width="160"
        style="display:block;width:160px;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;"
      />

      <p style="margin:8px 0 0;font-size:14px;color:#d1d5db;">
        Candidate Submission Notification
      </p>
    </div>

    <div style="padding:30px;">

      <p style="margin:0 0 18px;font-size:15px;line-height:1.7;">
        Hello,
      </p>

      <p style="margin:0 0 25px;font-size:14px;line-height:1.8;color:#475569;">
        A vendor has submitted a candidate for the following job opportunity through the TechBy recruitment platform. Please review the candidate details and attached resume.
      </p>

      <h3 style="margin:0 0 12px;padding-bottom:10px;border-bottom:2px solid #10b981;color:#0f766e;font-size:16px;">
        Job Details
      </h3>

      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;width:35%;"><strong>Position</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">${safeJobTitle}</td>
        </tr>
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;"><strong>Client</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">${safeClient}</td>
        </tr>
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;"><strong>Location</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">${safeLocation}</td>
        </tr>
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;"><strong>Job ID</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">${safeJobId}</td>
        </tr>
      </table>

      <h3 style="margin:28px 0 12px;padding-bottom:10px;border-bottom:2px solid #10b981;color:#0f766e;font-size:16px;">
        Candidate Details
      </h3>

      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;width:35%;"><strong>Candidate Name</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">${safeFullName}</td>
        </tr>
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;"><strong>Open to Relocate</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">${safeRelocation}</td>
        </tr>
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;"><strong>Visa / Work Authorization</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">${safeVisaStatus}</td>
        </tr>
      </table>

      <h3 style="margin:28px 0 12px;padding-bottom:10px;border-bottom:2px solid #10b981;color:#0f766e;font-size:16px;">
        Vendor Contact Details
      </h3>

      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;width:35%;"><strong>Vendor Name</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">${safeVendorName}</td>
        </tr>
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;"><strong>Vendor Email</strong></td>
          <td style="padding:11px 8px;border-bottom:1px solid #e2e8f0;">
            <a href="mailto:${safeVendorEmail}" style="color:#059669;text-decoration:none;">
              ${safeVendorEmail}
            </a>
          </td>
        </tr>
      </table>

      <div style="margin-top:28px;padding:16px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:7px;">
        <p style="margin:0;color:#065f46;font-size:14px;line-height:1.7;">
          <strong>Resume Attached</strong><br/>
          The candidate's resume is attached to this email for your review.
        </p>
      </div>

      <p style="margin:28px 0 8px;font-size:14px;line-height:1.7;color:#475569;">
        Please contact the vendor directly if you require any additional information about this candidate.
      </p>

      <p style="margin:20px 0 0;font-size:14px;line-height:1.7;color:#334155;">
        Best regards,<br/>
        <strong>TechBy Recruitment Team</strong>
      </p>

    </div>

    <div style="padding:18px 30px;background:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
      <p style="margin:0;font-size:12px;line-height:1.7;color:#64748b;">
        This is an automated notification from TechBy.<br/>
        <a href="https://techby.in" style="color:#059669;text-decoration:none;font-weight:600;">
          www.techby.in
        </a>
      </p>
    </div>

  </div>
</body>
</html>
`;

    // ======================================
    // 16. PLAIN TEXT EMAIL
    // ======================================

    const text = `
CANDIDATE SUBMISSION NOTIFICATION
TECHBY RECRUITMENT PLATFORM

A vendor has submitted a candidate for the following job opportunity.

JOB DETAILS
--------------------------------
Position: ${jobTitle}
Client: ${clientName}
Location: ${location}
Job ID: ${jobIdText}

CANDIDATE DETAILS
--------------------------------
Candidate Name: ${cleanFullName}
Open to Relocate: ${cleanRelocation}
Visa / Work Authorization: ${cleanVisaStatus}

VENDOR CONTACT DETAILS
--------------------------------
Vendor Name: ${cleanVendorName}
Vendor Email: ${cleanVendorEmail}

RESUME
--------------------------------
The candidate's resume is attached to this email.

Please contact the vendor directly if you require additional information.

Best regards,
TechBy Recruitment Team
https://techby.in
`.trim();

    // ======================================
    // 17. SEND EMAIL ONLY TO RECRUITER
    // ======================================

    const safeAttachmentName = String(
      req.file.originalname || "resume"
    )
      .replace(/[\r\n"]/g, "_")
      .slice(0, 150);

    const info = await transporter.sendMail({
      from: {
        name:
          process.env.APPLICATION_FROM_NAME ||
          "TechBy Recruitment",
        address: applicationSenderEmail,
      },

      // Recruiter is the only recipient.
      to: recruiterEmail,

      // Replies go directly to the vendor.
      replyTo: cleanVendorEmail,

      subject: `Candidate Submission: ${jobTitle}`,

      text,
      html,

      attachments: [
        {
          filename: safeAttachmentName,
          content: req.file.buffer,
          contentType: req.file.mimetype,
        },
      ],
    });

    // ======================================
    // 18. LOG SUCCESS
    // ======================================

    console.log("Job application email sent successfully:", {
      jobId: jobIdText,
      sender: applicationSenderEmail,
      recipient: recruiterEmail,
      vendorName: cleanVendorName,
      vendorEmail: cleanVendorEmail,
      messageId: info.messageId,
    });

    // ======================================
    // 19. SUCCESS RESPONSE
    // ======================================

    return res.status(200).json({
      success: true,
      message:
        "Candidate application and resume have been successfully sent to the recruiter.",
    });
  } catch (error) {
    console.error("Job application email error:", {
      message: error.message,
      code: error.code,
      response: error.response,
      responseCode: error.responseCode,
      command: error.command,
    });

    return res.status(500).json({
      success: false,
      message:
        "Unable to submit your application right now. Please try again later.",
    });
  }
};

module.exports = { submitJobApplication };