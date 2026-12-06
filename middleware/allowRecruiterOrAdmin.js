const adminAuth = require("./adminMiddleware");

const {
  verifyFirebaseToken,
  requireRecruiter,
} = require("./recruiterAuth");

const allowRecruiterOrAdmin = (req, res, next) => {
  // Admin login: no recruiter/Firebase login required
  if (req.headers["x-admin-token"]) {
    return adminAuth(req, res, next);
  }

  // Otherwise, authenticate as recruiter
  return verifyFirebaseToken(req, res, (error) => {
    if (error) return next(error);

    requireRecruiter(req, res, next);
  });
};

module.exports = allowRecruiterOrAdmin;