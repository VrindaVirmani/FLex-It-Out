const mongoose = require("mongoose");

const WorkoutSchema = new mongoose.Schema({
  reps: { type: Number, required: true }, // represents reps for rep-based exercises, seconds for time-based exercises
  exercise: { type: String, required: true },
  isTimeBased: { type: Boolean, default: false },
  date: { type: Date, default: Date.now },
});

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  workouts: [WorkoutSchema],
  dailyCalorieTarget: { type: Number, default: 100 },
  date: { type: Date, default: Date.now },
});

const User = mongoose.model("User", UserSchema);
module.exports = User;
