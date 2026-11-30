import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  createSavedTaskPlan,
  getSavedTaskPlans,
  getSavedTaskPlanById,
  updateSavedTaskStatus,
  deleteSavedTaskPlan,
} from "../services/plannerApi";

const PLAN_LIMIT = 20;

export default function useTaskPlans() {
  const [plans, setPlans] = useState([]);
  const [activePlan, setActivePlan] = useState(null);

  const [listLoading, setListLoading] = useState(true);
  const [operation, setOperation] = useState(null);

  const [listError, setListError] = useState("");
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [hasMorePlans, setHasMorePlans] = useState(false);

  const operationRef = useRef(null);

  const busy = operation !== null;

  const fetchPlans = useCallback(
    async (nextPage = 1, signal) => {
      const data = await getSavedTaskPlans(
        nextPage,
        PLAN_LIMIT,
        signal
      );

      signal?.throwIfAborted();

      setPlans((previous) => {
        if (nextPage === 1) {
          return data.plans;
        }

        const merged = new Map(
          previous.map((plan) => [plan._id, plan])
        );

        for (const plan of data.plans) {
          merged.set(plan._id, plan);
        }

        return Array.from(merged.values());
      });

      setPage(nextPage);
      setHasMorePlans(data.pagination.hasNextPage);

      return data.plans;
    },
    []
  );

  const fetchPlan = useCallback(
    async (planId, signal) => {
      const data = await getSavedTaskPlanById(
        planId,
        signal
      );

      signal?.throwIfAborted();

      setActivePlan(data.plan);

      setPlans((previous) =>
        previous.map((plan) =>
          plan._id === planId ? data.plan : plan
        )
      );

      return data.plan;
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();

    const initialize = async () => {
      setListLoading(true);
      setListError("");

      try {
        const items = await fetchPlans(
          1,
          controller.signal
        );

        if (items.length > 0) {
          await fetchPlan(
            items[0]._id,
            controller.signal
          );
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setListError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setListLoading(false);
        }
      }
    };

    initialize();

    return () => {
      controller.abort();
      operationRef.current?.abort();
    };
  }, [fetchPlans, fetchPlan]);

  const runOperation = async (type, action) => {
    if (operationRef.current || listLoading) {
      return null;
    }

    const controller = new AbortController();

    operationRef.current = controller;

    setOperation(type);
    setError("");

    try {
      return await action(controller.signal);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.message);
      }

      return null;
    } finally {
      if (operationRef.current === controller) {
        operationRef.current = null;

        if (!controller.signal.aborted) {
          setOperation(null);
        }
      }
    }
  };

  const syncPlanList = async (signal) => {
    try {
      setListError("");

      return await fetchPlans(1, signal);
    } catch (err) {
      if (!signal.aborted) {
        setListError(err.message);
      }

      return null;
    }
  };

  const refreshPlans = () =>
    runOperation("refresh", async (signal) => {
      setListError("");

      const items = await fetchPlans(1, signal);

      if (activePlan) {
        try {
          await fetchPlan(activePlan._id, signal);
        } catch (err) {
          if (err.status === 404) {
            signal.throwIfAborted();

            setActivePlan(null);

            if (items.length > 0) {
              await fetchPlan(items[0]._id, signal);
            }
          } else {
            throw err;
          }
        }
      }

      return items;
    });

  const loadMorePlans = () => {
    if (!hasMorePlans) return null;

    return runOperation(
      "load-more",
      (signal) => fetchPlans(page + 1, signal)
    );
  };

  const selectPlan = (planId) =>
    runOperation(
      "select",
      (signal) => fetchPlan(planId, signal)
    );

  const startNewPlan = () => {
    if (operationRef.current || listLoading) {
      return false;
    }

    setActivePlan(null);
    setError("");

    return true;
  };

  const generatePlan = (goal) =>
    runOperation("generate", async (signal) => {
      const trimmedGoal = goal.trim();

      if (
        trimmedGoal.length < 3 ||
        trimmedGoal.length > 5000
      ) {
        throw new Error(
          "Goal must contain 3 to 5000 characters"
        );
      }

      const data = await createSavedTaskPlan(
        trimmedGoal,
        signal
      );

      signal.throwIfAborted();

      const plan = data.plan;

      if (!plan?._id || !Array.isArray(plan.tasks)) {
        throw new Error("Invalid saved task plan");
      }

      setActivePlan(plan);

      setPlans((previous) => [
        plan,
        ...previous.filter(
          (item) => item._id !== plan._id
        ),
      ]);

      await syncPlanList(signal);

      return plan;
    });

  const toggleTask = (taskId, completed) => {
    if (!activePlan) return null;

    const planId = activePlan._id;

    return runOperation(
      "update-task",
      async (signal) => {
        const data = await updateSavedTaskStatus(
          planId,
          taskId,
          completed,
          signal
        );

        signal.throwIfAborted();

        setActivePlan(data.plan);

        setPlans((previous) => [
          data.plan,
          ...previous.filter(
            (plan) => plan._id !== planId
          ),
        ]);

        await syncPlanList(signal);

        return data.plan;
      }
    );
  };

  const removePlan = (planId) =>
    runOperation("delete", async (signal) => {
      await deleteSavedTaskPlan(planId, signal);

      signal.throwIfAborted();

      setPlans((previous) =>
        previous.filter(
          (plan) => plan._id !== planId
        )
      );

      const wasActive = activePlan?._id === planId;

      if (wasActive) {
        setActivePlan(null);
      }

      const items = await syncPlanList(signal);

      if (wasActive && items?.length > 0) {
        await fetchPlan(items[0]._id, signal);
      }

      return true;
    });

  return {
    plans,
    activePlan,

    listLoading,
    busy,
    operation,

    generating: operation === "generate",
    updatingTask: operation === "update-task",
    loadingMore: operation === "load-more",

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
  };
}
