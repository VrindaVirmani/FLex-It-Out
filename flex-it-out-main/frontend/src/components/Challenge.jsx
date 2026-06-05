import { useState, useEffect } from "react";
import { EXERCISES, CALORIES_PER_REP } from "../constants/exercises";
import LoadingSpinner from "./LoadingSpinner";

const Challenge = () => {
  const [dailyTarget, setDailyTarget] = useState(100);
  const [dailyProgress, setDailyProgress] = useState(0);
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchData();

    // Listen for workout saved events
    const handleWorkoutSaved = () => {
      fetchData();
    };
    window.addEventListener("workoutSaved", handleWorkoutSaved);

    return () => {
      window.removeEventListener("workoutSaved", handleWorkoutSaved);
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([fetchTodayWorkouts(), fetchCalorieTarget()]);
    } catch (error) {
      console.error("Failed to load challenge data:", error);
      setError("Failed to load challenge data. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  };

  const makeAuthRequest = async (url, options = {}) => {
    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("No authentication token found");
    }

    console.log("Making request to:", url);
    console.log("Token:", token);

    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    console.log("Response:", { status: response.status, data });

    if (!response.ok) {
      throw new Error(
        data.message || `Request failed with status ${response.status}`
      );
    }

    return data;
  };

  const fetchCalorieTarget = async () => {
    try {
      const data = await makeAuthRequest("/api/workouts/target");
      setDailyTarget(data.target);
    } catch (error) {
      console.error("Failed to fetch calorie target:", error);
      throw error;
    }
  };

  const fetchTodayWorkouts = async () => {
    try {
      const data = await makeAuthRequest("/api/workouts/today");
      setWorkoutHistory(data);

      // Calculate total calories burned today
      const totalCalories = data.reduce((total, workout) => {
        const exercise = workout.exercise || EXERCISES.BICEP_CURLS;
        return total + workout.reps * CALORIES_PER_REP[exercise];
      }, 0);

      setDailyProgress(totalCalories);
    } catch (error) {
      console.error("Failed to fetch today's workouts:", error);
      throw error;
    }
  };

  const updateCalorieTarget = async (newTarget) => {
    setUpdating(true);
    try {
      await makeAuthRequest("/api/workouts/target", {
        method: "POST",
        body: JSON.stringify({ target: newTarget }),
      });

      setDailyTarget(newTarget);
      setError(null);
    } catch (error) {
      console.error("Failed to update target:", error);
      setError("Failed to update target. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  const calculateProgress = () => {
    return Math.min((dailyProgress / dailyTarget) * 100, 100);
  };

  const getExerciseBreakdown = () => {
    const breakdown = {};
    workoutHistory.forEach((workout) => {
      const exercise = workout.exercise || EXERCISES.BICEP_CURLS;
      if (!breakdown[exercise]) {
        breakdown[exercise] = {
          reps: 0,
          calories: 0,
        };
      }
      breakdown[exercise].reps += workout.reps;
      breakdown[exercise].calories += workout.reps * CALORIES_PER_REP[exercise];
    });
    return breakdown;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-8">
        <div className="max-w-4xl mx-auto h-[60vh] flex items-center justify-center">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">Daily Challenge</h1>

        {error && (
          <div className="bg-red-500 text-white p-4 rounded-lg mb-8">
            {error}
          </div>
        )}

        {/* Progress Bar */}
        <div className="bg-gray-700 rounded-full h-6 mb-8">
          <div
            className="bg-green-500 h-6 rounded-full transition-all duration-500"
            style={{ width: `${calculateProgress()}%` }}
          >
            <span className="flex justify-center items-center h-full text-sm font-semibold">
              {dailyProgress.toFixed(1)} / {dailyTarget} cal
            </span>
          </div>
        </div>

        {/* Target Setter */}
        <div className="bg-gray-800 p-6 rounded-lg mb-8">
          <h2 className="text-xl font-semibold mb-4">Set Daily Target</h2>
          <div className="flex gap-4">
            <div className="relative flex-1">
              <input
                type="number"
                value={dailyTarget}
                onChange={(e) => {
                  const newTarget = Math.max(1, parseInt(e.target.value) || 0);
                  updateCalorieTarget(newTarget);
                }}
                className={`bg-gray-700 text-white px-4 py-2 rounded-md w-full ${
                  updating ? "opacity-50" : ""
                }`}
                min="1"
                disabled={updating}
              />
              {updating && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-6 h-6 border-t-2 border-b-2 border-blue-500 rounded-full animate-spin"></div>
                </div>
              )}
            </div>
            <button
              className={`px-6 py-2 rounded-md font-semibold transition duration-300 ${
                updating
                  ? "bg-gray-500 cursor-not-allowed"
                  : "bg-blue-500 hover:bg-blue-600"
              }`}
              onClick={() => updateCalorieTarget(100)}
              disabled={updating}
            >
              Reset
            </button>
          </div>
        </div>

        {/* Exercise Breakdown */}
        <div className="bg-gray-800 p-6 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Today&apos;s Breakdown</h2>
          <div className="grid gap-4">
            {Object.entries(getExerciseBreakdown()).map(([exercise, stats]) => (
              <div key={exercise} className="bg-gray-700 p-4 rounded-md">
                <h3 className="font-semibold text-lg mb-2">{exercise}</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-400">Total Reps</p>
                    <p className="font-semibold text-orange-400">
                      {stats.reps}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Calories Burned</p>
                    <p className="font-semibold text-green-400">
                      {stats.calories.toFixed(1)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            {workoutHistory.length === 0 && (
              <div className="text-gray-400 text-center py-4">
                No workouts recorded today
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Challenge;
