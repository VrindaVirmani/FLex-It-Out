import { useRef, useEffect, useState } from "react";
import { Camera } from "@mediapipe/camera_utils";
import { Pose, POSE_CONNECTIONS } from "@mediapipe/pose";
import { drawConnectors, drawLandmarks } from "@mediapipe/drawing_utils";
import {
  EXERCISES,
  EXERCISE_CONFIG,
  EXERCISE_TYPE,
  calculateCalories,
} from "../constants/exercises";

const PoseDetector = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [counter, setCounter] = useState(0); // reps for rep-based, seconds for time-based
  const [stage, setStage] = useState(null);
  const stageRef = useRef(null);
  const timerRef = useRef(null);
  let camera = null;
  let pose = null;
  const [isSaved, setIsSaved] = useState(false);
  const [currentExercise, setCurrentExercise] = useState(EXERCISES.BICEP_CURLS);
  const [calories, setCalories] = useState(0);
  const [isTracking, setIsTracking] = useState(false);

  const calculateAngle = (a, b, c) => {
    const radians =
      Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs((radians * 180.0) / Math.PI);
    return angle > 180 ? 360 - angle : angle;
  };

  // Handle time-based exercise tracking
  useEffect(() => {
    if (
      EXERCISE_CONFIG[currentExercise].type === EXERCISE_TYPE.TIME_BASED &&
      isTracking
    ) {
      timerRef.current = setInterval(() => {
        setCounter((prev) => {
          const newValue = prev + 1;
          setCalories(
            (prevCal) => prevCal + calculateCalories(currentExercise, 1)
          );
          return newValue;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [currentExercise, isTracking]);

  const processExercise = (results, ctx) => {
    if (
      !isTracking &&
      EXERCISE_CONFIG[currentExercise].type === EXERCISE_TYPE.TIME_BASED
    ) {
      return;
    }

    switch (currentExercise) {
      case EXERCISES.BICEP_CURLS:
        return processBicepCurls(results, ctx);
      case EXERCISES.SIDE_RAISES:
        return processSideRaises(results, ctx);
      case EXERCISES.SQUATS:
        return processSquats(results, ctx);
      case EXERCISES.OVERHEAD_PRESS:
        return processOverheadPress(results, ctx);
      case EXERCISES.LUNGES:
        return processLunges(results, ctx);
      case EXERCISES.PUSH_UPS:
        return processPushUps(results, ctx);
      case EXERCISES.JUMPING_JACKS:
        return processJumpingJacks(results, ctx);
      case EXERCISES.PLANK:
        return processPlank(results, ctx);
      default:
        return;
    }
  };

  const processLunges = (results, ctx) => {
    const hip = results.poseLandmarks[24];
    const knee = results.poseLandmarks[26];
    const ankle = results.poseLandmarks[28];
    const otherKnee = results.poseLandmarks[25];

    if (hip && knee && ankle && otherKnee) {
      const angle = calculateAngle(hip, knee, ankle);
      const otherLegAngle = calculateAngle(hip, otherKnee, ankle);
      ctx.fillText(`Front Knee Angle: ${angle.toFixed(1)}°`, 10, 30);

      if (angle < 100 && otherLegAngle > 150) {
        if (stageRef.current === "up") {
          setCounter((prevCount) => prevCount + 1);
          setCalories((prev) => prev + calculateCalories(currentExercise, 1));
          setStage("down");
        } else if (stageRef.current === null) {
          setStage("down");
        }
      } else if (angle > 160 && stageRef.current === "down") {
        setStage("up");
      }
    }
  };

  const processPushUps = (results, ctx) => {
    const shoulder = results.poseLandmarks[12];
    const elbow = results.poseLandmarks[14];
    const wrist = results.poseLandmarks[16];
    const hip = results.poseLandmarks[24];

    if (shoulder && elbow && wrist && hip) {
      const angle = calculateAngle(shoulder, elbow, wrist);
      const bodyAngle = calculateAngle(shoulder, hip, wrist);
      ctx.fillText(`Elbow Angle: ${angle.toFixed(1)}°`, 10, 30);
      ctx.fillText(`Body Angle: ${bodyAngle.toFixed(1)}°`, 10, 50);

      if (angle < 90 && bodyAngle > 150) {
        if (stageRef.current === "up") {
          setCounter((prevCount) => prevCount + 1);
          setCalories((prev) => prev + calculateCalories(currentExercise, 1));
          setStage("down");
        } else if (stageRef.current === null) {
          setStage("down");
        }
      } else if (
        angle > 160 &&
        bodyAngle > 150 &&
        stageRef.current === "down"
      ) {
        setStage("up");
      }
    }
  };

  const processJumpingJacks = (results, ctx) => {
    const shoulder = results.poseLandmarks[12];
    const hip = results.poseLandmarks[24];
    const ankle = results.poseLandmarks[28];
    const wrist = results.poseLandmarks[16];

    if (shoulder && hip && ankle && wrist) {
      const armAngle = calculateAngle(hip, shoulder, wrist);
      const legAngle = calculateAngle(hip, ankle, shoulder);
      ctx.fillText(`Arm Angle: ${armAngle.toFixed(1)}°`, 10, 30);
      ctx.fillText(`Leg Angle: ${legAngle.toFixed(1)}°`, 10, 50);

      if (armAngle > 150 && legAngle < 30) {
        if (stageRef.current === "in") {
          setCounter((prevCount) => prevCount + 1);
          setCalories((prev) => prev + calculateCalories(currentExercise, 1));
          setStage("out");
        } else if (stageRef.current === null) {
          setStage("out");
        }
      } else if (armAngle < 30 && legAngle < 20 && stageRef.current === "out") {
        setStage("in");
      }
    }
  };

  const processPlank = (results, ctx) => {
    const shoulder = results.poseLandmarks[12];
    const hip = results.poseLandmarks[24];
    const ankle = results.poseLandmarks[28];

    if (shoulder && hip && ankle) {
      const bodyAngle = calculateAngle(shoulder, hip, ankle);
      ctx.fillText(`Body Angle: ${bodyAngle.toFixed(1)}°`, 10, 30);

      // Check if body is aligned properly for plank
      if (bodyAngle > 150) {
        if (!isTracking) {
          setIsTracking(true);
        }
        ctx.fillText("Plank form good", 10, 50);
      } else {
        if (isTracking) {
          setIsTracking(false);
        }
        ctx.fillText("Align body straight", 10, 50);
      }
    }
  };

  const processBicepCurls = (results, ctx) => {
    const shoulder = results.poseLandmarks[12];
    const elbow = results.poseLandmarks[14];
    const wrist = results.poseLandmarks[16];

    if (shoulder && elbow && wrist) {
      const angle = calculateAngle(shoulder, elbow, wrist);
      ctx.fillText(`Elbow Angle: ${angle.toFixed(1)}°`, 10, 30);

      if (angle > 160) {
        if (stageRef.current === "bent") {
          setCounter((prevCount) => prevCount + 1);
          setCalories((prev) => prev + calculateCalories(currentExercise, 1));
          setStage("straight");
        } else if (stageRef.current === null) {
          setStage("straight");
        }
      } else if (angle < 60 && stageRef.current === "straight") {
        setStage("bent");
      }
    }
  };

  const processSideRaises = (results, ctx) => {
    const shoulder = results.poseLandmarks[12];
    const elbow = results.poseLandmarks[14];
    const hip = results.poseLandmarks[24];

    if (shoulder && elbow && hip) {
      const angle = calculateAngle(hip, shoulder, elbow);
      ctx.fillText(`Shoulder Angle: ${angle.toFixed(1)}°`, 10, 30);

      if (angle > 80) {
        if (stageRef.current === "down") {
          setCounter((prevCount) => prevCount + 1);
          setCalories((prev) => prev + calculateCalories(currentExercise, 1));
          setStage("up");
        } else if (stageRef.current === null) {
          setStage("up");
        }
      } else if (angle < 20 && stageRef.current === "up") {
        setStage("down");
      }
    }
  };

  const processSquats = (results, ctx) => {
    const hip = results.poseLandmarks[24];
    const knee = results.poseLandmarks[26];
    const ankle = results.poseLandmarks[28];

    if (hip && knee && ankle) {
      const angle = calculateAngle(hip, knee, ankle);
      ctx.fillText(`Knee Angle: ${angle.toFixed(1)}°`, 10, 30);

      if (angle > 160) {
        if (stageRef.current === "down") {
          setCounter((prevCount) => prevCount + 1);
          setCalories((prev) => prev + calculateCalories(currentExercise, 1));
          setStage("up");
        } else if (stageRef.current === null) {
          setStage("up");
        }
      } else if (angle < 90 && stageRef.current === "up") {
        setStage("down");
      }
    }
  };

  const processOverheadPress = (results, ctx) => {
    const shoulder = results.poseLandmarks[12];
    const elbow = results.poseLandmarks[14];
    const wrist = results.poseLandmarks[16];

    if (shoulder && elbow && wrist) {
      const angle = calculateAngle(shoulder, elbow, wrist);
      ctx.fillText(`Press Angle: ${angle.toFixed(1)}°`, 10, 30);

      if (angle < 60) {
        if (stageRef.current === "up") {
          setCounter((prevCount) => prevCount + 1);
          setCalories((prev) => prev + calculateCalories(currentExercise, 1));
          setStage("down");
        } else if (stageRef.current === null) {
          setStage("down");
        }
      } else if (angle > 160 && stageRef.current === "down") {
        setStage("up");
      }
    }
  };

  useEffect(() => {
    return () => {
      if (camera) {
        camera.stop();
      }
    };
  }, []);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  const onResults = (results) => {
    if (!canvasRef.current || !videoRef.current) return;

    const ctx = canvasRef.current.getContext("2d");
    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    if (results.image) {
      ctx.save();
      ctx.drawImage(
        results.image,
        0,
        0,
        canvasRef.current.width,
        canvasRef.current.height
      );
    }

    if (results.poseLandmarks) {
      drawConnectors(ctx, results.poseLandmarks, POSE_CONNECTIONS, {
        color: "#00FF00",
        lineWidth: 2,
      });
      drawLandmarks(ctx, results.poseLandmarks, {
        color: "#FF0000",
        lineWidth: 1,
        radius: 3,
      });

      ctx.font = "20px Arial";
      ctx.fillStyle = "white";
      processExercise(results, ctx);
      ctx.fillText(`Stage: ${stageRef.current || "Initializing..."}`, 10, 60);
    }
    ctx.restore();
  };

  useEffect(() => {
    if (videoRef.current) {
      pose = new Pose({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
      });

      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      pose.onResults(onResults);

      camera = new Camera(videoRef.current, {
        onFrame: async () => {
          await pose.send({ image: videoRef.current });
        },
        width: 480,
        height: 360,
      });

      camera.start();
    }
  }, []);

  const resetCounter = () => {
    setCounter(0);
    setStage(null);
    setCalories(0);
    setIsTracking(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  };

  const switchExercise = (exercise) => {
    setCurrentExercise(exercise);
    resetCounter();
  };

  const saveCounter = async () => {
    if (isSaved) return; // Prevent multiple saves

    const token = localStorage.getItem("token");
    try {
      const response = await fetch("/api/workouts/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token, // Remove "Bearer "
        },
        body: JSON.stringify({ reps: counter, exercise: currentExercise }),
      });

      const result = await response.json();
      console.log("Workout saved:", result);

      alert("Workout saved successfully!");
      setIsSaved(true);

      // Trigger a custom event to notify Challenge component
      const savedEvent = new CustomEvent("workoutSaved");
      window.dispatchEvent(savedEvent);
    } catch (error) {
      console.error("Error saving workout:", error);
      alert("Failed to save data. Please try again."); // Show error alert
    }
  };

  return (
    <div className="flex justify-center items-center  bg-gray-900 text-white">
      <div className="flex flex-col sm:flex-row items-center bg-gray-800 p-4 rounded-lg shadow-lg gap-4">
        {/* Video + Canvas */}
        <div className="relative w-[480px] h-[360px]">
          <video ref={videoRef} className="hidden" />
          <canvas
            ref={canvasRef}
            className="w-full h-full rounded-lg shadow-lg"
          />
        </div>

        {/* Counter & Controls */}
        <div className="flex flex-col items-center bg-gray-700 p-4 rounded-md shadow-md w-[280px]">
          <h2 className="text-lg font-semibold mb-2">Workout Tracker</h2>

          {/* Exercise Selector */}
          <div className="w-full mb-4">
            <select
              value={currentExercise}
              onChange={(e) => switchExercise(e.target.value)}
              className="w-full p-2 bg-gray-800 text-white rounded-md"
            >
              {Object.values(EXERCISES).map((exercise) => (
                <option key={exercise} value={exercise}>
                  {exercise}
                </option>
              ))}
            </select>
          </div>

          <p className="text-md mb-2">
            Reps: <span className="font-bold text-orange-400">{counter}</span>
          </p>
          <p className="text-md mb-2">
            Calories:{" "}
            <span className="font-bold text-green-400">
              {calories.toFixed(1)}
            </span>
          </p>
          <p className="text-md mb-3">Stage: {stage || "Initializing..."}</p>

          {EXERCISE_CONFIG[currentExercise].type ===
          EXERCISE_TYPE.TIME_BASED ? (
            <div className="flex gap-2 mb-2">
              <button
                onClick={() => setIsTracking((prev) => !prev)}
                className={`${
                  isTracking
                    ? "bg-red-500 hover:bg-red-600"
                    : "bg-green-500 hover:bg-green-600"
                } text-white font-semibold py-1 px-3 rounded-md w-full transition duration-300`}
              >
                {isTracking ? "Stop" : "Start"}
              </button>
              <button
                onClick={resetCounter}
                className="bg-gray-500 hover:bg-gray-600 text-white font-semibold py-1 px-3 rounded-md transition duration-300"
              >
                Reset
              </button>
            </div>
          ) : (
            <button
              onClick={resetCounter}
              className="bg-red-500 hover:bg-red-600 text-white font-semibold py-1 px-3 rounded-md mb-2 w-full transition duration-300"
            >
              Reset
            </button>
          )}

          <button
            onClick={saveCounter}
            className="bg-green-500 hover:bg-green-600 text-white font-semibold py-1 px-3 rounded-md w-full transition duration-300"
          >
            Save Workout
          </button>
        </div>
      </div>
    </div>
  );
};

export default PoseDetector;
