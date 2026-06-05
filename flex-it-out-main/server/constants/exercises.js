const EXERCISE_TYPE = {
  REP_BASED: "REP_BASED",
  TIME_BASED: "TIME_BASED",
};

const INTENSITY = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
};

const INTENSITY_MULTIPLIER = {
  [INTENSITY.LOW]: 0.8,
  [INTENSITY.MEDIUM]: 1.0,
  [INTENSITY.HIGH]: 1.3,
};

const EXERCISES = {
  BICEP_CURLS: "Bicep Curls",
  SIDE_RAISES: "Side Raises",
  SQUATS: "Squats",
  OVERHEAD_PRESS: "Overhead Press",
  LUNGES: "Lunges",
  PUSH_UPS: "Push-ups",
  JUMPING_JACKS: "Jumping Jacks",
  PLANK: "Plank Hold",
};

const EXERCISE_CONFIG = {
  [EXERCISES.BICEP_CURLS]: {
    type: EXERCISE_TYPE.REP_BASED,
    caloriesPerRep: 0.5,
  },
  [EXERCISES.SIDE_RAISES]: {
    type: EXERCISE_TYPE.REP_BASED,
    caloriesPerRep: 0.4,
  },
  [EXERCISES.SQUATS]: {
    type: EXERCISE_TYPE.REP_BASED,
    caloriesPerRep: 0.8,
  },
  [EXERCISES.OVERHEAD_PRESS]: {
    type: EXERCISE_TYPE.REP_BASED,
    caloriesPerRep: 0.6,
  },
  [EXERCISES.LUNGES]: {
    type: EXERCISE_TYPE.REP_BASED,
    caloriesPerRep: 0.7,
  },
  [EXERCISES.PUSH_UPS]: {
    type: EXERCISE_TYPE.REP_BASED,
    caloriesPerRep: 0.6,
  },
  [EXERCISES.JUMPING_JACKS]: {
    type: EXERCISE_TYPE.REP_BASED,
    caloriesPerRep: 0.3,
  },
  [EXERCISES.PLANK]: {
    type: EXERCISE_TYPE.TIME_BASED,
    caloriesPerSecond: 0.05,
  },
};

// Function to calculate calories with intensity
const calculateCalories = (exercise, value, intensity = INTENSITY.MEDIUM) => {
  const config = EXERCISE_CONFIG[exercise];
  let baseCalories;

  if (config.type === EXERCISE_TYPE.REP_BASED) {
    baseCalories = config.caloriesPerRep * value;
  } else {
    baseCalories = config.caloriesPerSecond * value;
  }

  return baseCalories * INTENSITY_MULTIPLIER[intensity];
};

// For backward compatibility
const BASE_CALORIES_PER_REP = Object.fromEntries(
  Object.entries(EXERCISE_CONFIG)
    .filter(([, config]) => config.type === EXERCISE_TYPE.REP_BASED)
    .map(([exercise, config]) => [exercise, config.caloriesPerRep])
);
const CALORIES_PER_REP = BASE_CALORIES_PER_REP;

module.exports = {
  EXERCISES,
  EXERCISE_TYPE,
  EXERCISE_CONFIG,
  INTENSITY,
  INTENSITY_MULTIPLIER,
  BASE_CALORIES_PER_REP,
  CALORIES_PER_REP,
  calculateCalories,
};
