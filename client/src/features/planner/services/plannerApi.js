import { apiRequest } from "../../../services/apiClient.js";

export const generateTaskPlan = async (goal, signal) => {
  const data = await apiRequest("/structured/task-plan", {
    method: "POST",
    body: { goal },
    signal,
  });

  if (!data.plan || !Array.isArray(data.plan.tasks)) {
    throw new Error("Invalid task plan response");
  }

  return data.plan;
};

export const createSavedTaskPlan = (goal, signal) => {
  return apiRequest("/task-plans", {
    method: "POST",
    body: { goal },
    signal,
  });
};

export const getSavedTaskPlans = (
  page = 1,
  limit = 20,
  signal
) => {
  const query = new URLSearchParams({ page, limit });

  return apiRequest(`/task-plans?${query}`, {
    method: "GET",
    signal,
  });
};

export const getSavedTaskPlanById = (
  planId,
  signal
) => {
  return apiRequest(
    `/task-plans/${encodeURIComponent(planId)}`,
    {
      method: "GET",
      signal,
    }
  );
};

export const updateSavedTaskStatus = (
  planId,
  taskId,
  completed,
  signal
) => {
  return apiRequest(
    `/task-plans/${encodeURIComponent(planId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: "PATCH",
      body: { completed },
      signal,
    }
  );
};

export const deleteSavedTaskPlan = (
  planId,
  signal
) => {
  return apiRequest(
    `/task-plans/${encodeURIComponent(planId)}`,
    {
      method: "DELETE",
      signal,
    }
  );
};
