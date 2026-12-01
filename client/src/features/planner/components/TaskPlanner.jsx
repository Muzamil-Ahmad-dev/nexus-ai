import { useState } from "react";

import TaskCard from "./TaskCard";
import SavedPlansSidebar from "./SavedPlansSidebar";
import useTaskPlans from "../hooks/useTaskPlans";

export default function TaskPlanner() {
  const {
    plans,
    activePlan,
    listLoading,
    busy,
    operation,
    generating,
    updatingTask,
    loadingMore,
    listError,
    error,
    setError,
    hasMorePlans,
    refreshPlans,
    loadMorePlans,
    selectPlan,
    startNewPlan,
    generatePlan,
    toggleTask,
    removePlan,
  } = useTaskPlans();

  const [goal, setGoal] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const disabled = busy || listLoading;

  const handleGenerate = async (e) => {
    e.preventDefault();

    if (disabled) return;

    const result = await generatePlan(goal);

    if (result) {
      setGoal("");
      setSidebarOpen(false);
    }
  };

  const handleNewPlan = () => {
    if (startNewPlan()) {
      setGoal("");
      setSidebarOpen(false);
    }
  };

  const handleSelect = async (planId) => {
    const result = await selectPlan(planId);

    if (result) {
      setGoal("");
      setSidebarOpen(false);
    }
  };

  const handleDelete = async (plan) => {
    if (disabled) return;

    const confirmed = window.confirm(
      `Delete "${plan.title}" permanently?`
    );

    if (!confirmed) return;

    await removePlan(plan._id);
  };

  const totalTasks = activePlan?.tasks.length || 0;

  const completedTasks =
    activePlan?.tasks.filter(
      (task) => task.completed
    ).length || 0;

  const totalMinutes =
    activePlan?.tasks.reduce(
      (total, task) => total + task.estimatedMinutes,
      0
    ) || 0;

  const progress = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const stats = [
    {
      label: "Total Tasks",
      value: totalTasks,
      color: "text-white",
    },
    {
      label: "Completed",
      value: completedTasks,
      color: "text-green-400",
    },
    {
      label: "Estimated Time",
      value: `${hours}h ${minutes}m`,
      color: "text-white",
    },
    {
      label: "Progress",
      value: `${progress}%`,
      color: "text-indigo-400",
    },
  ];

  return (
    <div className="relative flex h-full min-h-0 overflow-hidden bg-slate-950 text-white">

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close saved plans overlay"
          onClick={() => setSidebarOpen(false)}
          className="absolute inset-0 z-20 bg-black/60 lg:hidden"
        />
      )}

      <div
        className={`absolute inset-y-0 left-0 z-30 w-72 max-w-[85%] shrink-0 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        <SavedPlansSidebar
          plans={plans}
          activePlanId={activePlan?._id}
          loading={listLoading}
          disabled={disabled}
          error={listError}
          hasNextPage={hasMorePlans}
          loadingMore={loadingMore}
          onNewPlan={handleNewPlan}
          onSelect={handleSelect}
          onDelete={handleDelete}
          onRefresh={refreshPlans}
          onLoadMore={loadMorePlans}
          onClose={() => setSidebarOpen(false)}
        />
      </div>

      <section className="flex min-w-0 flex-1 flex-col">

        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/50 px-4 py-4 sm:px-6">

          <div className="flex min-w-0 items-center gap-3">

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 lg:hidden"
            >
              Plans
            </button>

            <div className="min-w-0">
              <h1 className="text-xl font-bold text-indigo-400 sm:text-2xl">
                AI Task Planner
              </h1>

              <p className="mt-1 text-xs text-slate-400">
                Plan smarter. Track your progress.
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={handleNewPlan}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium transition hover:bg-indigo-500 disabled:opacity-50"
          >
            + New Plan
          </button>

        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">

          <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">

            {error && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-400"
              >
                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                >
                  X
                </button>
              </div>
            )}

            {listLoading && (
              <div
                role="status"
                aria-label="Loading task planner"
                className="animate-pulse space-y-4"
              >
                <div className="h-12 w-2/3 rounded-xl bg-slate-900" />
                <div className="h-36 rounded-xl bg-slate-900" />
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="h-24 rounded-xl bg-slate-900"
                    />
                  ))}
                </div>
              </div>
            )}

            {!activePlan && !listLoading && (
              <form
                onSubmit={handleGenerate}
                className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-8"
              >

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="4" y="3" width="16" height="18" rx="2" />
                    <path d="m8 9 2 2 4-4M8 16h8" />
                  </svg>
                </div>

                <div>
                  <h2 className="text-2xl font-bold">
                    Turn goals into action
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Describe your goal and Nexus AI will create a structured, actionable plan that you can save and track.
                  </p>
                </div>

                <label
                  htmlFor="planner-goal"
                  className="block text-sm font-medium"
                >
                  What do you want to accomplish?
                </label>

                <textarea
                  id="planner-goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  disabled={disabled}
                  maxLength={5000}
                  rows={5}
                  placeholder="Build a production-ready MERN application..."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 p-4 text-sm leading-relaxed text-white outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <span className="text-xs text-slate-500">
                    {goal.length}/5000 characters
                  </span>

                  <button
                    type="submit"
                    disabled={disabled || goal.trim().length < 3}
                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-medium transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generating
                      ? "Generating Plan..."
                      : "Generate Plan"}
                  </button>

                </div>

                {!generating && (
                  <div className="border-t border-slate-800 pt-4">

                    <p className="mb-3 text-xs text-slate-500">
                      Try an example
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {[
                        "Learn MERN Stack",
                        "Build an AI SaaS",
                        "Prepare for a coding interview",
                      ].map((example) => (
                        <button
                          key={example}
                          type="button"
                          disabled={disabled}
                          onClick={() => setGoal(example)}
                          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 transition hover:border-indigo-500 hover:text-indigo-400 disabled:opacity-50"
                        >
                          {example}
                        </button>
                      ))}
                    </div>

                  </div>
                )}

              </form>
            )}

            {generating && (
              <div
                role="status"
                className="flex items-center gap-4 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-5"
              >
                <div className="h-6 w-6 shrink-0 animate-spin rounded-full border-2 border-indigo-500/30 border-t-indigo-400" />

                <div>
                  <p className="text-sm font-medium text-indigo-400">
                    Generating your task plan
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Creating structured tasks and saving your plan...
                  </p>
                </div>
              </div>
            )}

            {activePlan && !listLoading && (
              <section className="space-y-6">

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">

                  <div className="mb-4 flex flex-wrap items-center gap-2">

                    <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
                      Saved to database
                    </span>

                    <span className="text-xs text-slate-500">
                      {new Date(activePlan.createdAt).toLocaleDateString()}
                    </span>

                  </div>

                  <h2 className="break-words text-2xl font-bold sm:text-3xl">
                    {activePlan.title}
                  </h2>

                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-400">
                    {activePlan.description}
                  </p>

                  <div className="mt-5 border-t border-slate-800 pt-4">

                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                      Original goal
                    </p>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-300">
                      {activePlan.goal}
                    </p>

                  </div>

                </div>

                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-4"
                    >
                      <p className="text-xs text-slate-400">
                        {stat.label}
                      </p>

                      <p className={`mt-2 text-xl font-bold sm:text-2xl ${stat.color}`}>
                        {stat.value}
                      </p>
                    </div>
                  ))}

                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">

                  <div className="mb-3 flex items-center justify-between gap-3">

                    <span className="text-sm font-medium">
                      Overall Progress
                    </span>

                    <span className="text-sm font-bold text-indigo-400">
                      {progress}%
                    </span>

                  </div>

                  <div
                    role="progressbar"
                    aria-label="Overall task completion"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-3 overflow-hidden rounded-full bg-slate-800"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        progress === 100
                          ? "bg-green-500"
                          : "bg-indigo-500"
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    {completedTasks} of {totalTasks} tasks completed
                  </p>

                </div>

                {progress === 100 && (
                  <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-5">

                    <h3 className="font-semibold text-green-400">
                      Plan completed!
                    </h3>

                    <p className="mt-1 text-sm text-slate-400">
                      You have successfully completed every task in this plan.
                    </p>

                  </div>
                )}

                <div className="space-y-3">

                  <div className="flex flex-wrap items-center justify-between gap-2">

                    <h3 className="text-lg font-semibold">
                      Actionable Tasks
                    </h3>

                    {updatingTask && (
                      <span role="status" className="text-xs text-indigo-400">
                        Saving progress...
                      </span>
                    )}

                  </div>

                  {activePlan.tasks.map((task, index) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      index={index}
                      completed={task.completed}
                      disabled={disabled}
                      onToggle={() =>
                        toggleTask(
                          task._id,
                          !task.completed
                        )
                      }
                    />
                  ))}

                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 py-4">

                  <p className="text-xs text-slate-500">
                    Your task progress is automatically saved.
                  </p>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleDelete(activePlan)}
                    className="rounded-lg border border-red-900 px-4 py-2 text-xs text-red-400 transition hover:bg-red-950 disabled:opacity-50"
                  >
                    Delete Plan
                  </button>

                </div>

              </section>
            )}

            {busy && !generating && !updatingTask && (
              <p
                role="status"
                className="text-center text-xs text-slate-400"
              >
                {operation === "delete"
                  ? "Deleting plan..."
                  : "Loading saved plans..."}
              </p>
            )}

          </div>

        </main>

      </section>

    </div>
  );
}
