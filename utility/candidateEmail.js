
const nodemailer = require("nodemailer");

let transporter;

// ==========================================
// EMAIL CONFIGURATION
// ==========================================

const LOGO_URL =
  "https://res.cloudinary.com/duju3znom/image/upload/v1796648663/Gemini_Generated_Image_m92r5pm92r5pm92r_1.png";

const SUPPORT_EMAIL = "support@techby.in";

function getTransporter() {
  if (transporter) return transporter;

  const required = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
  ];

  const missing = required.filter(
    (key) => !process.env[key]
  );

  if (missing.length) {
    throw new Error(
      `Missing SMTP environment variables: ${missing.join(", ")}`
    );
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),

    secure:
      String(process.env.SMTP_SECURE || "false") === "true",

    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
}

// ==========================================
// HTML ESCAPING
// ==========================================

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[character];
    }
  );
}

// ==========================================
// CANDIDATE OTP EMAIL
// ==========================================

async function sendCandidateOtpEmail({
  email,
  otp,
  purpose,
}) {
  if (!email || !otp) {
    throw new Error("Recipient email and OTP are required.");
  }

  const isDeletion = purpose === "DELETION";

  const subject = isDeletion
    ? "Verify Candidate Listing Deletion | TechBy"
    : "Verify Your Candidate Submission | TechBy";

  const action = isDeletion
    ? "delete your candidate listing"
    : "submit candidate profiles";

  const heading = isDeletion
    ? "Confirm Candidate Listing Deletion"
    : "Verify Your Email Address";

  const description = isDeletion
    ? "You requested to delete a candidate listing from TechBy. Please enter the verification code below to confirm this action."
    : "Thank you for using TechBy. Please verify your email address using the one-time verification code below to continue with your candidate submission.";

  const safeOtp = escapeHtml(otp);
  const safeAction = escapeHtml(action);
  const safeHeading = escapeHtml(heading);
  const safeDescription = escapeHtml(description);

  const fromName =
    process.env.MAIL_FROM_NAME || "TechBy";

  const fromEmail =
    process.env.MAIL_FROM_EMAIL ||
    process.env.SMTP_USER ||
    SUPPORT_EMAIL;

  const text = `
Hello,

${heading}

${description}

Your TechBy verification code is:

${otp}

This verification code expires in 5 minutes.

For your security:
- Never share this code with anyone.
- TechBy will never ask you to disclose your OTP over a phone call.
- If you did not request this action, please ignore this email.

Need assistance?
Contact us at ${SUPPORT_EMAIL}

Thank you for choosing TechBy.

Regards,
TechBy Support Team
${SUPPORT_EMAIL}
https://techby.in
  `.trim();

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>${safeHeading}</title>
</head>

<body style="
  margin:0;
  padding:0;
  background-color:#f1f5f9;
  font-family:Arial,Helvetica,sans-serif;
  color:#0f172a;
">

  <table
    role="presentation"
    width="100%"
    cellspacing="0"
    cellpadding="0"
    border="0"
    style="
      background-color:#f1f5f9;
      padding:35px 12px;
    "
  >
    <tr>
      <td align="center">

        <!-- MAIN EMAIL CONTAINER -->

        <table
          role="presentation"
          width="100%"
          cellspacing="0"
          cellpadding="0"
          border="0"
          style="
            max-width:580px;
            background-color:#ffffff;
            border:1px solid #e2e8f0;
            border-radius:14px;
            overflow:hidden;
          "
        >

          <!-- HEADER -->

         <!-- HEADER -->

<tr>
  <td
    align="center"
    style="
      padding:28px 25px;
      background-color:#000000;
      border-bottom:1px solid #1e293b;
    "
  >
    <img
      src="${LOGO_URL}"
      alt="TechBy Logo"
      width="170"
      style="
        display:block;
        width:170px;
        max-width:100%;
        height:auto;
        margin:0 auto;
        border:0;
        outline:none;
        text-decoration:none;
      "
    >

    <p style="
      margin:12px 0 0;
      color:#cbd5e1;
      font-size:12px;
      line-height:18px;
      letter-spacing:0.5px;
    ">
      Recruitment &amp; Career Platform
    </p>
  </td>
</tr>

          <!-- CONTENT -->

          <tr>
            <td style="padding:32px 28px 20px;">

              <p style="
                margin:0 0 10px;
                color:#059669;
                font-size:11px;
                font-weight:bold;
                letter-spacing:1.5px;
                text-transform:uppercase;
              ">
                Email Verification
              </p>

              <h1 style="
                margin:0 0 16px;
                color:#0f172a;
                font-size:23px;
                line-height:31px;
                font-weight:700;
              ">
                ${safeHeading}
              </h1>

              <p style="
                margin:0 0 22px;
                color:#475569;
                font-size:14px;
                line-height:25px;
              ">
                Hello,
                <br><br>
                ${safeDescription}
              </p>

              <!-- OTP BOX -->

              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
                border="0"
                style="
                  background-color:#f0fdf4;
                  border:1px solid #bbf7d0;
                  border-radius:12px;
                "
              >
                <tr>
                  <td align="center" style="padding:24px 15px;">

                    <p style="
                      margin:0 0 13px;
                      color:#166534;
                      font-size:11px;
                      font-weight:bold;
                      letter-spacing:1.3px;
                      text-transform:uppercase;
                    ">
                      Your One-Time Password
                    </p>

                    <p style="
                      margin:0;
                      color:#047857;
                      font-size:34px;
                      line-height:44px;
                      font-weight:bold;
                      letter-spacing:9px;
                      font-family:Arial,Helvetica,sans-serif;
                    ">
                      ${safeOtp}
                    </p>

                    <p style="
                      margin:14px 0 0;
                      color:#64748b;
                      font-size:12px;
                      line-height:19px;
                    ">
                      Enter this code on the TechBy verification page.
                    </p>

                  </td>
                </tr>
              </table>

              <!-- EXPIRY -->

              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
                border="0"
                style="margin-top:22px;"
              >
                <tr>
                  <td width="25" valign="top">
                    <span style="
                      display:inline-block;
                      color:#d97706;
                      font-size:17px;
                    ">
                      &#9201;
                    </span>
                  </td>

                  <td>
                    <p style="
                      margin:0;
                      color:#475569;
                      font-size:13px;
                      line-height:21px;
                    ">
                      <strong style="color:#0f172a;">
                        This code expires in 5 minutes.
                      </strong>
                      Please complete your verification before it expires.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- SECURITY NOTICE -->

              <div style="
                margin-top:23px;
                padding:16px;
                background-color:#f8fafc;
                border:1px solid #e2e8f0;
                border-radius:10px;
              ">

                <p style="
                  margin:0 0 8px;
                  color:#0f172a;
                  font-size:13px;
                  font-weight:bold;
                ">
                  Security Notice
                </p>

                <p style="
                  margin:0;
                  color:#64748b;
                  font-size:12px;
                  line-height:21px;
                ">
                  &bull; Never share your verification code with anyone.
                  <br>
                  &bull; TechBy will never ask you to disclose your OTP over a phone call.
                  <br>
                  &bull; If you did not request this action, you can safely ignore this email.
                </p>

              </div>

              <p style="
                margin:24px 0 0;
                color:#475569;
                font-size:13px;
                line-height:22px;
              ">
                Thank you for choosing TechBy.
                <br>
                We appreciate your trust in our platform.
              </p>

            </td>
          </tr>

          <!-- FOOTER -->

          <tr>
            <td style="
              padding:23px 25px;
              background-color:#081b17;
              text-align:center;
            ">

              <p style="
                margin:0;
                color:#ffffff;
                font-size:15px;
                font-weight:bold;
              ">
                TechBy
              </p>

              <p style="
                margin:8px 0 0;
                color:#cbd5e1;
                font-size:11px;
                line-height:19px;
              ">
                Connecting Recruiters, Vendors & Opportunities
              </p>

              <p style="
                margin:15px 0 0;
                font-size:12px;
                line-height:20px;
              ">
                <a
                  href="https://techby.in"
                  style="
                    color:#6ee7b7;
                    text-decoration:none;
                  "
                >
                  www.techby.in
                </a>

                <span style="color:#64748b;">&nbsp; | &nbsp;</span>

                <a
                  href="mailto:${SUPPORT_EMAIL}"
                  style="
                    color:#6ee7b7;
                    text-decoration:none;
                  "
                >
                  ${SUPPORT_EMAIL}
                </a>
              </p>

              <p style="
                margin:17px 0 0;
                color:#94a3b8;
                font-size:10px;
                line-height:17px;
              ">
                This is an automated email. Please do not reply directly
                to this message.
                <br>
                &copy; ${new Date().getFullYear()} TechBy. All rights reserved.
              </p>

            </td>
          </tr>

        </table>

        <!-- OUTSIDE FOOTER -->

        <p style="
          margin:18px 0 0;
          color:#94a3b8;
          font-size:10px;
          line-height:17px;
          text-align:center;
        ">
          This email was sent because a verification request was made
          on TechBy.
        </p>

      </td>
    </tr>
  </table>

</body>
</html>
  `;

  await getTransporter().sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to: email,
    replyTo: SUPPORT_EMAIL,
    subject,
    text,
    html,
  });
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  sendCandidateOtpEmail,
};
