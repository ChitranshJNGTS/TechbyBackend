
// const mongoose = require("mongoose");

// const jobRequirementSchema = new mongoose.Schema(
//   {
//     recruiterId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Recruiter",
//       required: true,
//       index: true,
//     },

//     jobTitle: { type: String, required: true, trim: true },
//     clientName: { type: String, trim: true, default: "" },
//     vendorName: { type: String, trim: true, default: "" },

//     location: { type: String, trim: true, required: true },
//     workMode: {
//       type: String,
//       enum: ["Remote", "Hybrid", "Onsite"],
//       default: "Onsite",
//     },

//     employmentType: {
//       type: String,
//       enum: ["Contract", "Full-time", "Part-time", "Contract-to-Hire"],
//       default: "Contract",
//     },

//     experienceMin: { type: Number, min: 0, default: 0 },
//     experienceMax: { type: Number, min: 0, default: 0 },

//     requiredSkills: [{ type: String, trim: true }],
//     jobDescription: { type: String, required: true, trim: true },

//     payRate: { type: Number, min: 0, default: null },
//     rateType: {
//       type: String,
//       enum: ["Hourly", "Annual", "Monthly"],
//       default: "Hourly",
//     },
//     currency: { type: String, default: "USD" },

//     openings: { type: Number, min: 1, default: 1 },

//     status: {
//       type: String,
//       enum: ["Active", "On Hold", "Closed"],
//       default: "Active",
//       index: true,
//     },

//     priority: {
//       type: String,
//       enum: ["Low", "Medium", "High", "Urgent"],
//       default: "Medium",
//     },

//     clientDeadline: { type: Date, default: null },
//   },
//   { timestamps: true }
// );

// jobRequirementSchema.index({ recruiterId: 1, createdAt: -1 });

// module.exports = mongoose.model("JobRequirement", jobRequirementSchema);



const mongoose = require("mongoose");

const jobRequirementSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
      index: true,
    },

    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },

    clientName: {
      type: String,
      trim: true,
      default: "",
    },

    vendorName: {
      type: String,
      trim: true,
      default: "",
    },

    // Controls whether vendors can see this job
    vendorVisible: {
      type: Boolean,
      default: true,
      index: true,
    },

    location: {
      type: String,
      trim: true,
      required: true,
    },

    workMode: {
      type: String,
      enum: ["Remote", "Hybrid", "Onsite"],
      default: "Onsite",
    },

    employmentType: {
      type: String,
      enum: [
        "Contract",
        "Full-time",
        "Part-time",
        "Contract-to-Hire",
      ],
      default: "Contract",
    },

    experienceMin: {
      type: Number,
      min: 0,
      default: 0,
    },

    experienceMax: {
      type: Number,
      min: 0,
      default: 0,
    },

    requiredSkills: [
      {
        type: String,
        trim: true,
      },
    ],

    jobDescription: {
      type: String,
      required: true,
      trim: true,
    },

    payRate: {
      type: Number,
      min: 0,
      default: null,
    },

    rateType: {
      type: String,
      enum: ["Hourly", "Annual", "Monthly"],
      default: "Hourly",
    },

    currency: {
      type: String,
      default: "USD",
    },

    openings: {
      type: Number,
      min: 1,
      default: 1,
    },

    status: {
      type: String,
      enum: ["Active", "On Hold", "Closed"],
      default: "Active",
      index: true,
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },

    clientDeadline: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

jobRequirementSchema.index({
  recruiterId: 1,
  createdAt: -1,
});

jobRequirementSchema.index({
  recruiterId: 1,
  status: 1,
  vendorVisible: 1,
});

module.exports = mongoose.model(
  "JobRequirement",
  jobRequirementSchema
);
