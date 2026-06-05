const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
require("dotenv").config();

// Basic Express setup
const app = express();
app.use(cors());
app.use(express.json());

// Error handling
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (error) => {
  console.error("Unhandled Rejection:", error);
  process.exit(1);
});

// Main routes
app.get("/", (req, res) => {
  res.json({
    message: "Server is running",
    mongodb:
      mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
  });
});

// Load routes
try {
  console.log("Loading auth routes...");
  const { router: authRoutes } = require("./routes/authRoutes");
  app.use("/api/auth", authRoutes);
  console.log("Auth routes loaded successfully");

  console.log("Loading workout routes...");
  const workoutRoutes = require("./routes/workoutRoutes");
  app.use("/api/workouts", workoutRoutes);
  console.log("Workout routes loaded successfully");
} catch (error) {
  console.error("Error loading routes:", error);
  process.exit(1);
}

// Create HTTP server
const server = http.createServer(app);

// Error handling for server
server.on("error", (error) => {
  console.error("Server error:", error);
  if (error.code === "EADDRINUSE") {
    console.error("Port is already in use");
    process.exit(1);
  }
});

// Start server function
const startServer = async () => {
  try {
    // Start the HTTP server (skipping MongoDB for now)
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log("-----------------------------");
      console.log(`Server is running on port ${PORT}`);
      console.log("MongoDB Connection State:", mongoose.connection.readyState);
      console.log("Test the server with: curl http://localhost:" + PORT);
      console.log("-----------------------------");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

// Initialize server
console.log("Starting server initialization...");
startServer();
