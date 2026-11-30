
const crypto = require("crypto");

const verifyPublicJobApiKey = (req, res, next) => {
  const configuredKey = process.env.PUBLIC_JOB_API_KEY;
  const providedKey = req.headers["x-api-key"];

  if (!configuredKey) {
    return res.status(500).json({
      success: false,
      message: "Public job API key is not configured.",
    });
  }

  if (
    typeof providedKey !== "string" ||
    Buffer.byteLength(providedKey) !== Buffer.byteLength(configuredKey) ||
    !crypto.timingSafeEqual(
      Buffer.from(providedKey),
      Buffer.from(configuredKey)
    )
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid or missing API key.",
    });
  }

  next();
};

module.exports = verifyPublicJobApiKey;
