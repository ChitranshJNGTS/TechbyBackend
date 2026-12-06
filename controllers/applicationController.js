
// const nodemailer = require("nodemailer");
// const mongoose = require("mongoose");

// const JobRequirement = require("../models/JobRequirement");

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

// // SMTP transporter
// const transporter = nodemailer.createTransport({
//   host: process.env.SMTP_HOST,
//   port: Number(process.env.SMTP_PORT || 465),
//   secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
//   auth: {
//     user: process.env.SMTP_USER,
//     pass: process.env.SMTP_PASS,
//   },
// });

// const submitJobApplication = async (req, res) => {
//   try {
//     const {
//       jobId,
//       fullName,
//       email,
//       phone,
//       currentLocation,
//       visaStatus,
//       experience,
//     } = req.body;

//     // 1. Validate required candidate fields
//     if (
//       !jobId ||
//       !fullName?.trim() ||
//       !email?.trim() ||
//       !phone?.trim() ||
//       !currentLocation?.trim() ||
//       !visaStatus?.trim() ||
//       !experience?.trim()
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please complete all required fields.",
//       });
//     }

//     // 2. Validate MongoDB job ID
//     if (!mongoose.Types.ObjectId.isValid(jobId)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid job ID.",
//       });
//     }

//     const normalizedEmail = email.trim().toLowerCase();

//     // 3. Validate candidate email
//     if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
//       return res.status(400).json({
//         success: false,
//         message: "Please enter a valid email address.",
//       });
//     }

//     // 4. Validate field lengths
//     if (
//       fullName.trim().length > 100 ||
//       normalizedEmail.length > 254 ||
//       phone.trim().length > 30 ||
//       currentLocation.trim().length > 150 ||
//       visaStatus.trim().length > 80 ||
//       experience.trim().length > 50
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "One or more fields exceed the allowed length.",
//       });
//     }

//     // 5. Validate uploaded resume
//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message: "Please upload your resume.",
//       });
//     }

//     const allowedMimeTypes = [
//       "application/pdf",
//       "application/msword",
//       "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
//     ];

//     if (!allowedMimeTypes.includes(req.file.mimetype)) {
//       return res.status(400).json({
//         success: false,
//         message: "Only PDF, DOC and DOCX resumes are accepted.",
//       });
//     }

//     // 6. Fetch job and populate recruiter official work email
//     const job = await JobRequirement.findById(jobId)
//       .populate("recruiterId", "workEmail name")
//       .lean();

//     if (!job) {
//       return res.status(404).json({
//         success: false,
//         message: "This job is no longer available.",
//       });
//     }

//     // 7. Check whether applications are open
//     if (job.status && job.status !== "Active") {
//       return res.status(400).json({
//         success: false,
//         message: "Applications are not currently open for this job.",
//       });
//     }

//     // 8. Get official recruiter work email.
//     // Priority:
//     // a. Populated recruiter's workEmail
//     // b. Job's recruiterWorkEmail
//     // c. Job's workEmail
//     //
//     // Never use recruiterEmail or personal Firebase login email.
//     const recruiterEmail = String(
//       job.recruiterId?.workEmail ||
//       job.recruiterWorkEmail ||
//       job.workEmail ||
//       ""
//     )
//       .trim()
//       .toLowerCase();

//     if (!recruiterEmail) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Recruiter's official work email is unavailable. Please contact the recruiter.",
//       });
//     }

//     // 9. Validate recruiter work email
//     if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recruiterEmail)) {
//       return res.status(400).json({
//         success: false,
//         message: "Recruiter's official work email is invalid.",
//       });
//     }

//     // 10. Prepare job information
//     const jobTitle = job.jobTitle || job.title || "Job Opportunity";
//     const clientName = job.clientName || job.client || "Not specified";
//     const location = job.location || "Not specified";

//     // 11. Escape candidate information for HTML
//     const safeName = escapeHtml(fullName.trim());
//     const safeEmail = escapeHtml(normalizedEmail);
//     const safePhone = escapeHtml(phone.trim());
//     const safeLocation = escapeHtml(currentLocation.trim());
//     const safeVisa = escapeHtml(visaStatus.trim());
//     const safeExperience = escapeHtml(experience.trim());

//     const safeJobTitle = escapeHtml(jobTitle);
//     const safeClient = escapeHtml(clientName);
//     const safeJobLocation = escapeHtml(location);
//     const safeJobId = escapeHtml(String(job._id));

//     // 12. HTML email template
//     const html = `
//       <!DOCTYPE html>
//       <html>
//       <body style="margin:0;padding:25px;background:#f5f7fb;font-family:Arial,sans-serif;color:#334155;">

//         <div style="max-width:650px;margin:auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">

//           <div style="background:#081b17;padding:25px;color:#ffffff;">
//             <h2 style="margin:0;color:#34d399;">TechBy</h2>
//             <p style="margin:8px 0 0;color:#cbd5e1;">
//               New Candidate Application
//             </p>
//           </div>

//           <div style="padding:25px;">

//             <p>Dear Recruitment Team,</p>

//             <p>
//               A candidate has submitted an application through
//               the TechBy recruitment platform.
//             </p>

//             <h3 style="color:#047857;">Job Information</h3>

//             <table style="width:100%;border-collapse:collapse;">
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Position</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeJobTitle}</td>
//               </tr>
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Client</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeClient}</td>
//               </tr>
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Location</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeJobLocation}</td>
//               </tr>
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Job ID</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeJobId}</td>
//               </tr>
//             </table>

//             <h3 style="color:#047857;margin-top:25px;">Candidate Information</h3>

//             <table style="width:100%;border-collapse:collapse;">
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Full Name</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeName}</td>
//               </tr>
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Email</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeEmail}</td>
//               </tr>
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Phone</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safePhone}</td>
//               </tr>
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Current Location</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeLocation}</td>
//               </tr>
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Visa / Work Authorization</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeVisa}</td>
//               </tr>
//               <tr>
//                 <td style="padding:9px;border-bottom:1px solid #eee;"><b>Experience</b></td>
//                 <td style="padding:9px;border-bottom:1px solid #eee;">${safeExperience}</td>
//               </tr>
//             </table>

//             <p style="margin-top:25px;">
//               The candidate's resume is attached to this email.
//             </p>

//             <p>
//               Regards,<br/>
//               <b>TechBy Recruitment Platform</b>
//             </p>

//           </div>

//           <div style="padding:16px 25px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
//             This application was submitted through TechBy.
//             <br/>
//             <a href="https://techby.in" style="color:#059669;">
//               www.techby.in
//             </a>
//           </div>

//         </div>

//       </body>
//       </html>
//     `;

//     // 13. Plain text email
//     const text = `
// NEW CANDIDATE APPLICATION - TECHBY

// JOB DETAILS
// Position: ${jobTitle}
// Client: ${clientName}
// Location: ${location}
// Job ID: ${job._id}

// CANDIDATE DETAILS
// Name: ${fullName.trim()}
// Email: ${normalizedEmail}
// Phone: ${phone.trim()}
// Current Location: ${currentLocation.trim()}
// Visa / Work Authorization: ${visaStatus.trim()}
// Experience: ${experience.trim()}

// Resume is attached.

// Regards,
// TechBy Recruitment Platform
// https://techby.in
//     `;

//     // 14. Send application email to official recruiter work email
//     await transporter.sendMail({
//       from: {
//         name: process.env.APPLICATION_FROM_NAME || "TechBy Recruitment",
//         address: process.env.SMTP_USER,
//       },
//       to: recruiterEmail,
//       replyTo: normalizedEmail,
//       subject: `New Candidate Application - ${jobTitle}`,
//       text,
//       html,
//       attachments: [
//         {
//           filename: String(req.file.originalname || "resume")
//             .replace(/[\r\n]/g, "_"),
//           content: req.file.buffer,
//           contentType: req.file.mimetype,
//         },
//       ],
//     });

//     console.log("Job application email sent:", {
//       jobId: String(job._id),
//       recruiterEmail,
//     });

//     // 15. Success response
//     return res.status(200).json({
//       success: true,
//       message:
//         "Your application has been successfully sent to the recruiter.",
//     });

//   } catch (error) {
//     console.error("Job application email error:", error);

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
// HTML ESCAPE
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

// ==========================================
// APPLICATION EMAIL TRANSPORTER
// Shared SMTP host, port and security
// Separate application email credentials
// ==========================================

const applicationTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure:
    String(process.env.SMTP_SECURE).toLowerCase() === "true",
  auth: {
    user: process.env.APPLICATION_SMTP_USER,
    pass: process.env.APPLICATION_SMTP_PASS,
  },
});

// ==========================================
// SUBMIT JOB APPLICATION
// ==========================================

const submitJobApplication = async (req, res) => {
  try {
    const {
      jobId,
      fullName,
      email,
      phone,
      currentLocation,
      visaStatus,
      experience,
    } = req.body;

    // ======================================
    // 1. VALIDATE REQUIRED FIELDS
    // ======================================

    if (
      !jobId ||
      !fullName?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !currentLocation?.trim() ||
      !visaStatus?.trim() ||
      !experience?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields.",
      });
    }

    // ======================================
    // 2. VALIDATE JOB ID
    // ======================================

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    // ======================================
    // 3. VALIDATE EMAIL
    // ======================================

    const normalizedEmail = email.trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // ======================================
    // 4. VALIDATE FIELD LENGTHS
    // ======================================

    if (
      fullName.trim().length > 100 ||
      normalizedEmail.length > 254 ||
      phone.trim().length > 30 ||
      currentLocation.trim().length > 150 ||
      visaStatus.trim().length > 80 ||
      experience.trim().length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more fields exceed the allowed length.",
      });
    }

    // ======================================
    // 5. VALIDATE RESUME
    // ======================================

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload your resume.",
      });
    }

    const allowedMimeTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "Only PDF, DOC and DOCX resumes are accepted.",
      });
    }

    if (!Buffer.isBuffer(req.file.buffer)) {
      return res.status(400).json({
        success: false,
        message: "Unable to process the uploaded resume.",
      });
    }

    // ======================================
    // 6. FETCH JOB AND RECRUITER
    // ======================================

    const job = await JobRequirement.findById(jobId)
      .populate("recruiterId", "workEmail name")
      .lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "This job is no longer available.",
      });
    }

    // ======================================
    // 7. CHECK JOB STATUS
    // ======================================

    if (
      String(job.status || "Active").toLowerCase() !== "active"
    ) {
      return res.status(400).json({
        success: false,
        message: "Applications are not currently open for this job.",
      });
    }

    // ======================================
    // 8. GET RECRUITER OFFICIAL WORK EMAIL
    // ======================================

    const recruiterEmail = String(
      job.recruiterId?.workEmail ||
        job.recruiterWorkEmail ||
        job.workEmail ||
        ""
    )
      .trim()
      .toLowerCase();

    if (!recruiterEmail) {
      return res.status(400).json({
        success: false,
        message:
          "Recruiter's official work email is unavailable. Please contact the recruiter.",
      });
    }

    if (!emailRegex.test(recruiterEmail)) {
      return res.status(400).json({
        success: false,
        message: "Recruiter's official work email is invalid.",
      });
    }

    // ======================================
    // 9. CHECK SMTP CONFIGURATION
    // ======================================

    if (
      !process.env.SMTP_HOST ||
      !process.env.APPLICATION_SMTP_USER ||
      !process.env.APPLICATION_SMTP_PASS
    ) {
      return res.status(500).json({
        success: false,
        message: "Application email service is not configured.",
      });
    }

    // ======================================
    // 10. JOB INFORMATION
    // ======================================

    const jobTitle =
      job.jobTitle || job.title || "Job Opportunity";

    const clientName =
      job.clientName || job.client || "Not specified";

    const location = job.location || "Not specified";

    // ======================================
    // 11. ESCAPE HTML VALUES
    // ======================================

    const safeName = escapeHtml(fullName.trim());
    const safeEmail = escapeHtml(normalizedEmail);
    const safePhone = escapeHtml(phone.trim());
    const safeLocation = escapeHtml(currentLocation.trim());
    const safeVisa = escapeHtml(visaStatus.trim());
    const safeExperience = escapeHtml(experience.trim());

    const safeJobTitle = escapeHtml(jobTitle);
    const safeClient = escapeHtml(clientName);
    const safeJobLocation = escapeHtml(location);
    const safeJobId = escapeHtml(String(job._id));

    // ======================================
    // 12. HTML EMAIL
    // ======================================

    const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:25px;background:#f5f7fb;font-family:Arial,sans-serif;color:#334155;">

  <div style="max-width:650px;margin:auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">

    <div style="background:#081b17;padding:25px;color:#ffffff;">
      <h2 style="margin:0;color:#34d399;">TechBy</h2>
      <p style="margin:8px 0 0;color:#cbd5e1;">
        New Candidate Application
      </p>
    </div>

    <div style="padding:25px;">

      <p>Dear Recruitment Team,</p>

      <p>
        A candidate has submitted an application through
        the TechBy recruitment platform.
      </p>

      <h3 style="color:#047857;">Job Information</h3>

      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Position</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeJobTitle}</td>
        </tr>
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Client</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeClient}</td>
        </tr>
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Location</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeJobLocation}</td>
        </tr>
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Job ID</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeJobId}</td>
        </tr>
      </table>

      <h3 style="color:#047857;margin-top:25px;">Candidate Information</h3>

      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Full Name</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Email</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeEmail}</td>
        </tr>
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Phone</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safePhone}</td>
        </tr>
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Current Location</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeLocation}</td>
        </tr>
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Visa / Work Authorization</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeVisa}</td>
        </tr>
        <tr>
          <td style="padding:9px;border-bottom:1px solid #eee;"><b>Experience</b></td>
          <td style="padding:9px;border-bottom:1px solid #eee;">${safeExperience}</td>
        </tr>
      </table>

      <p style="margin-top:25px;">
        The candidate's resume is attached to this email.
      </p>

      <p>
        Regards,<br/>
        <b>TechBy Recruitment Platform</b>
      </p>

    </div>

    <div style="padding:16px 25px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      This application was submitted through TechBy.
      <br/>
      <a href="https://techby.in" style="color:#059669;">
        www.techby.in
      </a>
    </div>

  </div>

</body>
</html>
`;

    // ======================================
    // 13. PLAIN TEXT EMAIL
    // ======================================

    const text = `
NEW CANDIDATE APPLICATION - TECHBY

JOB DETAILS
Position: ${jobTitle}
Client: ${clientName}
Location: ${location}
Job ID: ${job._id}

CANDIDATE DETAILS
Name: ${fullName.trim()}
Email: ${normalizedEmail}
Phone: ${phone.trim()}
Current Location: ${currentLocation.trim()}
Visa / Work Authorization: ${visaStatus.trim()}
Experience: ${experience.trim()}

Resume is attached.

Regards,
TechBy Recruitment Platform
https://techby.in
    `.trim();

    // ======================================
    // 14. SEND EMAIL
    // ======================================

    await applicationTransporter.sendMail({
      from: {
        name:
          process.env.APPLICATION_FROM_NAME ||
          "TechBy Applications",
        address: process.env.APPLICATION_SMTP_USER,
      },

      to: recruiterEmail,

      replyTo: normalizedEmail,

      subject: `New Candidate Application - ${jobTitle}`,

      text,
      html,

      attachments: [
        {
          filename: String(req.file.originalname || "resume")
            .replace(/[\r\n"]/g, "_")
            .slice(0, 150),

          content: req.file.buffer,

          contentType: req.file.mimetype,
        },
      ],
    });

    console.log("Job application email sent:", {
      jobId: String(job._id),
      recruiterEmail,
      sender: process.env.APPLICATION_SMTP_USER,
    });

    // ======================================
    // 15. SUCCESS
    // ======================================

    return res.status(200).json({
      success: true,
      message:
        "Your application has been successfully sent to the recruiter.",
    });
  } catch (error) {
    console.error("Job application email error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Unable to submit your application right now. Please try again later.",
    });
  }
};

module.exports = { submitJobApplication };
