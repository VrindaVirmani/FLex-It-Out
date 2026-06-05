// auth.js
const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
  const authHeader = req.header("Authorization");
  if (!authHeader) return res.status(401).json({ message: "Access Denied" });

  // Extract token from Bearer format
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.substring(7)
    : authHeader;

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    console.log("\n=== AUTH MIDDLEWARE ===");
    console.log("Verified token:", verified);
    req.user = verified;

    // Debug user lookup
    console.log("Looking for user ID:", verified.id);
    console.log("Global usersById keys:", Array.from(global.usersById.keys()));
    const user = global.usersById.get(verified.id);
    console.log("Found user:", user ? { id: user.id, name: user.name } : null);

    if (!user) {
      console.log("WARNING: User not found in global usersById Map");
    }
    next();
  } catch (err) {
    res.status(400).json({ message: "Invalid Token" });
  }
};

module.exports = { verifyToken };
