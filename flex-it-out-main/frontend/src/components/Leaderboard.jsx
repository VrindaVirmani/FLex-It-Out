import { useState, useEffect } from "react";
import {
  EXERCISES,
  EXERCISE_CONFIG,
  EXERCISE_TYPE,
} from "../constants/exercises";

const Leaderboard = () => {
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedExercise, setSelectedExercise] = useState("All");

  useEffect(() => {
    fetchLeaderboardData();
  }, [selectedExercise]);

  const fetchLeaderboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const endpoint =
        selectedExercise === "All"
          ? "/api/workouts/leaderboard"
          : `/api/workouts/leaderboard/${encodeURIComponent(selectedExercise)}`;

      const response = await fetch(endpoint, {
        headers: {
          Authorization: token,
        },
      });
      const data = await response.json();
      setLeaderboardData(data);
      setError(null);
    } catch (err) {
      console.error("Error fetching leaderboard:", err);
      setError("Failed to load leaderboard data");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-8 flex items-center justify-center">
        <div className="text-xl">Loading leaderboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-8 flex items-center justify-center">
        <div className="text-red-500 text-xl">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">
          Workout Leaderboard
        </h1>

        {/* Exercise Filter */}
        <div className="mb-8">
          <select
            value={selectedExercise}
            onChange={(e) => setSelectedExercise(e.target.value)}
            className="w-full md:w-auto px-4 py-2 bg-gray-800 text-white rounded-md"
          >
            <option value="All">All Exercises</option>
            {Object.values(EXERCISES).map((exercise) => (
              <option key={exercise} value={exercise}>
                {exercise}
              </option>
            ))}
          </select>
        </div>

        {/* Leaderboard Table */}
        <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-700">
                <th className="px-6 py-3 text-left">Rank</th>
                <th className="px-6 py-3 text-left">Name</th>
                <th className="px-6 py-3 text-right">
                  {selectedExercise === "All"
                    ? "Total Score"
                    : EXERCISE_CONFIG[selectedExercise]?.type ===
                      EXERCISE_TYPE.TIME_BASED
                    ? "Total Time"
                    : "Total Reps"}
                </th>
                <th className="px-6 py-3 text-right">Calories Burned</th>
              </tr>
            </thead>
            <tbody>
              {leaderboardData.map((user, index) => (
                <tr
                  key={user._id}
                  className={`border-t border-gray-700 ${
                    index % 2 === 0 ? "bg-gray-800" : "bg-gray-750"
                  }`}
                >
                  <td className="px-6 py-4">
                    {index === 0 && "🥇"}
                    {index === 1 && "🥈"}
                    {index === 2 && "🥉"}
                    {index > 2 && `#${index + 1}`}
                  </td>
                  <td className="px-6 py-4">{user.name}</td>
                  <td className="px-6 py-4 text-right text-orange-400">
                    {selectedExercise === "All"
                      ? `${user.totalReps} reps, ${user.totalSeconds}s`
                      : EXERCISE_CONFIG[selectedExercise]?.type ===
                        EXERCISE_TYPE.TIME_BASED
                      ? `${user.totalSeconds}s`
                      : `${user.totalReps} reps`}
                  </td>
                  <td className="px-6 py-4 text-right text-green-400">
                    {user.totalCalories.toFixed(1)}
                  </td>
                </tr>
              ))}
              {leaderboardData.length === 0 && (
                <tr>
                  <td
                    colSpan="4"
                    className="px-6 py-4 text-center text-gray-400"
                  >
                    No data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
