
import { useState, useRef, useEffect } from "react";

import TaskCard from "./TaskCard";
import { generateTaskPlan } from "../services/plannerApi";

export default function TaskPlanner() {
  const [goal, setGoal] = useState("");
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [completedTasks, setCompletedTasks] = useState([]);

  const abortControllerRef = useRef(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();

    if (abortControllerRef.current) return;

    const trimmedGoal = goal.trim();

    if (trimmedGoal.length < 3) {
      setError("Please enter a valid goal");
      return;
    }

    setLoading(true);
    setError("");

    const controller = new AbortController();

    abortControllerRef.current = controller;

    try {
      const result = await generateTaskPlan(
        trimmedGoal,
        controller.signal
      );

      controller.signal.throwIfAborted();

      setPlan(result);
      setCompletedTasks([]);

    } catch (error) {
      if (!controller.signal.aborted) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleToggleTask = (index) => {
    setCompletedTasks((prev) =>
      prev.includes(index)
        ? prev.filter((item) => item !== index)
        : [...prev, index]
    );
  };

  const handleReset = () => {
    if (abortControllerRef.current) return;

    setGoal("");
    setPlan(null);
    setError("");
    setCompletedTasks([]);
  };

  const totalTasks = plan?.tasks.length || 0;

  const totalMinutes =
    plan?.tasks.reduce(
      (total, task) => total + task.estimatedMinutes,
      0
    ) || 0;

  const progress = totalTasks
    ? Math.round(
        (completedTasks.length / totalTasks) * 100
      )
    : 0;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return (
    <div className="h-full overflow-y-auto bg-slate-950 text-white">

      <div className="mx-auto max-w-4xl space-y-6 p-6">

        <header className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-3xl font-bold text-indigo-400">
              AI Task Planner
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Turn your goals into actionable task plans.
            </p>
          </div>

          <button
            onClick={handleReset}
            disabled={loading}
            className="rounded-lg bg-slate-800 px-4 py-2 hover:bg-slate-700 disabled:opacity-50"
          >
            Reset
          </button>

        </header>

        {/* Goal input */}
        <form
          onSubmit={handleGenerate}
          className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5"
        >

          <label
            htmlFor="planner-goal"
            className="block font-semibold"
          >
            What do you want to accomplish?
          </label>

          <textarea
            id="planner-goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            disabled={loading}
            maxLength={5000}
            rows={4}
            placeholder="Create a plan to build a MERN authentication system..."
            className="w-full resize-y rounded-xl bg-slate-800 p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">

            <span className="text-xs text-slate-400">
              {goal.length}/5000 characters
            </span>

            <button
              type="submit"
              disabled={loading || goal.trim().length < 3}
              className="rounded-xl bg-indigo-600 px-6 py-3 font-medium hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading ? "Generating..." : "Generate Plan"}
            </button>

          </div>
        </form>

        {/* Loading state */}
        {loading && (
          <div
            role="status"
            className="animate-pulse rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-5 text-indigo-400"
          >
            Nexus AI is generating your structured task plan...
          </div>
        )}

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-950 p-4 text-red-400"
          >
            {error}
          </div>
        )}

        {/* Generated plan */}
        {plan && (
          <section className="space-y-5">

            <div>
              <h2 className="text-2xl font-bold">
                {plan.title}
              </h2>

              <p className="mt-2 text-slate-400">
                {plan.description}
              </p>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

              <div className="rounded-xl bg-slate-900 p-4">
                <p className="text-xs text-slate-400">
                  Total Tasks
                </p>

                <p className="mt-2 text-2xl font-bold">
                  {totalTasks}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900 p-4">
                <p className="text-xs text-slate-400">
                  Completed
                </p>

                <p className="mt-2 text-2xl font-bold text-green-400">
                  {completedTasks.length}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900 p-4">
                <p className="text-xs text-slate-400">
                  Estimated Time
                </p>

                <p className="mt-2 text-2xl font-bold">
                  {hours}h {minutes}m
                </p>
              </div>

              <div className="rounded-xl bg-slate-900 p-4">
                <p className="text-xs text-slate-400">
                  Progress
                </p>

                <p className="mt-2 text-2xl font-bold text-indigo-400">
                  {progress}%
                </p>
              </div>

            </div>

            {/* Progress bar */}
            <div className="rounded-xl bg-slate-900 p-4">

              <div className="mb-3 flex justify-between text-sm">
                <span>Task Progress</span>
                <span>{progress}%</span>
              </div>

              <div
                role="progressbar"
                aria-label="Task completion"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-3 overflow-hidden rounded-full bg-slate-800"
              >
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>

            </div>

            {/* Dynamic task cards */}
            <div className="space-y-3">

              {plan.tasks.map((task, index) => (
                <TaskCard
                  key={index}
                  task={task}
                  index={index}
                  completed={completedTasks.includes(index)}
                  onToggle={() => handleToggleTask(index)}
                />
              ))}

            </div>

          </section>
        )}

        {!plan && !loading && !error && (
          <div className="py-16 text-center text-slate-500">
            Enter your goal to generate your first AI task plan.
          </div>
        )}

      </div>
    </div>
  );
}
