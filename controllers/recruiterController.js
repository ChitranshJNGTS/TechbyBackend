
// const Recruiter = require("../models/Recruiter");

// // ==========================================
// // REGISTER RECRUITER
// // POST /api/recruiters/register
// // ==========================================
// exports.registerRecruiter = async (req, res, next) => {
//   try {
//     const { name, companyName, phone, jobTitle, linkedinUrl } = req.body;

//     const firebaseUser = req.firebaseUser;
//     const email = firebaseUser.email.toLowerCase().trim();

//     if (!name || name.trim().length < 2) {
//       return res.status(400).json({
//         success: false,
//         message: "Please enter a valid full name.",
//       });
//     }

//     if (!companyName || companyName.trim().length < 2) {
//       return res.status(400).json({
//         success: false,
//         message: "Please enter your company name.",
//       });
//     }

//     // Check whether this Firebase account is already registered
//     const existingRecruiter = await Recruiter.findOne({
//       firebaseUid: firebaseUser.uid,
//     });

//     if (existingRecruiter) {
//       return res.status(200).json({
//         success: true,
//         message: "Recruiter account already exists.",
//         recruiter: existingRecruiter,
//       });
//     }

//     // Prevent the same email from being linked to another Firebase UID
//     const existingEmail = await Recruiter.findOne({ email });

//     if (existingEmail) {
//       return res.status(409).json({
//         success: false,
//         message: "A recruiter account already exists with this email.",
//       });
//     }

//     const recruiter = await Recruiter.create({
//       firebaseUid: firebaseUser.uid,
//       name: name.trim(),
//       email,
//       companyName: companyName.trim(),
//       phone: phone?.trim() || "",
//       jobTitle: jobTitle?.trim() || "US IT Recruiter",
//       linkedinUrl: linkedinUrl?.trim() || "",
//       status: "active",
//       lastLoginAt: new Date(),
//     });

//     return res.status(201).json({
//       success: true,
//       message: "Recruiter account created successfully.",
//       recruiter,
//     });
//   } catch (error) {
//     // Handle duplicate-key race conditions
//     if (error.code === 11000) {
//       return res.status(409).json({
//         success: false,
//         message: "This recruiter account is already registered.",
//       });
//     }

//     next(error);
//   }
// };

// // ==========================================
// // GET LOGGED-IN RECRUITER
// // GET /api/recruiters/me
// // ==========================================
// exports.getMyProfile = async (req, res, next) => {
//   try {
//     // Update last login
//     req.recruiter.lastLoginAt = new Date();
//     await req.recruiter.save();

//     return res.status(200).json({
//       success: true,
//       recruiter: req.recruiter,
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // UPDATE RECRUITER PROFILE
// // PATCH /api/recruiters/me
// // ==========================================

// // exports.updateMyProfile = async (req, res, next) => {
// //   try {
// //     const allowedFields = [
// //       "name",
// //       "companyName",
// //       "phone",
// //       "jobTitle",
// //       "linkedinUrl",
// //     ];

// //     for (const field of allowedFields) {
// //       if (
// //         req.body[field] !== undefined &&
// //         typeof req.body[field] !== "string"
// //       ) {
// //         return res.status(400).json({
// //           success: false,
// //           message: `Invalid value for ${field}.`,
// //         });
// //       }
// //     }

// //     if (
// //       req.body.name !== undefined &&
// //       req.body.name.trim().length < 2
// //     ) {
// //       return res.status(400).json({
// //         success: false,
// //         message: "Name must contain at least 2 characters.",
// //       });
// //     }

// //     if (
// //       req.body.companyName !== undefined &&
// //       req.body.companyName.trim().length < 2
// //     ) {
// //       return res.status(400).json({
// //         success: false,
// //         message: "Company name must contain at least 2 characters.",
// //       });
// //     }

// //     for (const field of allowedFields) {
// //       if (req.body[field] !== undefined) {
// //         req.recruiter[field] = req.body[field].trim();
// //       }
// //     }

// //     await req.recruiter.save();

// //     return res.status(200).json({
// //       success: true,
// //       message: "Recruiter profile updated successfully.",
// //       recruiter: req.recruiter,
// //     });
// //   } catch (error) {
// //     next(error);
// //   }
// // };

// exports.updateMyProfile = async (req, res) => {
//   try {
//     const recruiter = req.recruiter;

//     const { name, companyName, phone, jobTitle, linkedinUrl } = req.body;

//     if (name !== undefined) {
//       if (!name.trim()) {
//         return res.status(400).json({
//           success: false,
//           message: "Recruiter name is required",
//         });
//       }

//       recruiter.name = name.trim();
//     }

//     if (companyName !== undefined) recruiter.companyName = companyName;
//     if (phone !== undefined) recruiter.phone = phone;
//     if (jobTitle !== undefined) recruiter.jobTitle = jobTitle;
//     if (linkedinUrl !== undefined) recruiter.linkedinUrl = linkedinUrl;

//     await recruiter.save();

//     return res.status(200).json({
//       success: true,
//       message: "Profile updated successfully",
//       recruiter,
//     });
//   } catch (error) {
//     console.error("Update recruiter profile error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to update profile",
//     });
//   }
// };



































const Recruiter = require("../models/Recruiter");

// ==========================================
// REGISTER RECRUITER
// POST /api/recruiters/register
// ==========================================
exports.registerRecruiter = async (req, res, next) => {
  try {
    const {
      name,
      workEmail,
      companyName,
      phone,
      jobTitle,
      linkedinUrl,
    } = req.body;

    const firebaseUser = req.firebaseUser;

    if (!firebaseUser?.uid || !firebaseUser?.email) {
      return res.status(401).json({
        success: false,
        message: "Invalid Firebase authentication.",
      });
    }

    const email = firebaseUser.email.trim().toLowerCase();

    // Validate all mandatory fields
    const requiredFields = {
      name,
      workEmail,
      companyName,
      phone,
      jobTitle,
      linkedinUrl,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (typeof value !== "string" || !value.trim()) {
        return res.status(400).json({
          success: false,
          message: `${field} is required.`,
        });
      }
    }

    const cleanName = name.trim();
    const cleanWorkEmail = workEmail.trim().toLowerCase();
    const cleanCompany = companyName.trim();
    const cleanPhone = phone.trim();
    const cleanJobTitle = jobTitle.trim();
    const cleanLinkedin = linkedinUrl.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (cleanName.length < 2 || cleanCompany.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name and company must contain at least 2 characters.",
      });
    }

    if (!emailRegex.test(email) || !emailRegex.test(cleanWorkEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid email addresses.",
      });
    }

    if (!/^[+]?[0-9\s()-]{7,20}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid phone number.",
      });
    }

    let linkedin;

    try {
      linkedin = new URL(cleanLinkedin);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid LinkedIn profile URL.",
      });
    }

    if (
      !["linkedin.com", "www.linkedin.com"].includes(
        linkedin.hostname.toLowerCase()
      ) ||
      !linkedin.pathname.startsWith("/in/")
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid LinkedIn personal profile URL.",
      });
    }

    // Check existing Firebase account
    const existingRecruiter = await Recruiter.findOne({
      firebaseUid: firebaseUser.uid,
    });

    if (existingRecruiter) {
      // Do not silently ignore newly submitted profile details.
      return res.status(409).json({
        success: false,
        message: "Recruiter account already exists. Please sign in.",
      });
    }

    // Check duplicate personal email
    const existingEmail = await Recruiter.findOne({ email });

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "A recruiter account already exists with this personal email.",
      });
    }

    const recruiter = await Recruiter.create({
      firebaseUid: firebaseUser.uid,
      name: cleanName,
      email,
      workEmail: cleanWorkEmail,
      companyName: cleanCompany,
      phone: cleanPhone,
      jobTitle: cleanJobTitle,
      linkedinUrl: cleanLinkedin,
      status: "active",
      lastLoginAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Recruiter account created successfully.",
      recruiter,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This recruiter account is already registered.",
      });
    }

    next(error);
  }
};


// ==========================================
// GET LOGGED-IN RECRUITER
// GET /api/recruiters/me
// ==========================================
exports.getMyProfile = async (req, res, next) => {
  try {
    if (!req.recruiter) {
      return res.status(404).json({
        success: false,
        message: "Recruiter profile not found.",
      });
    }

    req.recruiter.lastLoginAt = new Date();
    await req.recruiter.save();

    return res.status(200).json({
      success: true,
      recruiter: req.recruiter,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// UPDATE RECRUITER PROFILE
// PATCH /api/recruiters/me
// ==========================================
exports.updateMyProfile = async (req, res, next) => {
  try {
    const recruiter = req.recruiter;

    if (!recruiter) {
      return res.status(404).json({
        success: false,
        message: "Recruiter profile not found.",
      });
    }

    const allowedFields = [
      "name",
      "companyName",
      "workEmail",
      "phone",
      "jobTitle",
      "linkedinUrl",
    ];

    // Validate field types
    for (const field of allowedFields) {
      if (
        req.body[field] !== undefined &&
        typeof req.body[field] !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}.`,
        });
      }
    }

    // Validate name
    if (req.body.name !== undefined) {
      if (req.body.name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Name must contain at least 2 characters.",
        });
      }

      recruiter.name = req.body.name.trim();
    }

    // Validate company name
    if (req.body.companyName !== undefined) {
      if (req.body.companyName.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Company name must contain at least 2 characters.",
        });
      }

      recruiter.companyName = req.body.companyName.trim();
    }

    // Optional official/work email
    if (req.body.workEmail !== undefined) {
      recruiter.workEmail = req.body.workEmail.trim().toLowerCase();
    }

    if (req.body.phone !== undefined) {
      recruiter.phone = req.body.phone.trim();
    }

    if (req.body.jobTitle !== undefined) {
      recruiter.jobTitle = req.body.jobTitle.trim();
    }

    if (req.body.linkedinUrl !== undefined) {
      recruiter.linkedinUrl = req.body.linkedinUrl.trim();
    }

    await recruiter.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      recruiter,
    });
  } catch (error) {
    console.error("Update recruiter profile error:", error);

    next(error);
  }
};
