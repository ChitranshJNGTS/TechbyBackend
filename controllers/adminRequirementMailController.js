// const mongoose = require("mongoose");
// const nodemailer = require("nodemailer");
// const path = require("path");
// const fs = require("fs");
// const JobRequirement = require("../models/JobRequirement");

// // ==========================================
// // SMTP CONFIGURATION
// // ==========================================

// const EXPECTED_SMTP_EMAIL = "jobupdates@techby.in";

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
// // SMTP ENVIRONMENT CONFIGURATION
// // ==========================================

// const getSMTPConfig = () => {
//   return {
//     host: process.env.SMTP_HOST?.trim(),
//     port: Number(process.env.SMTP_PORT || 465),
//     secure:
//       String(process.env.SMTP_SECURE || "true")
//         .trim()
//         .toLowerCase() === "true",

//     user: process.env.SMTP_USER?.trim(),
//     pass: process.env.SMTP_PASS,

//     fromEmail:
//       process.env.SMTP_FROM_EMAIL?.trim(),

//     fromName:
//       process.env.SMTP_FROM_NAME?.trim() ||
//       "TechBy Recruitment",
//   };
// };

// // ==========================================
// // SAFE SMTP DIAGNOSTICS
// // ==========================================

// const getSMTPDiagnostics = (config) => ({
//   host: config.host || "MISSING",
//   port: config.port,
//   secure: config.secure,
//   username: config.user || "MISSING",
//   fromEmail: config.fromEmail || "MISSING",
//   passwordLoaded: Boolean(config.pass),
//   passwordLength: config.pass
//     ? config.pass.length
//     : 0,
// });

// // ==========================================
// // VALIDATE SMTP CONFIGURATION
// // ==========================================

// const validateSMTPConfig = (config) => {
//   if (!config.host) {
//     return "SMTP_HOST is missing.";
//   }

//   if (!config.user) {
//     return "SMTP_USER is missing.";
//   }

//   if (!config.pass) {
//     return "SMTP_PASS is missing.";
//   }

//   if (!config.fromEmail) {
//     return "SMTP_FROM_EMAIL is missing.";
//   }

//   if (
//     config.user.toLowerCase() !== EXPECTED_SMTP_EMAIL
//   ) {
//     return `Incorrect SMTP_USER. Expected ${EXPECTED_SMTP_EMAIL}.`;
//   }

//   if (
//     config.fromEmail.toLowerCase() !== EXPECTED_SMTP_EMAIL
//   ) {
//     return `Incorrect SMTP_FROM_EMAIL. Expected ${EXPECTED_SMTP_EMAIL}.`;
//   }

//   if (!isValidEmail(config.user)) {
//     return "SMTP_USER is not a valid email address.";
//   }

//   if (!isValidEmail(config.fromEmail)) {
//     return "SMTP_FROM_EMAIL is not a valid email address.";
//   }

//   if (![465, 587].includes(config.port)) {
//     return "SMTP_PORT must be 465 or 587.";
//   }

//   if (config.port === 465 && !config.secure) {
//     return "SMTP port 465 requires secure=true.";
//   }

//   if (config.port === 587 && config.secure) {
//     return "SMTP port 587 normally requires secure=false (STARTTLS).";
//   }

//   return null;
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

//     if (
//       req.query.status &&
//       ["Active", "On Hold", "Closed"].includes(
//         req.query.status
//       )
//     ) {
//       filter.status = req.query.status;
//     }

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
//       error.message
//     );

//     return res.status(500).json({
//       success: false,
//       message: "Unable to retrieve job requirements.",
//     });
//   }
// };

// // ==========================================
// // BUILD REQUIREMENT EMAIL
// // ==========================================

// const buildRequirementEmail = ({ job, jobUrl }) => {
//   const jobTitle = escapeHtml(job.jobTitle || "Job Opportunity");
//   const visaType = escapeHtml(formatList(job.visaType));
//   const taxTerm = escapeHtml(formatList(job.taxTerm));
//   const location = escapeHtml(job.location || "Not specified");
//   const workMode = escapeHtml(job.workMode || "Not specified");

//   // Supports common pay field names
//   const rawPayRate =
//     job.payRate ??
//     job.rate ??
//     job.salaryRange ??
//     job.salary ??
//     "Not specified";

//   const payRate = escapeHtml(
//     typeof rawPayRate === "object"
//       ? formatList(rawPayRate)
//       : String(rawPayRate)
//   );

//   const safeJobUrl = escapeHtml(jobUrl);

//   const details = [
//     ["Job Title", jobTitle],
//     ["Pay Rate", payRate],
//     ["Location", location],
//     ["Work Mode", workMode],
//     ["Visa Type", visaType],
//     ["Tax Term", taxTerm],
//   ];

//   const detailRows = details
//     .map(
//       ([label, value]) => `
//         <tr>
//           <td style="
//             padding:14px 16px;
//             width:36%;
//             color:#64748b;
//             font-size:13px;
//             font-weight:600;
//             border-bottom:1px solid #e9eef3;
//             background:#f8fafc;
//           ">${label}</td>
//           <td style="
//             padding:14px 16px;
//             color:#1e293b;
//             font-size:14px;
//             font-weight:600;
//             border-bottom:1px solid #e9eef3;
//           ">${value}</td>
//         </tr>
//       `
//     )
//     .join("");

//   const html = `
// <!DOCTYPE html>
// <html>
// <head>
//   <meta charset="UTF-8">
//   <meta name="viewport" content="width=device-width, initial-scale=1.0">
//   <title>${jobTitle}</title>
// </head>

// <body style="
//   margin:0;
//   padding:0;
//   background:#f1f5f9;
//   font-family:Arial,Helvetica,sans-serif;
//   color:#1e293b;
// ">

// <table width="100%" cellpadding="0" cellspacing="0" border="0"
//   style="background:#f1f5f9;padding:35px 12px;">
//   <tr>
//     <td align="center">

//       <table width="100%" cellpadding="0" cellspacing="0" border="0"
//         style="
//           max-width:620px;
//           background:#ffffff;
//           border-radius:12px;
//           overflow:hidden;
//           border:1px solid #e2e8f0;
//         ">

//         <!-- HEADER -->
//         <tr>
//           <td align="center" style="
//             background:#064e3b;
//             padding:30px 24px;
//           ">

//             <img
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

//             <p style="
//               margin:0;
//               color:#a7f3d0;
//               font-size:11px;
//               font-weight:bold;
//               letter-spacing:2px;
//               text-transform:uppercase;
//             ">
//               TechBy Recruitment
//             </p>

//             <h1 style="
//               margin:12px 0 0;
//               color:#ffffff;
//               font-size:25px;
//               line-height:1.4;
//               font-weight:700;
//             ">
//               ${jobTitle}
//             </h1>

//             <p style="
//               margin:12px 0 0;
//               color:#d1fae5;
//               font-size:13px;
//             ">
//               New Career Opportunity
//             </p>

//           </td>
//         </tr>

//         <!-- INTRODUCTION -->
//         <tr>
//           <td style="padding:30px 28px 18px;">

//             <h2 style="
//               margin:0 0 12px;
//               font-size:19px;
//               color:#0f172a;
//             ">
//               Job Opportunity
//             </h2>

//             <p style="
//               margin:0;
//               color:#64748b;
//               font-size:14px;
//               line-height:1.8;
//             ">
//               Please find the job requirement below. Review the
//               details and share suitable candidate profiles
//               for this opportunity.
//             </p>

//           </td>
//         </tr>

//         <!-- JOB DETAILS -->
//         <tr>
//           <td style="padding:12px 28px 25px;">

//             <table width="100%" cellpadding="0" cellspacing="0"
//               border="0"
//               style="
//                 border:1px solid #e2e8f0;
//                 border-radius:8px;
//                 overflow:hidden;
//                 border-collapse:collapse;
//               ">

//               ${detailRows}

//             </table>

//           </td>
//         </tr>

//         <!-- CTA -->
//         <tr>
//           <td align="center" style="padding:0 28px 32px;">

//             <p style="
//               margin:0 0 18px;
//               color:#475569;
//               font-size:13px;
//               line-height:1.7;
//             ">
//               Interested in this requirement?
//               Visit TechBy to review the opportunity.
//             </p>

//             <table cellpadding="0" cellspacing="0" border="0">
//               <tr>
//                 <td align="center" style="
//                   background:#047857;
//                   border-radius:7px;
//                 ">
//                   <a href="${safeJobUrl}" target="_blank"
//                     style="
//                       display:inline-block;
//                       padding:15px 34px;
//                       color:#ffffff;
//                       text-decoration:none;
//                       font-size:14px;
//                       font-weight:bold;
//                     ">
//                     View Job & Apply
//                   </a>
//                 </td>
//               </tr>
//             </table>

//             <p style="
//               margin:18px 0 0;
//               color:#94a3b8;
//               font-size:11px;
//               line-height:1.6;
//             ">
//               Please refer to the job link for additional information.
//             </p>

//           </td>
//         </tr>

//         <!-- FOOTER -->
//         <tr>
//           <td align="center" style="
//             background:#f8fafc;
//             border-top:1px solid #e2e8f0;
//             padding:25px 20px;
//           ">

//             <p style="
//               margin:0;
//               color:#065f46;
//               font-size:15px;
//               font-weight:bold;
//             ">
//               TechBy Recruitment Team
//             </p>

//             <p style="
//               margin:8px 0;
//               color:#64748b;
//               font-size:12px;
//             ">
//               Connecting Talent with Opportunities
//             </p>

//             <a href="https://techby.in" target="_blank"
//               style="
//                 color:#047857;
//                 font-size:12px;
//                 text-decoration:none;
//                 font-weight:bold;
//               ">
//               www.techby.in
//             </a>

//             <p style="
//               margin:15px 0 0;
//               color:#94a3b8;
//               font-size:10px;
//             ">
//               This email was sent by TechBy Recruitment.
//             </p>

//           </td>
//         </tr>

//       </table>

//     </td>
//   </tr>
// </table>

// </body>
// </html>
// `;

//   const text = `
// TECHBY RECRUITMENT
// NEW JOB OPPORTUNITY

// Job Title: ${job.jobTitle || "Not specified"}
// Pay Rate: ${typeof rawPayRate === "object" ? formatList(rawPayRate) : rawPayRate}
// Location: ${job.location || "Not specified"}
// Work Mode: ${job.workMode || "Not specified"}
// Visa Type: ${formatList(job.visaType)}
// Tax Term: ${formatList(job.taxTerm)}

// View Job & Apply:
// ${jobUrl}

// TechBy Recruitment Team
// Connecting Talent with Opportunities
// https://techby.in
// `.trim();

//   return { html, text };
// };


// // ==========================================
// // SEND REQUIREMENT EMAILS
// // ADMIN ONLY
// // ==========================================

// exports.sendRequirementMail = async (req, res) => {
//   let transporter;

//   const requestId = new mongoose.Types.ObjectId().toString();

//   console.log("\n====================================");
//   console.log("REQUIREMENT EMAIL API CALLED");
//   console.log("Request ID:", requestId);
//   console.log("Time:", new Date().toISOString());
//   console.log("====================================");

//   try {
//     const {
//       jobId,
//       recipients,
//       cc = [],
//       subject,
//     } = req.body || {};

//     // ======================================
//     // VALIDATE JOB ID
//     // ======================================

//     if (
//       !jobId ||
//       !mongoose.Types.ObjectId.isValid(jobId)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "A valid job ID is required.",
//       });
//     }

//     // ======================================
//     // VALIDATE RECIPIENTS
//     // ======================================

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

//     // ======================================
//     // VALIDATE CC
//     // ======================================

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

//     // ======================================
//     // VALIDATE SUBJECT
//     // ======================================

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

//     // ======================================
//     // SMTP CONFIGURATION
//     // ======================================

//     const smtpConfig = getSMTPConfig();

//     console.log(
//       "SMTP DIAGNOSTICS:",
//       getSMTPDiagnostics(smtpConfig)
//     );

//     const smtpValidationError =
//       validateSMTPConfig(smtpConfig);

//     if (smtpValidationError) {
//       console.error("SMTP CONFIGURATION ERROR:", {
//         requestId,
//         message: smtpValidationError,
//       });

//       return res.status(500).json({
//         success: false,
//         message: smtpValidationError,
//         requestId,
//       });
//     }

//     // ======================================
//     // FETCH JOB
//     // ======================================

//     const job = await JobRequirement.findById(jobId).lean();

//     if (!job) {
//       return res.status(404).json({
//         success: false,
//         message: "Job requirement not found.",
//       });
//     }

//     // ======================================
//     // CHECK LOGO
//     // ======================================

//     const logoExists = fs.existsSync(LOGO_PATH);

//     console.log("LOGO DIAGNOSTICS:", {
//       logoPath: LOGO_PATH,
//       logoExists,
//     });

//     if (!logoExists) {
//       return res.status(500).json({
//         success: false,
//         message: "Email logo is missing from the backend assets folder.",
//       });
//     }

//     // ======================================
//     // JOB URL
//     // ======================================

//     const baseUrl = (
//       process.env.FRONTEND_URL || "https://techby.in"
//     ).replace(/\/+$/, "");

//     const jobUrl = `${baseUrl}/jobs/${job._id}`;

//     // ======================================
//     // CREATE TRANSPORTER
//     // ======================================

//     transporter = nodemailer.createTransport({
//       host: smtpConfig.host,
//       port: smtpConfig.port,
//       secure: smtpConfig.secure,

//       auth: {
//         user: smtpConfig.user,
//         pass: smtpConfig.pass,
//       },

//       connectionTimeout: 15000,
//       greetingTimeout: 15000,
//       socketTimeout: 20000,
//     });

//     // ======================================
//     // VERIFY SMTP AUTHENTICATION
//     // ======================================

//     console.log("VERIFYING SMTP:", {
//       requestId,
//       username: smtpConfig.user,
//     });

//     try {
//       await transporter.verify();

//       console.log("SMTP AUTHENTICATION SUCCESSFUL:", {
//         requestId,
//         username: smtpConfig.user,
//       });
//     } catch (smtpError) {
//       console.error("SMTP AUTHENTICATION FAILED:", {
//         requestId,
//         username: smtpConfig.user,
//         code: smtpError.code,
//         responseCode: smtpError.responseCode,
//         command: smtpError.command,
//         message: smtpError.message,
//       });

//       return res.status(500).json({
//         success: false,
//         message: "SMTP authentication failed. Verify the jobupdates@techby.in mailbox password and SMTP access.",
//         requestId,
//         smtpError: {
//           code: smtpError.code || null,
//           responseCode: smtpError.responseCode || null,
//           command: smtpError.command || null,
//         },
//       });
//     }

//     // ======================================
//     // EMAIL SENDER
//     // ======================================

//     const fromAddress = EXPECTED_SMTP_EMAIL;
//     const fromName = smtpConfig.fromName;

//     // ======================================
//     // BUILD EMAIL
//     // ======================================

//     const { html, text } = buildRequirementEmail({
//       job,
//       jobUrl,
//     });

//     const sent = [];
//     const failed = [];

//     console.log("EMAIL SENDING STARTED:", {
//       requestId,
//       recipientCount: cleanRecipients.length,
//       ccCount: cleanCC.length,
//       jobId,
//       sender: fromAddress,
//       subject: String(subject).trim(),
//     });

//     // ======================================
//     // SEND INDIVIDUAL EMAILS
//     // ======================================

//     for (const recipient of cleanRecipients) {
//       try {
//         console.log("SENDING EMAIL:", {
//           requestId,
//           recipient,
//           sender: fromAddress,
//         });

//         const info = await transporter.sendMail({
//           from: {
//             name: fromName,
//             address: fromAddress,
//           },

//           to: recipient,

//           cc: cleanCC.length ? cleanCC : undefined,

//           subject: String(subject).trim(),

//           html,
//           text,

//           attachments: [
//             {
//               filename: "techby-logo.png",
//               path: LOGO_PATH,
//               cid: LOGO_CID,
//               contentDisposition: "inline",
//             },
//           ],
//         });

//         console.log("EMAIL SENT:", {
//           requestId,
//           recipient,
//           messageId: info.messageId,
//           response: info.response,
//         });

//         sent.push(recipient);
//       } catch (sendError) {
//         console.error("EMAIL DELIVERY FAILED:", {
//           requestId,
//           recipient,
//           code: sendError.code,
//           responseCode: sendError.responseCode,
//           command: sendError.command,
//           message: sendError.message,
//         });

//         failed.push({
//           email: recipient,
//           reason: "Email could not be sent.",
//           code: sendError.code || null,
//           responseCode: sendError.responseCode || null,
//         });
//       }
//     }

//     // ======================================
//     // RESPONSE
//     // ======================================

//     const allSucceeded = failed.length === 0;

//     console.log("EMAIL SENDING COMPLETED:", {
//       requestId,
//       sender: fromAddress,
//       sentCount: sent.length,
//       failedCount: failed.length,
//     });

//     return res.status(allSucceeded ? 200 : 207).json({
//       success: sent.length > 0,

//       message: allSucceeded
//         ? `Requirement email sent successfully to ${sent.length} recipient(s).`
//         : `Sent to ${sent.length} recipient(s); ${failed.length} email(s) failed.`,

//       requestId,
//       sentCount: sent.length,
//       failedCount: failed.length,
//       sent,
//       failed,
//     });
//   } catch (error) {
//     console.error("SEND REQUIREMENT MAIL ERROR:", {
//       requestId,
//       code: error.code,
//       message: error.message,
//       stack: error.stack,
//     });

//     return res.status(500).json({
//       success: false,
//       message: "Unable to send requirement emails. Please try again.",
//       requestId,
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
// REQUIREMENT SMTP CONFIGURATION
// ==========================================

const getSMTPConfig = () => {
  const user = String(
    process.env.REQUIREMENT_SMTP_USER || ""
  ).trim();

  return {
    host: String(process.env.SMTP_HOST || "").trim(),

    port: Number(process.env.SMTP_PORT || 465),

    secure:
      String(process.env.SMTP_SECURE || "true")
        .trim()
        .toLowerCase() === "true",

    user,

    pass: process.env.REQUIREMENT_SMTP_PASS,

    fromEmail: user,

    fromName:
      process.env.REQUIREMENT_FROM_NAME?.trim() ||
      "TechBy Recruitment",
  };
};

// ==========================================
// SAFE SMTP DIAGNOSTICS
// ==========================================

const getSMTPDiagnostics = (config) => ({
  host: config.host || "MISSING",
  port: config.port,
  secure: config.secure,
  username: config.user || "MISSING",
  fromEmail: config.fromEmail || "MISSING",
  passwordLoaded: Boolean(config.pass),
});

// ==========================================
// VALIDATE SMTP CONFIGURATION
// ==========================================

const validateSMTPConfig = (config) => {
  if (!config.host) {
    return "SMTP_HOST is missing.";
  }

  if (!config.user) {
    return "REQUIREMENT_SMTP_USER is missing.";
  }

  if (!config.pass) {
    return "REQUIREMENT_SMTP_PASS is missing.";
  }

  if (!config.fromEmail) {
    return "Requirement sender email is missing.";
  }

  if (!isValidEmail(config.user)) {
    return "REQUIREMENT_SMTP_USER is not a valid email address.";
  }

  if (!isValidEmail(config.fromEmail)) {
    return "Requirement sender email is invalid.";
  }

  if (
    config.user.toLowerCase() !==
    config.fromEmail.toLowerCase()
  ) {
    return "Requirement sender email must match REQUIREMENT_SMTP_USER.";
  }

  if (![465, 587].includes(config.port)) {
    return "SMTP_PORT must be 465 or 587.";
  }

  if (config.port === 465 && !config.secure) {
    return "SMTP port 465 requires secure=true.";
  }

  if (config.port === 587 && config.secure) {
    return "SMTP port 587 normally requires secure=false (STARTTLS).";
  }

  return null;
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
      ["Active", "On Hold", "Closed"].includes(
        req.query.status
      )
    ) {
      filter.status = req.query.status;
    }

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
    console.error(
      "Admin requirement mail jobs error:",
      error.message
    );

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
    job.jobTitle || "Job Opportunity"
  );

  const visaType = escapeHtml(formatList(job.visaType));
  const taxTerm = escapeHtml(formatList(job.taxTerm));
  const location = escapeHtml(job.location || "Not specified");
  const workMode = escapeHtml(job.workMode || "Not specified");

  const rawPayRate =
    job.payRate ??
    job.rate ??
    job.salaryRange ??
    job.salary ??
    "Not specified";

  const payRate = escapeHtml(
    typeof rawPayRate === "object"
      ? formatList(rawPayRate)
      : String(rawPayRate)
  );

  const safeJobUrl = escapeHtml(jobUrl);

  const details = [
    ["Job Title", jobTitle],
    ["Pay Rate", payRate],
    ["Location", location],
    ["Work Mode", workMode],
    ["Visa Type", visaType],
    ["Tax Term", taxTerm],
  ];

  const detailRows = details
    .map(
      ([label, value]) => `
        <tr>
          <td style="
            padding:14px 16px;
            width:36%;
            color:#64748b;
            font-size:13px;
            font-weight:600;
            border-bottom:1px solid #e9eef3;
            background:#f8fafc;
          ">${label}</td>

          <td style="
            padding:14px 16px;
            color:#1e293b;
            font-size:14px;
            font-weight:600;
            border-bottom:1px solid #e9eef3;
          ">${value}</td>
        </tr>
      `
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${jobTitle}</title>
</head>

<body style="
  margin:0;
  padding:0;
  background:#f1f5f9;
  font-family:Arial,Helvetica,sans-serif;
  color:#1e293b;
">

<table width="100%" cellpadding="0" cellspacing="0" border="0"
  style="background:#f1f5f9;padding:35px 12px;">

  <tr>
    <td align="center">

      <table width="100%" cellpadding="0" cellspacing="0" border="0"
        style="
          max-width:620px;
          background:#ffffff;
          border-radius:12px;
          overflow:hidden;
          border:1px solid #e2e8f0;
        ">

        <!-- HEADER -->

        <tr>
          <td align="center" style="
            background:#064e3b;
            padding:30px 24px;
          ">

            <img
              src="https://res.cloudinary.com/duju3znom/image/upload/v1796648663/Gemini_Generated_Image_m92r5pm92r5pm92r_1.png"
              alt="TechBy Logo"
              width="160"
              style="
                display:block;
                width:160px;
                max-width:100%;
                height:auto;
                border:0;
                outline:none;
                text-decoration:none;
              "
            />

            <p style="
              margin:0;
              color:#a7f3d0;
              font-size:11px;
              font-weight:bold;
              letter-spacing:2px;
              text-transform:uppercase;
            ">
              TechBy Recruitment
            </p>

            <h1 style="
              margin:12px 0 0;
              color:#ffffff;
              font-size:25px;
              line-height:1.4;
              font-weight:700;
            ">
              ${jobTitle}
            </h1>

            <p style="
              margin:12px 0 0;
              color:#d1fae5;
              font-size:13px;
            ">
              New Career Opportunity
            </p>

          </td>
        </tr>

        <!-- INTRODUCTION -->

        <tr>
          <td style="padding:30px 28px 18px;">

            <h2 style="
              margin:0 0 12px;
              font-size:19px;
              color:#0f172a;
            ">
              Job Opportunity
            </h2>

            <p style="
              margin:0;
              color:#64748b;
              font-size:14px;
              line-height:1.8;
            ">
              Please find the job requirement below. Review the
              details and share suitable candidate profiles
              for this opportunity.
            </p>

          </td>
        </tr>

        <!-- JOB DETAILS -->

        <tr>
          <td style="padding:12px 28px 25px;">

            <table width="100%" cellpadding="0" cellspacing="0"
              border="0"
              style="
                border:1px solid #e2e8f0;
                border-radius:8px;
                overflow:hidden;
                border-collapse:collapse;
              ">

              ${detailRows}

            </table>

          </td>
        </tr>

        <!-- CTA -->

        <tr>
          <td align="center" style="padding:0 28px 32px;">

            <p style="
              margin:0 0 18px;
              color:#475569;
              font-size:13px;
              line-height:1.7;
            ">
              Interested in this requirement?
              Visit TechBy to review the opportunity.
            </p>

            <table cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td align="center" style="
                  background:#047857;
                  border-radius:7px;
                ">

                  <a href="${safeJobUrl}" target="_blank"
                    style="
                      display:inline-block;
                      padding:15px 34px;
                      color:#ffffff;
                      text-decoration:none;
                      font-size:14px;
                      font-weight:bold;
                    ">
                    View Job &amp; Apply
                  </a>

                </td>
              </tr>
            </table>

            <p style="
              margin:18px 0 0;
              color:#94a3b8;
              font-size:11px;
              line-height:1.6;
            ">
              Please refer to the job link for additional information.
            </p>

          </td>
        </tr>

        <!-- FOOTER -->

        <tr>
          <td align="center" style="
            background:#f8fafc;
            border-top:1px solid #e2e8f0;
            padding:25px 20px;
          ">

            <p style="
              margin:0;
              color:#065f46;
              font-size:15px;
              font-weight:bold;
            ">
              TechBy Recruitment Team
            </p>

            <p style="
              margin:8px 0;
              color:#64748b;
              font-size:12px;
            ">
              Connecting Talent with Opportunities
            </p>

            <a href="https://techby.in" target="_blank"
              style="
                color:#047857;
                font-size:12px;
                text-decoration:none;
                font-weight:bold;
              ">
              www.techby.in
            </a>

            <p style="
              margin:15px 0 0;
              color:#94a3b8;
              font-size:10px;
            ">
              This email was sent by TechBy Recruitment.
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
TECHBY RECRUITMENT
NEW JOB OPPORTUNITY

Job Title: ${job.jobTitle || "Not specified"}
Pay Rate: ${
    typeof rawPayRate === "object"
      ? formatList(rawPayRate)
      : rawPayRate
  }
Location: ${job.location || "Not specified"}
Work Mode: ${job.workMode || "Not specified"}
Visa Type: ${formatList(job.visaType)}
Tax Term: ${formatList(job.taxTerm)}

View Job & Apply:
${jobUrl}

TechBy Recruitment Team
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

  const requestId = new mongoose.Types.ObjectId().toString();

  console.log("\n====================================");
  console.log("REQUIREMENT EMAIL API CALLED");
  console.log("Request ID:", requestId);
  console.log("Time:", new Date().toISOString());
  console.log("====================================");

  try {
    const {
      jobId,
      recipients,
      cc = [],
      subject,
    } = req.body || {};

    // ======================================
    // VALIDATE JOB ID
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
    // VALIDATE RECIPIENTS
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

    if (
      !cleanRecipients.length ||
      invalidRecipients.length
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more recipient email addresses are invalid.",
        invalidEmails: invalidRecipients,
      });
    }

    // ======================================
    // VALIDATE CC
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
    // VALIDATE SUBJECT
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
    // REQUIREMENT SMTP CONFIGURATION
    // ======================================

    const smtpConfig = getSMTPConfig();

    console.log(
      "REQUIREMENT SMTP DIAGNOSTICS:",
      getSMTPDiagnostics(smtpConfig)
    );

    const smtpValidationError =
      validateSMTPConfig(smtpConfig);

    if (smtpValidationError) {
      console.error("SMTP CONFIGURATION ERROR:", {
        requestId,
        message: smtpValidationError,
      });

      return res.status(500).json({
        success: false,
        message: smtpValidationError,
        requestId,
      });
    }

    // ======================================
    // FETCH JOB
    // ======================================

    const job = await JobRequirement.findById(jobId).lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job requirement not found.",
      });
    }

    // ======================================
    // CHECK LOGO
    // ======================================

    const logoExists = fs.existsSync(LOGO_PATH);

    console.log("LOGO DIAGNOSTICS:", {
      logoPath: LOGO_PATH,
      logoExists,
    });

    if (!logoExists) {
      return res.status(500).json({
        success: false,
        message: "Email logo is missing from the backend assets folder.",
      });
    }

    // ======================================
    // JOB URL
    // ======================================

    const baseUrl = (
      process.env.FRONTEND_URL || "https://techby.in"
    ).replace(/\/+$/, "");

    const jobUrl = `${baseUrl}/jobs/${job._id}`;

    // ======================================
    // CREATE REQUIREMENT TRANSPORTER
    // ======================================

    transporter = nodemailer.createTransport({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,

      auth: {
        user: smtpConfig.user,
        pass: smtpConfig.pass,
      },

      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    // ======================================
    // VERIFY SMTP AUTHENTICATION
    // ======================================

    console.log("VERIFYING REQUIREMENT SMTP:", {
      requestId,
      username: smtpConfig.user,
    });

    try {
      await transporter.verify();

      console.log("REQUIREMENT SMTP AUTHENTICATION SUCCESSFUL:", {
        requestId,
        username: smtpConfig.user,
      });
    } catch (smtpError) {
      console.error("REQUIREMENT SMTP AUTHENTICATION FAILED:", {
        requestId,
        username: smtpConfig.user,
        code: smtpError.code,
        responseCode: smtpError.responseCode,
        command: smtpError.command,
        message: smtpError.message,
      });

      return res.status(500).json({
        success: false,
        message:
          "Requirement email SMTP authentication failed. Verify the REQUIREMENT_SMTP_USER mailbox password and SMTP access.",
        requestId,
        smtpError: {
          code: smtpError.code || null,
          responseCode: smtpError.responseCode || null,
          command: smtpError.command || null,
        },
      });
    }

    // ======================================
    // EMAIL SENDER
    // ======================================

    const fromAddress = smtpConfig.fromEmail;
    const fromName = smtpConfig.fromName;

    // ======================================
    // BUILD EMAIL
    // ======================================

    const { html, text } = buildRequirementEmail({
      job,
      jobUrl,
    });

    const sent = [];
    const failed = [];

    console.log("EMAIL SENDING STARTED:", {
      requestId,
      recipientCount: cleanRecipients.length,
      ccCount: cleanCC.length,
      jobId,
      sender: fromAddress,
      subject: String(subject).trim(),
    });

    // ======================================
    // SEND INDIVIDUAL EMAILS
    // ======================================

    for (const recipient of cleanRecipients) {
      try {
        console.log("SENDING REQUIREMENT EMAIL:", {
          requestId,
          recipient,
          sender: fromAddress,
        });

        const info = await transporter.sendMail({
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

        console.log("EMAIL SENT:", {
          requestId,
          recipient,
          messageId: info.messageId,
          response: info.response,
        });

        sent.push(recipient);
      } catch (sendError) {
        console.error("EMAIL DELIVERY FAILED:", {
          requestId,
          recipient,
          code: sendError.code,
          responseCode: sendError.responseCode,
          command: sendError.command,
          message: sendError.message,
        });

        failed.push({
          email: recipient,
          reason: "Email could not be sent.",
          code: sendError.code || null,
          responseCode: sendError.responseCode || null,
        });
      }
    }

    // ======================================
    // RESPONSE
    // ======================================

    const allSucceeded = failed.length === 0;

    console.log("EMAIL SENDING COMPLETED:", {
      requestId,
      sender: fromAddress,
      sentCount: sent.length,
      failedCount: failed.length,
    });

    return res.status(allSucceeded ? 200 : 207).json({
      success: sent.length > 0,

      message: allSucceeded
        ? `Requirement email sent successfully to ${sent.length} recipient(s).`
        : `Sent to ${sent.length} recipient(s); ${failed.length} email(s) failed.`,

      requestId,
      sentCount: sent.length,
      failedCount: failed.length,
      sent,
      failed,
    });
  } catch (error) {
    console.error("SEND REQUIREMENT MAIL ERROR:", {
      requestId,
      code: error.code,
      message: error.message,
      stack: error.stack,
    });

    return res.status(500).json({
      success: false,
      message: "Unable to send requirement emails. Please try again.",
      requestId,
    });
  } finally {
    if (transporter) {
      transporter.close();
    }
  }
};