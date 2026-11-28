
import TaskPlan from "./taskPlan.model.js";

import {
  generateTaskPlan,
} from "../structured/structured.service.js";

const createServiceError = (message, statusCode) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
};

// Generate an AI plan and save it in MongoDB.
export const createSavedTaskPlan = async (
  userId,
  goal
) => {
  const generatedPlan = await generateTaskPlan(goal);

  const plan = await TaskPlan.create({
    userId,

    goal,

    title: generatedPlan.title,

    description: generatedPlan.description,

    tasks: generatedPlan.tasks.map((task) => ({
      title: task.title,

      description: task.description,

      priority: task.priority,

      estimatedMinutes: task.estimatedMinutes,

      completed: false,

      completedAt: null,
    })),
  });

  return plan;
};

// Retrieve saved plans belonging to the current user.
export const getSavedTaskPlans = async (
  userId,
  page = 1,
  limit = 20
) => {
  const skip = (page - 1) * limit;

  const filter = {
    userId,
  };

  const [plans, total] = await Promise.all([
    TaskPlan.find(filter)
      .sort({
        updatedAt: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    TaskPlan.countDocuments(filter),
  ]);

  return {
    plans,

    pagination: {
      page,
      limit,
      total,

      totalPages: Math.ceil(total / limit),

      hasNextPage: page * limit < total,
    },
  };
};

// Retrieve a single saved plan.
export const getSavedTaskPlanById = async (
  userId,
  planId
) => {
  const plan = await TaskPlan.findOne({
    _id: planId,
    userId,
  }).lean();

  if (!plan) {
    throw createServiceError(
      "Task plan not found",
      404
    );
  }

  return plan;
};

// Update an individual task atomically.
export const updateSavedTaskStatus = async (
  userId,
  planId,
  taskId,
  completed
) => {
  const plan = await TaskPlan.findOneAndUpdate(
    {
      _id: planId,

      userId,

      "tasks._id": taskId,
    },
    {
      $set: {
        "tasks.$.completed": completed,

        "tasks.$.completedAt": completed
          ? new Date()
          : null,
      },
    },
    {
      returnDocument: "after",

      runValidators: true,
    }
  );

  if (!plan) {
    throw createServiceError(
      "Task plan or task not found",
      404
    );
  }

  return plan;
};

// Delete a saved plan belonging to the current user.
export const deleteSavedTaskPlan = async (
  userId,
  planId
) => {
  const plan = await TaskPlan.findOneAndDelete({
    _id: planId,
    userId,
  });

  if (!plan) {
    throw createServiceError(
      "Task plan not found",
      404
    );
  }

  return {
    id: plan._id.toString(),
  };
};
