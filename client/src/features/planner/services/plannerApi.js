
const API_URL = import.meta.env.VITE_API_URL;

export const generateTaskPlan = async (goal, signal) => {
  const response = await fetch(
    `${API_URL}/structured/task-plan`,
    {
      method: "POST",

      credentials: "include",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({ goal }),

      signal,
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || "Failed to generate task plan"
    );
  }

  if (!data.plan || !Array.isArray(data.plan.tasks)) {
    throw new Error("Invalid task plan response");
  }

  return data.plan;
};
