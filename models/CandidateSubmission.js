
const mongoose = require("mongoose");

const candidateSubmissionSchema = new mongoose.Schema(
  {
    candidateName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    jobTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },

    experience: {
      type: Number,
      required: true,
      min: 0,
      max: 60,
    },

    visaStatus: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },

    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },

    availability: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    workMode: {
      type: String,
      enum: ["Remote", "Hybrid", "Onsite", "Any"],
      default: "Any",
    },

    skills: {
      type: [String],
      default: [],
      validate: [
        (arr) => arr.length <= 40,
        "A maximum of 40 skills is allowed.",
      ],
    },

    summary: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    vendorEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    vendorCompanyName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },

    status: {
      type: String,
      enum: ["Active", "Expired", "Removed"],
      default: "Active",
      index: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },

    removedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

candidateSubmissionSchema.index({
  vendorEmail: 1,
  createdAt: -1,
});

candidateSubmissionSchema.index({
  status: 1,
  expiresAt: 1,
});

module.exports =
  mongoose.models.CandidateSubmission ||
  mongoose.model("CandidateSubmission", candidateSubmissionSchema);
