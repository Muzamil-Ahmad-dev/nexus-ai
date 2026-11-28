 import { useState } from "react";

import ChatWindow from "./features/chat/components/ChatWindow";

import TaskPlanner from "./features/planner/components/TaskPlanner";

export default function App() {
  const [activeFeature, setActiveFeature] = useState("chat");

  const features = [
    { id: "chat", label: "AI Chat" },
    { id: "planner", label: "Task Planner" },
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-white">

      <nav className="flex shrink-0 gap-2 border-b border-slate-800 px-6 py-3">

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

      </nav>

      <div className="min-h-0 flex-1">

        <div
          className={
            activeFeature === "chat"
              ? "h-full"
              : "hidden"
          }
        >
          <ChatWindow />
        </div>

        <div
          className={
            activeFeature === "planner"
              ? "h-full"
              : "hidden"
          }
        >
          <TaskPlanner />
        </div>

      </div>
    </div>
  );
}