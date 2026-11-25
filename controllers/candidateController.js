
const mongoose = require("mongoose");
const Candidate = require("../models/Candidate");
const Submission = require("../models/Submission");

const validId = (id) => mongoose.isValidObjectId(id);

const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
};

const allowedFields = [
  "name",
  "email",
  "phone",
  "currentRole",
  "currentCompany",
  "experience",
  "skills",
  "location",
  "visaStatus",
  "linkedinUrl",
  "resumeUrl",
  "source",
  "vendorName",
  "vendorEmail",
  "availability",
  "status",
  "notes",
];

// CREATE CANDIDATE
exports.createCandidate = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Candidate name is required.",
      });
    }

    const candidateData = {
      recruiterId: req.recruiter._id,
    };

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        candidateData[field] = req.body[field];
      }
    }

    if (candidateData.email) {
      candidateData.email = candidateData.email.toLowerCase().trim();
    }

    const candidate = await Candidate.create(candidateData);

    return res.status(201).json({
      success: true,
      message: "Candidate added successfully.",
      candidate,
    });
  } catch (error) {
    console.error("Create candidate error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to add candidate.",
    });
  }
};

// GET CANDIDATES
exports.getCandidates = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { recruiterId: req.recruiter._id };

    if (req.query.status && req.query.status !== "All") {
      filter.status = req.query.status;
    }

    if (req.query.source && req.query.source !== "All") {
      filter.source = req.query.source;
    }

    if (req.query.search?.trim()) {
      const search = req.query.search.trim().slice(0, 100);

      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { currentRole: { $regex: search, $options: "i" } },
        { currentCompany: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
        { skills: { $regex: search, $options: "i" } },
        { vendorName: { $regex: search, $options: "i" } },
      ];
    }

    const [candidates, total] = await Promise.all([
      Candidate.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Candidate.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      candidates,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get candidates error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve candidates.",
    });
  }
};

// GET ONE CANDIDATE
exports.getCandidate = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid candidate ID." });
    }

    const candidate = await Candidate.findOne({
      _id: req.params.id,
      recruiterId: req.recruiter._id,
    }).lean();

    if (!candidate) {
      return res.status(404).json({ success: false, message: "Candidate not found." });
    }

    const submissions = await Submission.find({
      recruiterId: req.recruiter._id,
      candidateId: candidate._id,
    })
      .populate("jobId", "jobTitle clientName location status")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, candidate, submissions });
  } catch (error) {
    console.error("Get candidate error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve candidate.",
    });
  }
};

// UPDATE CANDIDATE
exports.updateCandidate = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid candidate ID." });
    }

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.email) {
      updates.email = updates.email.toLowerCase().trim();
    }

    const candidate = await Candidate.findOneAndUpdate(
      { _id: req.params.id, recruiterId: req.recruiter._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!candidate) {
      return res.status(404).json({ success: false, message: "Candidate not found." });
    }

    return res.json({
      success: true,
      message: "Candidate updated successfully.",
      candidate,
    });
  } catch (error) {
    console.error("Update candidate error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update candidate.",
    });
  }
};

// DELETE CANDIDATE - only if no submissions exist
exports.deleteCandidate = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid candidate ID." });
    }

    const candidate = await Candidate.findOne({
      _id: req.params.id,
      recruiterId: req.recruiter._id,
    });

    if (!candidate) {
      return res.status(404).json({ success: false, message: "Candidate not found." });
    }

    const count = await Submission.countDocuments({
      recruiterId: req.recruiter._id,
      candidateId: candidate._id,
    });

    if (count > 0) {
      return res.status(409).json({
        success: false,
        message: "This candidate has submission records. Mark them inactive instead of deleting.",
      });
    }

    await candidate.deleteOne();

    return res.json({ success: true, message: "Candidate deleted successfully." });
  } catch (error) {
    console.error("Delete candidate error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete candidate.",
    });
  }
};
