
// const mongoose = require("mongoose");

// const submissionSchema = new mongoose.Schema(
//   {
//     recruiterId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Recruiter",
//       required: true,
//       index: true,
//     },

//     candidateId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Candidate",
//       required: true,
//     },

//     jobId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "JobRequirement",
//       required: true,
//     },

//     vendorName: { type: String, trim: true, default: "" },
//     vendorEmail: { type: String, trim: true, lowercase: true, default: "" },

//     status: {
//       type: String,
//       enum: [
//         "Submitted",
//         "Under Review",
//         "Submitted to Client",
//         "Interview Scheduled",
//         "Selected",
//         "Rejected",
//         "Backup",
//       ],
//       default: "Submitted",
//       index: true,
//     },

//     submittedAt: { type: Date, default: Date.now },

//     feedback: { type: String, trim: true, default: "" },
//     recruiterNotes: { type: String, trim: true, default: "" },

//     statusHistory: [
//       {
//         status: {
//           type: String,
//           enum: [
//             "Submitted",
//             "Under Review",
//             "Submitted to Client",
//             "Interview Scheduled",
//             "Selected",
//             "Rejected",
//             "Backup",
//           ],
//           required: true,
//         },
//         previousStatus: { type: String, default: "" },
//         note: { type: String, trim: true, default: "" },
//         changedAt: { type: Date, default: Date.now },
//         changedBy: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: "Recruiter",
//           required: true,
//         },
//       },
//     ],
//     vendorEmail: {
//   type: String,
//   trim: true,
//   lowercase: true,
//   required: true,
// },

// recruiterId: {
//   type: mongoose.Schema.Types.ObjectId,
//   ref: "Recruiter",
//   required: true,
// },

// candidateId: {
//   type: mongoose.Schema.Types.ObjectId,
//   ref: "Candidate",
// },

// jobId: {
//   type: mongoose.Schema.Types.ObjectId,
//   ref: "Job",
// },

// status: {
//   type: String,
//   default: "Submitted",
// },

// vendorFeedback: {
//   type: String,
//   default: "",
// },

// statusHistory: [
//   {
//     status: String,
//     vendorNote: String,
//     createdAt: {
//       type: Date,
//       default: Date.now,
//     },
//   },
// ],
//   },
//   { timestamps: true }
// );

// // A candidate cannot be submitted twice to the same job
// // by the same recruiter.
// submissionSchema.index(
//   { recruiterId: 1, candidateId: 1, jobId: 1 },
//   { unique: true }
// );

// submissionSchema.index({ recruiterId: 1, createdAt: -1 });

// module.exports = mongoose.model("Submission", submissionSchema);


const mongoose = require("mongoose");

const submissionStatuses = [
  "Submitted",
  "Under Review",
  "Submitted to Client",
  "Interview Scheduled",
  "Selected",
  "Rejected",
  "Backup",
];

const submissionSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
      index: true,
    },

    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
    },

    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JobRequirement",
      required: true,
    },

    // Vendor information
    vendorName: {
      type: String,
      trim: true,
      default: "",
    },

    vendorEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      index: true,
    },

    // Submission status
    status: {
      type: String,
      enum: submissionStatuses,
      default: "Submitted",
      index: true,
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },

    // Internal recruiter feedback and notes
    feedback: {
      type: String,
      trim: true,
      default: "",
    },

    recruiterNotes: {
      type: String,
      trim: true,
      default: "",
    },

    // Feedback explicitly approved for vendor visibility
    vendorFeedback: {
      type: String,
      trim: true,
      default: "",
    },

    // Submission status history
    statusHistory: [
      {
        status: {
          type: String,
          enum: submissionStatuses,
          required: true,
        },

        previousStatus: {
          type: String,
          default: "",
        },

        // Internal note: never expose through public API
        note: {
          type: String,
          trim: true,
          default: "",
        },

        // Vendor-visible note: only return approved content
        vendorNote: {
          type: String,
          trim: true,
          default: "",
        },

        changedAt: {
          type: Date,
          default: Date.now,
        },

        changedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Recruiter",
          required: true,
        },
      },
    ],
  },
  { timestamps: true }
);

// Prevent duplicate candidate submissions
// to the same job by the same recruiter.
submissionSchema.index(
  {
    recruiterId: 1,
    candidateId: 1,
    jobId: 1,
  },
  { unique: true }
);

// Recruiter dashboard queries
submissionSchema.index({
  recruiterId: 1,
  createdAt: -1,
});

// Vendor Tracker lookup
submissionSchema.index({
  vendorEmail: 1,
  recruiterId: 1,
  createdAt: -1,
});

module.exports = mongoose.model("Submission", submissionSchema);
