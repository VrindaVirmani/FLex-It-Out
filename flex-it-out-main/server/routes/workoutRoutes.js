const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/auth");
const {
  EXERCISES,
  EXERCISE_CONFIG,
  calculateCalories,
} = require("../constants/exercises");

// Use global Maps for consistent data across routes
const userWorkouts = global.userWorkouts || new Map(); // userId -> workouts[]
const userTargets = global.userTargets || new Map(); // userId -> target

// Store workout Maps globally
global.userWorkouts = userWorkouts;
global.userTargets = userTargets;

// Debug helper
const debugUserData = (userId) => {
  console.log("\nDEBUG USER DATA:");
  console.log("Looking up user:", userId);
  console.log("Users by ID:", Array.from(global.usersById.keys()));
  console.log("Found user:", global.usersById.get(userId));
  console.log("Has workouts:", userWorkouts.has(userId));
  console.log("Workout count:", userWorkouts.get(userId)?.length || 0);
};

// Save a workout
router.post("/save", verifyToken, async (req, res) => {
  try {
    const { reps, exercise } = req.body;
    const userId = req.user.id;
    debugUserData(userId);

    if (!userWorkouts.has(userId)) {
      userWorkouts.set(userId, []);
    }

    // For time-based exercises, reps represents seconds
    const workout = {
      reps,
      exercise,
      date: new Date(),
      isTimeBased: EXERCISE_CONFIG[exercise]?.type === "TIME_BASED",
      userId, // Add userId to workout for tracking
    };
    console.log("Adding workout:", workout);
    userWorkouts.get(userId).push(workout);

    res.json({ message: "Workout saved successfully" });
  } catch (error) {
    console.error("Error saving workout:", error);
    res.status(500).json({ message: "Error saving workout" });
  }
});

// Get today's workouts
router.get("/today", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const workouts = userWorkouts.get(userId) || [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayWorkouts = workouts.filter((workout) => {
      const workoutDate = new Date(workout.date);
      workoutDate.setHours(0, 0, 0, 0);
      return workoutDate.getTime() === today.getTime();
    });

    res.json(todayWorkouts);
  } catch (error) {
    console.error("Error fetching workouts:", error);
    res.status(500).json({ message: "Error fetching workouts" });
  }
});

// Update daily calorie target
router.post("/target", verifyToken, async (req, res) => {
  try {
    const { target } = req.body;
    const userId = req.user.id;

    userTargets.set(userId, target);
    res.json({ message: "Calorie target updated successfully" });
  } catch (error) {
    console.error("Error updating target:", error);
    res.status(500).json({ message: "Error updating target" });
  }
});

// Get daily calorie target
router.get("/target", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const target = userTargets.get(userId) || 0;
    res.json({ target });
  } catch (error) {
    console.error("Error fetching target:", error);
    res.status(500).json({ message: "Error fetching target" });
  }
});

// Get leaderboard data for a specific exercise
router.get("/leaderboard/:exercise", verifyToken, async (req, res) => {
  try {
    const exercise = decodeURIComponent(req.params.exercise);

    // Initialize empty array if userWorkouts Map is undefined
    if (!userWorkouts) {
      return res.json([]);
    }

    console.log("User IDs in system:", Array.from(global.usersById.keys()));
    console.log("Current user ID:", req.user.id);
    console.log("User workouts Map keys:", Array.from(userWorkouts.keys()));
    console.log("UsersById Map keys:", Array.from(global.usersById.keys()));

    const leaderboardData = Array.from(userWorkouts.entries())
      .map(([userId, workouts]) => {
        console.log("\nProcessing workouts for userId:", userId);
        const user = global.usersById.get(userId);
        console.log(
          "Found user:",
          user ? { id: user.id, name: user.name } : null
        );

        // Filter workouts for the specific exercise
        const exerciseWorkouts = workouts.filter(
          (w) => w.exercise === exercise
        );

        const totals = exerciseWorkouts.reduce(
          (acc, workout) => {
            const value = workout.reps;
            return {
              reps: workout.isTimeBased ? acc.reps : acc.reps + value,
              seconds: workout.isTimeBased ? acc.seconds + value : acc.seconds,
              calories: acc.calories + calculateCalories(exercise, value),
            };
          },
          { reps: 0, seconds: 0, calories: 0 }
        );

        const isCurrentUser = userId === req.user.id;
        return {
          _id: userId,
          name: user ? user.name : `User ${userId.slice(0, 4)}`,
          totalReps: totals.reps,
          totalSeconds: totals.seconds,
          totalCalories: totals.calories,
        };
      })
      .filter((user) => user.totalReps > 0 || user.totalSeconds > 0); // Only include users who have done this exercise

    leaderboardData.sort((a, b) => {
      // Sort by reps for rep-based exercises, time for time-based exercises
      if (EXERCISE_CONFIG[exercise]?.type === "TIME_BASED") {
        return b.totalSeconds - a.totalSeconds;
      }
      return b.totalReps - a.totalReps;
    });

    res.json(leaderboardData);
  } catch (error) {
    console.error("Error fetching exercise leaderboard:", error);
    res.status(500).json({ message: "Error fetching exercise leaderboard" });
  }
});

// Get leaderboard data - all exercises
router.get("/leaderboard", verifyToken, async (req, res) => {
  try {
    // Initialize empty array if userWorkouts Map is undefined
    if (!userWorkouts) {
      return res.json([]);
    }

    console.log("\n=== ALL EXERCISES LEADERBOARD ===");
    console.log("Global usersById keys:", Array.from(global.usersById.keys()));
    console.log(
      "Global userWorkouts keys:",
      Array.from(global.userWorkouts.keys())
    );

    const leaderboardData = Array.from(userWorkouts.entries()).map(
      ([userId, workouts]) => {
        debugUserData(userId);
        const totals = workouts.reduce(
          (acc, workout) => {
            const exercise = workout.exercise || EXERCISES.BICEP_CURLS;
            const value = workout.reps;
            return {
              reps: workout.isTimeBased ? acc.reps : acc.reps + value,
              seconds: workout.isTimeBased ? acc.seconds + value : acc.seconds,
              calories: acc.calories + calculateCalories(exercise, value),
            };
          },
          { reps: 0, seconds: 0, calories: 0 }
        );

        // Get user directly from usersById Map
        const user = global.usersById.get(userId);
        const isCurrentUser = userId === req.user.id;
        return {
          _id: userId,
          name: user ? user.name : `User ${userId.slice(0, 4)}`,
          totalReps: totals.reps,
          totalSeconds: totals.seconds,
          totalCalories: totals.calories,
        };
      }
    );

    leaderboardData.sort((a, b) => b.totalCalories - a.totalCalories);
    res.json(leaderboardData);
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    res.status(500).json({ message: "Error fetching leaderboard" });
  }
});

module.exports = router;
