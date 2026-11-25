
const Recruiter = require("../models/Recruiter");

// ==========================================
// REGISTER RECRUITER
// POST /api/recruiters/register
// ==========================================
exports.registerRecruiter = async (req, res, next) => {
  try {
    const { name, companyName, phone, jobTitle, linkedinUrl } = req.body;

    const firebaseUser = req.firebaseUser;
    const email = firebaseUser.email.toLowerCase().trim();

    if (!name || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid full name.",
      });
    }

    if (!companyName || companyName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please enter your company name.",
      });
    }

    // Check whether this Firebase account is already registered
    const existingRecruiter = await Recruiter.findOne({
      firebaseUid: firebaseUser.uid,
    });

    if (existingRecruiter) {
      return res.status(200).json({
        success: true,
        message: "Recruiter account already exists.",
        recruiter: existingRecruiter,
      });
    }

    // Prevent the same email from being linked to another Firebase UID
    const existingEmail = await Recruiter.findOne({ email });

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "A recruiter account already exists with this email.",
      });
    }

    const recruiter = await Recruiter.create({
      firebaseUid: firebaseUser.uid,
      name: name.trim(),
      email,
      companyName: companyName.trim(),
      phone: phone?.trim() || "",
      jobTitle: jobTitle?.trim() || "US IT Recruiter",
      linkedinUrl: linkedinUrl?.trim() || "",
      status: "active",
      lastLoginAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Recruiter account created successfully.",
      recruiter,
    });
  } catch (error) {
    // Handle duplicate-key race conditions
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
    // Update last login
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

// exports.updateMyProfile = async (req, res, next) => {
//   try {
//     const allowedFields = [
//       "name",
//       "companyName",
//       "phone",
//       "jobTitle",
//       "linkedinUrl",
//     ];

//     for (const field of allowedFields) {
//       if (
//         req.body[field] !== undefined &&
//         typeof req.body[field] !== "string"
//       ) {
//         return res.status(400).json({
//           success: false,
//           message: `Invalid value for ${field}.`,
//         });
//       }
//     }

//     if (
//       req.body.name !== undefined &&
//       req.body.name.trim().length < 2
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Name must contain at least 2 characters.",
//       });
//     }

//     if (
//       req.body.companyName !== undefined &&
//       req.body.companyName.trim().length < 2
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Company name must contain at least 2 characters.",
//       });
//     }

//     for (const field of allowedFields) {
//       if (req.body[field] !== undefined) {
//         req.recruiter[field] = req.body[field].trim();
//       }
//     }

//     await req.recruiter.save();

//     return res.status(200).json({
//       success: true,
//       message: "Recruiter profile updated successfully.",
//       recruiter: req.recruiter,
//     });
//   } catch (error) {
//     next(error);
//   }
// };

exports.updateMyProfile = async (req, res) => {
  try {
    const recruiter = req.recruiter;

    const { name, companyName, phone, jobTitle, linkedinUrl } = req.body;

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Recruiter name is required",
        });
      }

      recruiter.name = name.trim();
    }

    if (companyName !== undefined) recruiter.companyName = companyName;
    if (phone !== undefined) recruiter.phone = phone;
    if (jobTitle !== undefined) recruiter.jobTitle = jobTitle;
    if (linkedinUrl !== undefined) recruiter.linkedinUrl = linkedinUrl;

    await recruiter.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      recruiter,
    });
  } catch (error) {
    console.error("Update recruiter profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};
