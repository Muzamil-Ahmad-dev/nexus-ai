const modes = [
  { id: "general", label: "General" },
  { id: "coding", label: "Coding" },
  { id: "writing", label: "Writing" },
];

export default function ModeSelector({
  mode,
  onModeChange,
  loading,
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2 border-b border-slate-800 p-3">
      {modes.map((item) => (
        <button
          key={item.id}
          disabled={loading}
          onClick={() => onModeChange(item.id)}
          className={`rounded-lg px-5 py-2 transition-colors disabled:opacity-50 ${
            mode === item.id
              ? "bg-indigo-600 text-white"
              : "bg-slate-800 text-slate-300 hover:bg-slate-700"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}