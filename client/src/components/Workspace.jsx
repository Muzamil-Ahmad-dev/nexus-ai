
import { useState } from "react";

import ChatWindow from "../features/chat/components/ChatWindow";
import TaskPlanner from "../features/planner/components/TaskPlanner";
import KnowledgeBase from "../features/knowledge/components/KnowledgeBase.jsx";
import { useAuth } from "../features/auth/context/AuthContext";

export default function Workspace() {
  const { user, logout } = useAuth();

  const [activeFeature, setActiveFeature] = useState("chat");
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const features = [
    { id: "chat", label: "AI Chat" },
    { id: "planner", label: "Task Planner" },
    { id: "knowledge", label: "Knowledge Base" },
  ];

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      await logout();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-white">

      <nav className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-3">

        <div className="flex flex-wrap gap-2">
          {features.map((feature) => (
            <button
              key={feature.id}
              aria-pressed={activeFeature === feature.id}
              onClick={() => setActiveFeature(feature.id)}
              className={`rounded-lg px-5 py-2 text-sm font-medium transition ${
                activeFeature === feature.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              {feature.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-semibold">
            {user?.name?.charAt(0).toUpperCase()}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-medium">
              {user?.name}
            </p>

            <p className="text-xs text-slate-400">
              {user?.email}
            </p>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg border border-red-900 px-4 py-2 text-sm text-red-400 transition hover:bg-red-950 disabled:opacity-50"
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>

        </div>

      </nav>

      {error && (
        <div
          role="alert"
          className="shrink-0 bg-red-950 p-3 text-center text-sm text-red-400"
        >
          {error}
        </div>
      )}

      <div className="min-h-0 flex-1">

        <div className={activeFeature === "chat" ? "h-full" : "hidden"}>
          <ChatWindow />
        </div>

        <div className={activeFeature === "planner" ? "h-full" : "hidden"}>
          <TaskPlanner />
        </div>

        <div className={activeFeature === "knowledge" ? "h-full" : "hidden"}>
          <KnowledgeBase />
        </div>

      </div>

    </div>
  );
}
