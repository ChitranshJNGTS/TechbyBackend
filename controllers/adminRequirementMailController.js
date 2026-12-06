
// const mongoose = require("mongoose");
// const nodemailer = require("nodemailer");
// const path = require("path");
// const fs = require("fs");
// const JobRequirement = require("../models/JobRequirement");

// // ==========================================
// // LOGO CONFIGURATION
// // ==========================================

// const LOGO_PATH = path.join(
//   __dirname,
//   "../assets/techby-logo.png"
// );

// const LOGO_CID = "techbylogo";

// // ==========================================
// // HELPERS
// // ==========================================

// const isValidEmail = (email) =>
//   /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
//     String(email || "").trim()
//   );

// const escapeHtml = (value = "") =>
//   String(value)
//     .replace(/&/g, "&amp;")
//     .replace(/</g, "&lt;")
//     .replace(/>/g, "&gt;")
//     .replace(/"/g, "&quot;")
//     .replace(/'/g, "&#039;");

// const formatList = (value) => {
//   if (Array.isArray(value)) {
//     return value.length
//       ? value.map((item) => String(item)).join(", ")
//       : "Not specified";
//   }

//   if (value === null || value === undefined || value === "") {
//     return "Not specified";
//   }

//   return String(value);
// };

// const parseEmails = (value) => {
//   if (!Array.isArray(value)) return [];

//   return [
//     ...new Set(
//       value
//         .map((email) =>
//           String(email || "").trim().toLowerCase()
//         )
//         .filter(Boolean)
//     ),
//   ];
// };

// // ==========================================
// // GET ALL JOB REQUIREMENTS
// // ADMIN ONLY
// // ==========================================

// exports.getRequirementMailJobs = async (req, res) => {
//   try {
//     const page = Math.max(
//       1,
//       parseInt(req.query.page, 10) || 1
//     );

//     const limit = Math.min(
//       100,
//       Math.max(1, parseInt(req.query.limit, 10) || 10)
//     );

//     const skip = (page - 1) * limit;

//     const filter = {};

//     // Admin can see Active, On Hold and Closed jobs.
//     if (
//       req.query.status &&
//       ["Active", "On Hold", "Closed"].includes(req.query.status)
//     ) {
//       filter.status = req.query.status;
//     }

//     // Search jobs.
//     if (req.query.search?.trim()) {
//       const search = req.query.search.trim().slice(0, 100);

//       const safeSearch = search.replace(
//         /[.*+?^${}()|[\]\\]/g,
//         "\\$&"
//       );

//       filter.$or = [
//         { jobTitle: { $regex: safeSearch, $options: "i" } },
//         { clientName: { $regex: safeSearch, $options: "i" } },
//         { vendorName: { $regex: safeSearch, $options: "i" } },
//         { location: { $regex: safeSearch, $options: "i" } },
//         { requiredSkills: { $regex: safeSearch, $options: "i" } },
//         { recruiterName: { $regex: safeSearch, $options: "i" } },
//       ];
//     }

//     const [jobs, total] = await Promise.all([
//       JobRequirement.find(filter)
//         .sort({ createdAt: -1 })
//         .skip(skip)
//         .limit(limit)
//         .select("-__v")
//         .lean(),

//       JobRequirement.countDocuments(filter),
//     ]);

//     return res.status(200).json({
//       success: true,
//       jobs,
//       pagination: {
//         total,
//         page,
//         limit,
//         pages: Math.ceil(total / limit),
//       },
//     });
//   } catch (error) {
//     console.error(
//       "Admin requirement mail jobs error:",
//       error
//     );

//     return res.status(500).json({
//       success: false,
//       message: "Unable to retrieve job requirements.",
//     });
//   }
// };

// // ==========================================
// // BUILD REQUIREMENT EMAIL
// // ONLY FIVE JOB DETAILS
// // ==========================================

// const buildRequirementEmail = ({ job, jobUrl }) => {
//   const jobTitle = escapeHtml(
//     job.jobTitle || "Not specified"
//   );

//   const visaType = escapeHtml(
//     formatList(job.visaType)
//   );

//   const taxTerm = escapeHtml(
//     formatList(job.taxTerm)
//   );

//   const location = escapeHtml(
//     job.location || "Not specified"
//   );

//   const workMode = escapeHtml(
//     job.workMode || "Not specified"
//   );

//   const safeJobUrl = escapeHtml(jobUrl);

//   const html = `
// <!DOCTYPE html>
// <html>
// <head>
//   <meta charset="UTF-8" />
//   <meta name="viewport" content="width=device-width, initial-scale=1.0" />
//   <title>${jobTitle}</title>
// </head>

// <body style="
//   margin:0;
//   padding:25px 12px;
//   background-color:#f1f5f9;
//   font-family:Arial,Helvetica,sans-serif;
//   color:#1e293b;
// ">

//   <table
//     role="presentation"
//     width="100%"
//     cellspacing="0"
//     cellpadding="0"
//     border="0"
//     style="background:#f1f5f9;padding:20px 0;"
//   >
//     <tr>
//       <td align="center">

//         <table
//           role="presentation"
//           width="100%"
//           cellspacing="0"
//           cellpadding="0"
//           border="0"
//           style="
//             max-width:580px;
//             background:#ffffff;
//             border:1px solid #e2e8f0;
//             border-radius:14px;
//             overflow:hidden;
//           "
//         >

//           <!-- HEADER WITH EMBEDDED LOGO -->
//           <tr>
//             <td style="
//               background:#064e3b;
//               padding:28px 25px;
//               text-align:center;
//             ">

//               <img
//                 src="cid:${LOGO_CID}"
//                 alt="TechBy"
//                 width="160"
//                 style="
//                   display:block;
//                   width:160px;
//                   max-width:100%;
//                   height:auto;
//                   margin:0 auto 18px;
//                   border:0;
//                 "
//               />

//               <p style="
//                 margin:0;
//                 font-size:11px;
//                 letter-spacing:2px;
//                 color:#a7f3d0;
//                 font-weight:bold;
//               ">
//                 JOB OPPORTUNITY
//               </p>

//               <h1 style="
//                 margin:13px 0 0;
//                 font-size:24px;
//                 color:#ffffff;
//               ">
//                 ${jobTitle}
//               </h1>

//             </td>
//           </tr>

//           <!-- JOB DETAILS -->
//           <tr>
//             <td style="padding:28px 25px;">

//               <h2 style="
//                 margin:0 0 18px;
//                 font-size:17px;
//                 color:#065f46;
//               ">
//                 Job Details
//               </h2>

//               <table
//                 role="presentation"
//                 width="100%"
//                 cellspacing="0"
//                 cellpadding="0"
//                 border="0"
//                 style="
//                   width:100%;
//                   border-collapse:collapse;
//                   font-size:14px;
//                 "
//               >

//                 <!-- JOB TITLE -->
//                 <tr>
//                   <td style="
//                     width:38%;
//                     padding:14px 12px;
//                     background:#f8fafc;
//                     color:#64748b;
//                     border-bottom:1px solid #e2e8f0;
//                   ">
//                     Job Title
//                   </td>

//                   <td style="
//                     padding:14px 12px;
//                     color:#0f172a;
//                     font-weight:bold;
//                     border-bottom:1px solid #e2e8f0;
//                   ">
//                     ${jobTitle}
//                   </td>
//                 </tr>

//                 <!-- VISA TYPE -->
//                 <tr>
//                   <td style="
//                     padding:14px 12px;
//                     background:#f8fafc;
//                     color:#64748b;
//                     border-bottom:1px solid #e2e8f0;
//                   ">
//                     Visa Type
//                   </td>

//                   <td style="
//                     padding:14px 12px;
//                     color:#0f172a;
//                     font-weight:bold;
//                     border-bottom:1px solid #e2e8f0;
//                   ">
//                     ${visaType}
//                   </td>
//                 </tr>

//                 <!-- TAX TERM -->
//                 <tr>
//                   <td style="
//                     padding:14px 12px;
//                     background:#f8fafc;
//                     color:#64748b;
//                     border-bottom:1px solid #e2e8f0;
//                   ">
//                     Tax Term
//                   </td>

//                   <td style="
//                     padding:14px 12px;
//                     color:#0f172a;
//                     font-weight:bold;
//                     border-bottom:1px solid #e2e8f0;
//                   ">
//                     ${taxTerm}
//                   </td>
//                 </tr>

//                 <!-- LOCATION -->
//                 <tr>
//                   <td style="
//                     padding:14px 12px;
//                     background:#f8fafc;
//                     color:#64748b;
//                     border-bottom:1px solid #e2e8f0;
//                   ">
//                     Location
//                   </td>

//                   <td style="
//                     padding:14px 12px;
//                     color:#0f172a;
//                     font-weight:bold;
//                     border-bottom:1px solid #e2e8f0;
//                   ">
//                     ${location}
//                   </td>
//                 </tr>

//                 <!-- WORK MODE -->
//                 <tr>
//                   <td style="
//                     padding:14px 12px;
//                     background:#f8fafc;
//                     color:#64748b;
//                   ">
//                     Work Mode
//                   </td>

//                   <td style="
//                     padding:14px 12px;
//                     color:#0f172a;
//                     font-weight:bold;
//                   ">
//                     ${workMode}
//                   </td>
//                 </tr>

//               </table>

//               <!-- ACTION BUTTONS -->
//               <table
//                 role="presentation"
//                 width="100%"
//                 cellspacing="0"
//                 cellpadding="0"
//                 border="0"
//                 style="margin-top:30px;"
//               >
//                 <tr>

//                   <td align="center" width="50%" style="padding:5px;">
//                     <a
//                       href="${safeJobUrl}"
//                       target="_blank"
//                       style="
//                         display:block;
//                         padding:15px 10px;
//                         background:#047857;
//                         color:#ffffff;
//                         text-decoration:none;
//                         font-size:14px;
//                         font-weight:bold;
//                         border-radius:8px;
//                         text-align:center;
//                       "
//                     >
//                       View Job
//                     </a>
//                   </td>

//                   <td align="center" width="50%" style="padding:5px;">
//                     <a
//                       href="${safeJobUrl}"
//                       target="_blank"
//                       style="
//                         display:block;
//                         padding:15px 10px;
//                         background:#0f172a;
//                         color:#ffffff;
//                         text-decoration:none;
//                         font-size:14px;
//                         font-weight:bold;
//                         border-radius:8px;
//                         text-align:center;
//                       "
//                     >
//                       Apply Now
//                     </a>
//                   </td>

//                 </tr>
//               </table>

//             </td>
//           </tr>

//           <!-- FOOTER -->
//           <tr>
//             <td style="
//               padding:22px 20px;
//               background:#f8fafc;
//               border-top:1px solid #e2e8f0;
//               text-align:center;
//             ">

//               <p style="
//                 margin:0;
//                 font-size:14px;
//                 font-weight:bold;
//                 color:#065f46;
//               ">
//                 Recruitment Team
//               </p>

//               <p style="
//                 margin:7px 0 0;
//                 font-size:11px;
//                 color:#94a3b8;
//               ">
//                 Connecting Talent with Opportunities
//               </p>

//               <p style="
//                 margin:10px 0 0;
//                 font-size:11px;
//               ">
//                 <a
//                   href="https://techby.in"
//                   target="_blank"
//                   style="
//                     color:#047857;
//                     text-decoration:none;
//                   "
//                 >
//                   techby.in
//                 </a>
//               </p>

//             </td>
//           </tr>

//         </table>

//       </td>
//     </tr>
//   </table>

// </body>
// </html>
// `;

//   const text = `
// JOB DETAILS

// Job Title: ${job.jobTitle || "Not specified"}
// Visa Type: ${formatList(job.visaType)}
// Tax Term: ${formatList(job.taxTerm)}
// Location: ${job.location || "Not specified"}
// Work Mode: ${job.workMode || "Not specified"}

// View Job: ${jobUrl}
// Apply Now: ${jobUrl}

// Recruitment Team
// Connecting Talent with Opportunities
// https://techby.in
//   `.trim();

//   return { html, text };
// };

// // ==========================================
// // SEND REQUIREMENT EMAILS
// // ADMIN ONLY
// // ==========================================

// exports.sendRequirementMail = async (req, res) => {
//   let transporter;

//   try {
//     const {
//       jobId,
//       recipients,
//       cc = [],
//       subject,
//     } = req.body || {};

//     // Validate job ID.
//     if (
//       !jobId ||
//       !mongoose.Types.ObjectId.isValid(jobId)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "A valid job ID is required.",
//       });
//     }

//     // Validate recipients.
//     if (
//       !Array.isArray(recipients) ||
//       recipients.length === 0
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide at least one recipient email.",
//       });
//     }

//     if (recipients.length > 100) {
//       return res.status(400).json({
//         success: false,
//         message: "You can send to a maximum of 100 recipients at a time.",
//       });
//     }

//     const cleanRecipients = parseEmails(recipients);

//     const invalidRecipients = cleanRecipients.filter(
//       (email) => !isValidEmail(email)
//     );

//     if (
//       !cleanRecipients.length ||
//       invalidRecipients.length
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "One or more recipient email addresses are invalid.",
//         invalidEmails: invalidRecipients,
//       });
//     }

//     // Validate CC.
//     if (!Array.isArray(cc)) {
//       return res.status(400).json({
//         success: false,
//         message: "CC must be a list of email addresses.",
//       });
//     }

//     if (cc.length > 20) {
//       return res.status(400).json({
//         success: false,
//         message: "You can add a maximum of 20 CC addresses.",
//       });
//     }

//     const cleanCC = parseEmails(cc);

//     const invalidCC = cleanCC.filter(
//       (email) => !isValidEmail(email)
//     );

//     if (invalidCC.length) {
//       return res.status(400).json({
//         success: false,
//         message: "One or more CC email addresses are invalid.",
//         invalidEmails: invalidCC,
//       });
//     }

//     // Validate subject.
//     if (!subject || !String(subject).trim()) {
//       return res.status(400).json({
//         success: false,
//         message: "Email subject is required.",
//       });
//     }

//     if (String(subject).length > 200) {
//       return res.status(400).json({
//         success: false,
//         message: "Email subject cannot exceed 200 characters.",
//       });
//     }

//     // Fetch selected job.
//     const job = await JobRequirement.findById(jobId).lean();

//     if (!job) {
//       return res.status(404).json({
//         success: false,
//         message: "Job requirement not found.",
//       });
//     }

//     // Verify backend logo exists.
//     if (!fs.existsSync(LOGO_PATH)) {
//       console.error("TechBy email logo not found:", LOGO_PATH);

//       return res.status(500).json({
//         success: false,
//         message: "Email logo is missing from the backend assets folder.",
//       });
//     }

//     // Public job URL.
//     const baseUrl = (
//       process.env.FRONTEND_URL || "https://techby.in"
//     ).replace(/\/+$/, "");

//     const jobUrl = `${baseUrl}/jobs/${job._id}`;

//     // SMTP configuration.
//     const {
//       SMTP_HOST,
//       SMTP_PORT,
//       SMTP_SECURE,
//       SMTP_USER,
//       SMTP_PASS,
//       SMTP_FROM_EMAIL,
//       SMTP_FROM_NAME,
//     } = process.env;

//     if (
//       !SMTP_HOST ||
//       !SMTP_PORT ||
//       !SMTP_USER ||
//       !SMTP_PASS
//     ) {
//       return res.status(500).json({
//         success: false,
//         message: "Email service is not configured. Please configure SMTP settings.",
//       });
//     }

//     // Create SMTP transporter.
//     transporter = nodemailer.createTransport({
//       host: SMTP_HOST,
//       port: Number(SMTP_PORT),
//       secure:
//         String(SMTP_SECURE).toLowerCase() === "true",
//       auth: {
//         user: SMTP_USER,
//         pass: SMTP_PASS,
//       },
//     });

//     const fromAddress = SMTP_FROM_EMAIL || SMTP_USER;
//     const fromName = SMTP_FROM_NAME || "TechBy Recruitment";

//     // Build email.
//     const { html, text } = buildRequirementEmail({
//       job,
//       jobUrl,
//     });

//     const sent = [];
//     const failed = [];

//     // Send separate emails to protect recipient privacy.
//     for (const recipient of cleanRecipients) {
//       try {
//         await transporter.sendMail({
//           from: {
//             name: fromName,
//             address: fromAddress,
//           },

//           to: recipient,

//           // CC is visible to recipients.
//           // Keep empty for private vendor distribution.
//           cc: cleanCC.length ? cleanCC : undefined,

//           subject: String(subject).trim(),

//           html,
//           text,

//           // Embed backend logo inside the email.
//           attachments: [
//             {
//               filename: "techby-logo.png",
//               path: LOGO_PATH,
//               cid: LOGO_CID,
//               contentDisposition: "inline",
//             },
//           ],
//         });

//         sent.push(recipient);
//       } catch (sendError) {
//         console.error(
//           `Requirement email failed for ${recipient}:`,
//           sendError.message
//         );

//         failed.push({
//           email: recipient,
//           reason: "Email could not be sent.",
//         });
//       }
//     }

//     const allSucceeded = failed.length === 0;

//     return res.status(allSucceeded ? 200 : 207).json({
//       success: sent.length > 0,

//       message: allSucceeded
//         ? `Requirement email sent successfully to ${sent.length} recipient(s).`
//         : `Sent to ${sent.length} recipient(s); ${failed.length} email(s) failed.`,

//       sentCount: sent.length,
//       failedCount: failed.length,
//       sent,
//       failed,
//     });
//   } catch (error) {
//     console.error(
//       "Send requirement mail error:",
//       error
//     );

//     return res.status(500).json({
//       success: false,
//       message: "Unable to send requirement emails. Please try again.",
//     });
//   } finally {
//     if (transporter) {
//       transporter.close();
//     }
//   }
// };





const mongoose = require("mongoose");
const nodemailer = require("nodemailer");
const path = require("path");
const fs = require("fs");

const JobRequirement = require("../models/JobRequirement");

// ==========================================
// LOGO CONFIGURATION
// ==========================================

const LOGO_PATH = path.join(
  __dirname,
  "../assets/techby-logo.png"
);

const LOGO_CID = "techbylogo";

// ==========================================
// HELPERS
// ==========================================

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    String(email || "").trim()
  );

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const formatList = (value) => {
  if (Array.isArray(value)) {
    return value.length
      ? value.map((item) => String(item)).join(", ")
      : "Not specified";
  }

  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }

  return String(value);
};

const parseEmails = (value) => {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value
        .map((email) =>
          String(email || "").trim().toLowerCase()
        )
        .filter(Boolean)
    ),
  ];
};

// ==========================================
// REQUIREMENT SMTP TRANSPORTER
// Shared SMTP host, port and security
// Separate requirement distribution credentials
// ==========================================

const createRequirementTransporter = () => {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
  } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error("Requirement SMTP configuration is incomplete.");
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 465),
    secure:
      String(SMTP_SECURE).toLowerCase() === "true",

    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
};

// ==========================================
// GET ALL JOB REQUIREMENTS
// ADMIN ONLY
// ==========================================

exports.getRequirementMailJobs = async (req, res) => {
  try {
    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const filter = {};

    if (
      req.query.status &&
      ["Active", "On Hold", "Closed"].includes(req.query.status)
    ) {
      filter.status = req.query.status;
    }

    // Search jobs.
    if (req.query.search?.trim()) {
      const search = req.query.search.trim().slice(0, 100);

      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { jobTitle: { $regex: safeSearch, $options: "i" } },
        { clientName: { $regex: safeSearch, $options: "i" } },
        { vendorName: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
        { requiredSkills: { $regex: safeSearch, $options: "i" } },
        { recruiterName: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const [jobs, total] = await Promise.all([
      JobRequirement.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-__v")
        .lean(),

      JobRequirement.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      jobs,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin requirement mail jobs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve job requirements.",
    });
  }
};

// ==========================================
// BUILD REQUIREMENT EMAIL
// ==========================================

const buildRequirementEmail = ({ job, jobUrl }) => {
  const jobTitle = escapeHtml(
    job.jobTitle || "Not specified"
  );

  const visaType = escapeHtml(formatList(job.visaType));
  const taxTerm = escapeHtml(formatList(job.taxTerm));
  const location = escapeHtml(job.location || "Not specified");
  const workMode = escapeHtml(job.workMode || "Not specified");

  const safeJobUrl = escapeHtml(jobUrl);

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${jobTitle}</title>
</head>

<body style="
  margin:0;
  padding:25px 12px;
  background-color:#f1f5f9;
  font-family:Arial,Helvetica,sans-serif;
  color:#1e293b;
">

  <table
    role="presentation"
    width="100%"
    cellspacing="0"
    cellpadding="0"
    border="0"
    style="background:#f1f5f9;padding:20px 0;"
  >
    <tr>
      <td align="center">

        <table
          role="presentation"
          width="100%"
          cellspacing="0"
          cellpadding="0"
          border="0"
          style="
            max-width:580px;
            background:#ffffff;
            border:1px solid #e2e8f0;
            border-radius:14px;
            overflow:hidden;
          "
        >

          <tr>
            <td style="
              background:#064e3b;
              padding:28px 25px;
              text-align:center;
            ">

              <img
                src="cid:${LOGO_CID}"
                alt="TechBy"
                width="160"
                style="
                  display:block;
                  width:160px;
                  max-width:100%;
                  height:auto;
                  margin:0 auto 18px;
                  border:0;
                "
              />

              <p style="
                margin:0;
                font-size:11px;
                letter-spacing:2px;
                color:#a7f3d0;
                font-weight:bold;
              ">
                JOB OPPORTUNITY
              </p>

              <h1 style="
                margin:13px 0 0;
                font-size:24px;
                color:#ffffff;
              ">
                ${jobTitle}
              </h1>

            </td>
          </tr>

          <tr>
            <td style="padding:28px 25px;">

              <h2 style="
                margin:0 0 18px;
                font-size:17px;
                color:#065f46;
              ">
                Job Details
              </h2>

              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
                border="0"
                style="
                  width:100%;
                  border-collapse:collapse;
                  font-size:14px;
                "
              >

                <tr>
                  <td style="width:38%;padding:14px 12px;background:#f8fafc;color:#64748b;border-bottom:1px solid #e2e8f0;">
                    Job Title
                  </td>
                  <td style="padding:14px 12px;color:#0f172a;font-weight:bold;border-bottom:1px solid #e2e8f0;">
                    ${jobTitle}
                  </td>
                </tr>

                <tr>
                  <td style="padding:14px 12px;background:#f8fafc;color:#64748b;border-bottom:1px solid #e2e8f0;">
                    Visa Type
                  </td>
                  <td style="padding:14px 12px;color:#0f172a;font-weight:bold;border-bottom:1px solid #e2e8f0;">
                    ${visaType}
                  </td>
                </tr>

                <tr>
                  <td style="padding:14px 12px;background:#f8fafc;color:#64748b;border-bottom:1px solid #e2e8f0;">
                    Tax Term
                  </td>
                  <td style="padding:14px 12px;color:#0f172a;font-weight:bold;border-bottom:1px solid #e2e8f0;">
                    ${taxTerm}
                  </td>
                </tr>

                <tr>
                  <td style="padding:14px 12px;background:#f8fafc;color:#64748b;border-bottom:1px solid #e2e8f0;">
                    Location
                  </td>
                  <td style="padding:14px 12px;color:#0f172a;font-weight:bold;border-bottom:1px solid #e2e8f0;">
                    ${location}
                  </td>
                </tr>

                <tr>
                  <td style="padding:14px 12px;background:#f8fafc;color:#64748b;">
                    Work Mode
                  </td>
                  <td style="padding:14px 12px;color:#0f172a;font-weight:bold;">
                    ${workMode}
                  </td>
                </tr>

              </table>

              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
                border="0"
                style="margin-top:30px;"
              >
                <tr>

                  <td align="center" width="50%" style="padding:5px;">
                    <a
                      href="${safeJobUrl}"
                      target="_blank"
                      style="
                        display:block;
                        padding:15px 10px;
                        background:#047857;
                        color:#ffffff;
                        text-decoration:none;
                        font-size:14px;
                        font-weight:bold;
                        border-radius:8px;
                        text-align:center;
                      "
                    >
                      View Job
                    </a>
                  </td>

                  <td align="center" width="50%" style="padding:5px;">
                    <a
                      href="${safeJobUrl}"
                      target="_blank"
                      style="
                        display:block;
                        padding:15px 10px;
                        background:#0f172a;
                        color:#ffffff;
                        text-decoration:none;
                        font-size:14px;
                        font-weight:bold;
                        border-radius:8px;
                        text-align:center;
                      "
                    >
                      Apply Now
                    </a>
                  </td>

                </tr>
              </table>

            </td>
          </tr>

          <tr>
            <td style="
              padding:22px 20px;
              background:#f8fafc;
              border-top:1px solid #e2e8f0;
              text-align:center;
            ">

              <p style="margin:0;font-size:14px;font-weight:bold;color:#065f46;">
                Recruitment Team
              </p>

              <p style="margin:7px 0 0;font-size:11px;color:#94a3b8;">
                Connecting Talent with Opportunities
              </p>

              <p style="margin:10px 0 0;font-size:11px;">
                <a href="https://techby.in" target="_blank" style="color:#047857;text-decoration:none;">
                  techby.in
                </a>
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;

  const text = `
JOB DETAILS

Job Title: ${job.jobTitle || "Not specified"}
Visa Type: ${formatList(job.visaType)}
Tax Term: ${formatList(job.taxTerm)}
Location: ${job.location || "Not specified"}
Work Mode: ${job.workMode || "Not specified"}

View Job: ${jobUrl}
Apply Now: ${jobUrl}

Recruitment Team
Connecting Talent with Opportunities
https://techby.in
  `.trim();

  return { html, text };
};

// ==========================================
// SEND REQUIREMENT EMAILS
// ADMIN ONLY
// ==========================================

exports.sendRequirementMail = async (req, res) => {
  let transporter;

  try {
    const {
      jobId,
      recipients,
      cc = [],
      subject,
    } = req.body || {};

    // ======================================
    // 1. VALIDATE JOB ID
    // ======================================

    if (
      !jobId ||
      !mongoose.Types.ObjectId.isValid(jobId)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid job ID is required.",
      });
    }

    // ======================================
    // 2. VALIDATE RECIPIENTS
    // ======================================

    if (
      !Array.isArray(recipients) ||
      recipients.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one recipient email.",
      });
    }

    if (recipients.length > 100) {
      return res.status(400).json({
        success: false,
        message: "You can send to a maximum of 100 recipients at a time.",
      });
    }

    const cleanRecipients = parseEmails(recipients);

    const invalidRecipients = cleanRecipients.filter(
      (email) => !isValidEmail(email)
    );

    if (!cleanRecipients.length || invalidRecipients.length) {
      return res.status(400).json({
        success: false,
        message: "One or more recipient email addresses are invalid.",
        invalidEmails: invalidRecipients,
      });
    }

    // ======================================
    // 3. VALIDATE CC
    // ======================================

    if (!Array.isArray(cc)) {
      return res.status(400).json({
        success: false,
        message: "CC must be a list of email addresses.",
      });
    }

    if (cc.length > 20) {
      return res.status(400).json({
        success: false,
        message: "You can add a maximum of 20 CC addresses.",
      });
    }

    const cleanCC = parseEmails(cc);

    const invalidCC = cleanCC.filter(
      (email) => !isValidEmail(email)
    );

    if (invalidCC.length) {
      return res.status(400).json({
        success: false,
        message: "One or more CC email addresses are invalid.",
        invalidEmails: invalidCC,
      });
    }

    // ======================================
    // 4. VALIDATE SUBJECT
    // ======================================

    if (!subject || !String(subject).trim()) {
      return res.status(400).json({
        success: false,
        message: "Email subject is required.",
      });
    }

    if (String(subject).length > 200) {
      return res.status(400).json({
        success: false,
        message: "Email subject cannot exceed 200 characters.",
      });
    }

    // ======================================
    // 5. FETCH JOB
    // ======================================

    const job = await JobRequirement.findById(jobId).lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job requirement not found.",
      });
    }

    // ======================================
    // 6. CHECK LOGO
    // ======================================

    if (!fs.existsSync(LOGO_PATH)) {
      console.error("TechBy email logo not found:", LOGO_PATH);

      return res.status(500).json({
        success: false,
        message: "Email logo is missing from the backend assets folder.",
      });
    }

    // ======================================
    // 7. JOB URL
    // ======================================

    const baseUrl = (
      process.env.FRONTEND_URL || "https://techby.in"
    ).replace(/\/+$/, "");

    const jobUrl = `${baseUrl}/jobs/${job._id}`;

    // ======================================
    // 8. CREATE REQUIREMENT TRANSPORTER
    // ======================================

    transporter = createRequirementTransporter();

    const fromAddress =
      process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER;

    const fromName =
      process.env.SMTP_FROM_NAME || "TechBy Recruitment";

    // ======================================
    // 9. BUILD EMAIL
    // ======================================

    const { html, text } = buildRequirementEmail({
      job,
      jobUrl,
    });

    const sent = [];
    const failed = [];

    // ======================================
    // 10. SEND SEPARATE EMAILS
    // ======================================

    for (const recipient of cleanRecipients) {
      try {
        await transporter.sendMail({
          from: {
            name: fromName,
            address: fromAddress,
          },

          to: recipient,

          cc: cleanCC.length ? cleanCC : undefined,

          subject: String(subject).trim(),

          html,
          text,

          attachments: [
            {
              filename: "techby-logo.png",
              path: LOGO_PATH,
              cid: LOGO_CID,
              contentDisposition: "inline",
            },
          ],
        });

        sent.push(recipient);
      } catch (sendError) {
        console.error(
          `Requirement email failed for ${recipient}:`,
          sendError.message
        );

        failed.push({
          email: recipient,
          reason: "Email could not be sent.",
        });
      }
    }

    // ======================================
    // 11. RESPONSE
    // ======================================

    const allSucceeded = failed.length === 0;

    return res.status(allSucceeded ? 200 : 207).json({
      success: sent.length > 0,

      message: allSucceeded
        ? `Requirement email sent successfully to ${sent.length} recipient(s).`
        : `Sent to ${sent.length} recipient(s); ${failed.length} email(s) failed.`,

      sentCount: sent.length,
      failedCount: failed.length,
      sent,
      failed,
    });
  } catch (error) {
    console.error("Send requirement mail error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Unable to send requirement emails. Please try again.",
    });
  } finally {
    if (transporter) {
      transporter.close();
    }
  }
};
