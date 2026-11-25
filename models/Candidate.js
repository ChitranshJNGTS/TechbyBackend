
const mongoose = require("mongoose");

const candidateSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
      index: true,
    },

    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, trim: true, default: "" },

    currentRole: { type: String, trim: true, default: "" },
    currentCompany: { type: String, trim: true, default: "" },

    experience: { type: Number, min: 0, default: 0 },
    skills: [{ type: String, trim: true }],

    location: { type: String, trim: true, default: "" },

    visaStatus: {
      type: String,
      enum: [
        "US Citizen",
        "Green Card",
        "H1B",
        "H4 EAD",
        "L2 EAD",
        "OPT",
        "CPT",
        "Other",
        "Not Specified",
      ],
      default: "Not Specified",
    },

    linkedinUrl: { type: String, trim: true, default: "" },
    resumeUrl: { type: String, trim: true, default: "" },

    source: {
      type: String,
      enum: ["Self Sourced", "Vendor", "Referral", "Other"],
      default: "Self Sourced",
    },

    vendorName: { type: String, trim: true, default: "" },
    vendorEmail: { type: String, trim: true, lowercase: true, default: "" },

    availability: {
      type: String,
      enum: ["Available", "Not Available", "On Notice", "Unknown"],
      default: "Unknown",
    },

    status: {
      type: String,
      enum: ["Available", "Submitted", "Interviewing", "Placed", "Inactive"],
      default: "Available",
      index: true,
    },

    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

candidateSchema.index({ recruiterId: 1, createdAt: -1 });
candidateSchema.index({ recruiterId: 1, email: 1 });

module.exports = mongoose.model("Candidate", candidateSchema);
