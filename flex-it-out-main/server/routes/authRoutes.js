const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { verifyToken } = require("../middleware/auth.js");

const router = express.Router();

// Temporary in-memory user stores
// Singleton Maps for user data
const users = global.users || new Map(); // email -> user
const usersById = global.usersById || new Map(); // id -> user

// Store Maps globally to prevent circular dependencies
global.users = users;
global.usersById = usersById;

// User Registration
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    if (users.has(email)) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save user with consistent ID format
    const userId = Math.floor(Math.random() * 1000000).toString();
    console.log("Generated user ID:", userId);

    const user = {
      id: userId,
      name,
      email,
      password: hashedPassword,
    };

    // Store user in both maps for efficient lookup
    users.set(email, user);
    usersById.set(userId, user);
    console.log("Stored user in maps:", { id: userId, name, email });
    console.log("usersById map keys:", Array.from(usersById.keys()));

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("Registration Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// User Login
router.post("/login", async (req, res) => {
  try {
    console.log("Login Request:", req.body);

    const { email, password } = req.body;

    // Check if user exists
    const user = users.get(email);
    if (!user) {
      console.log("User not found!");
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log("Password mismatch!");
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Generate JWT Token
    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET || "temp-secret-key",
      { expiresIn: "1h" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error("Login Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Protected route example
router.get("/protected-route", verifyToken, (req, res) => {
  const user = Array.from(users.values()).find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.json({
    message: "Access granted",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  });
});

module.exports = { router, users, usersById };
