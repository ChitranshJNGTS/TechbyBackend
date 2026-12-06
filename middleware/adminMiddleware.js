

const jwt = require("jsonwebtoken");

const adminAuth = (req, res, next) => {
  try {
    const token = req.headers["x-admin-token"];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Admin token required",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.admin = decoded;

    next();

  } catch (error) {

    return res.status(401).json({
      success: false,
      message: "Invalid admin token",
    });
  }
};

module.exports = adminAuth;