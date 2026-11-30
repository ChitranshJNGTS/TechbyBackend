
// const mongoose = require("mongoose");

// const recruiterSchema = new mongoose.Schema(
//   {
//     firebaseUid: {
//       type: String,
//       required: true,
//       unique: true,
//       trim: true,
//       index: true,
//     },

//     name: {
//       type: String,
//       required: true,
//       trim: true,
//       minlength: 2,
//       maxlength: 100,
//     },

//     email: {
//       type: String,
//       required: true,
//       lowercase: true,
//       trim: true,
//       unique: true,
//       index: true,
//     },

//     companyName: {
//       type: String,
//       required: true,
//       trim: true,
//       maxlength: 150,
//     },

//     phone: {
//       type: String,
//       default: "",
//       trim: true,
//     },

//     jobTitle: {
//       type: String,
//       default: "US IT Recruiter",
//       trim: true,
//     },

//     linkedinUrl: {
//       type: String,
//       default: "",
//       trim: true,
//     },

//     status: {
//       type: String,
//       enum: ["active", "suspended"],
//       default: "active",
//       index: true,
//     },

//     lastLoginAt: {
//       type: Date,
//       default: Date.now,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// module.exports = mongoose.model("Recruiter", recruiterSchema);

const mongoose = require("mongoose");

const recruiterSchema = new mongoose.Schema(
  {
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // Personal email used for Firebase login
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Optional official/work email
    workEmail: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    companyName: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    jobTitle: {
      type: String,
      default: "US IT Recruiter",
      trim: true,
    },

    linkedinUrl: {
      type: String,
      default: "",
      trim: true,
    },

    status: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Recruiter", recruiterSchema);
