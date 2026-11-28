import { DEFAULT_AI_SETTINGS } from "../../../config/ai.config";

export default function SettingsAI({
  settings,
  onSettingsChange,
  loading,
}) {
  const updateSetting = (key, value) => {
    onSettingsChange({
      ...settings,
      [key]: Number(value),
    });
  };

  return (
    <div className="border-b border-slate-800 bg-slate-900 p-5">
      <div className="mx-auto max-w-3xl space-y-5">

        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-indigo-400">
            AI Settings
          </h2>

          <button
            disabled={loading}
            onClick={() =>
              onSettingsChange({ ...DEFAULT_AI_SETTINGS })
            }
            className="text-sm text-slate-400 hover:text-white disabled:opacity-50"
          >
            Reset Defaults
          </button>
        </div>

        {/* Temperature */}
        <div>
          <div className="mb-2 flex justify-between">
            <label htmlFor="temperature">
              Temperature
            </label>

            <span className="text-indigo-400">
              {settings.temperature.toFixed(1)}
            </span>
          </div>

          <input
            id="temperature"
            type="range"
            min="0"
            max="2"
            step="0.1"
            value={settings.temperature}
            disabled={loading}
            onChange={(e) =>
              updateSetting("temperature", e.target.value)
            }
            className="w-full accent-indigo-500"
          />

          <div className="flex justify-between text-xs text-slate-400">
            <span>Precise</span>
            <span>Creative</span>
          </div>
        </div>

        {/* Top P */}
        <div>
          <div className="mb-2 flex justify-between">
            <label htmlFor="topP">Top P</label>

            <span className="text-indigo-400">
              {settings.topP.toFixed(2)}
            </span>
          </div>

          <input
            id="topP"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.topP}
            disabled={loading}
            onChange={(e) =>
              updateSetting("topP", e.target.value)
            }
            className="w-full accent-indigo-500"
          />
        </div>

        {/* Maximum Output Tokens */}
        <div>
          <label
            htmlFor="maxOutputTokens"
            className="mb-2 block"
          >
            Maximum Output Tokens
          </label>

          <select
            id="maxOutputTokens"
            value={settings.maxOutputTokens}
            disabled={loading}
            onChange={(e) =>
              updateSetting(
                "maxOutputTokens",
                e.target.value
              )
            }
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
          >
            <option value={512}>512 tokens</option>
            <option value={1024}>1024 tokens</option>
            <option value={2048}>2048 tokens</option>
            <option value={4096}>4096 tokens</option>
          </select>
        </div>

      </div>
    </div>
  );
}