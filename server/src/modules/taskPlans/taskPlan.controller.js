
import {
  taskPlanIdSchema,
  taskIdSchema,
  createSavedTaskPlanSchema,
  updateTaskStatusSchema,
  taskPlanQuerySchema,
} from "../../schemas/savedTaskPlan.schema.js";

import {
  createSavedTaskPlan,
  getSavedTaskPlans,
  getSavedTaskPlanById,
  updateSavedTaskStatus,
  deleteSavedTaskPlan,
} from "./taskPlan.service.js";

const handleValidationError = (res, validation) => {
  return res.status(400).json({
    success: false,

    message: "Validation failed",

    errors: validation.error.issues.map((issue) => ({
      field: issue.path.join("."),

      message: issue.message,
    })),
  });
};

const handleError = (res, error) => {
  const statusCode = [400, 404, 409].includes(
    error.statusCode
  )
    ? error.statusCode
    : 500;

  if (statusCode === 500) {
    console.error("Task plan error:", error.message);
  }

  return res.status(statusCode).json({
    success: false,

    message:
      statusCode === 500
        ? "Unable to process task plan request"
        : error.message,
  });
};

// POST /api/task-plans
export const create = async (req, res) => {
  const validation =
    createSavedTaskPlanSchema.safeParse(req.body);

  if (!validation.success) {
    return handleValidationError(res, validation);
  }

  try {
    const plan = await createSavedTaskPlan(
      req.user.id,
      validation.data.goal
    );

    return res.status(201).json({
      success: true,

      message: "Task plan generated and saved successfully",

      plan,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/task-plans
export const getAll = async (req, res) => {
  const validation = taskPlanQuerySchema.safeParse(
    req.query
  );

  if (!validation.success) {
    return handleValidationError(res, validation);
  }

  try {
    const { page, limit } = validation.data;

    const data = await getSavedTaskPlans(
      req.user.id,
      page,
      limit
    );

    return res.status(200).json({
      success: true,

      ...data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/task-plans/:id
export const getById = async (req, res) => {
  const validation = taskPlanIdSchema.safeParse(
    req.params.id
  );

  if (!validation.success) {
    return handleValidationError(res, validation);
  }

  try {
    const plan = await getSavedTaskPlanById(
      req.user.id,
      validation.data
    );

    return res.status(200).json({
      success: true,

      plan,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// PATCH /api/task-plans/:id/tasks/:taskId
export const updateTask = async (req, res) => {
  const planValidation = taskPlanIdSchema.safeParse(
    req.params.id
  );

  if (!planValidation.success) {
    return handleValidationError(res, planValidation);
  }

  const taskValidation = taskIdSchema.safeParse(
    req.params.taskId
  );

  if (!taskValidation.success) {
    return handleValidationError(res, taskValidation);
  }

  const bodyValidation =
    updateTaskStatusSchema.safeParse(req.body);

  if (!bodyValidation.success) {
    return handleValidationError(res, bodyValidation);
  }

  try {
    const plan = await updateSavedTaskStatus(
      req.user.id,

      planValidation.data,

      taskValidation.data,

      bodyValidation.data.completed
    );

    return res.status(200).json({
      success: true,

      message: "Task status updated successfully",

      plan,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// DELETE /api/task-plans/:id
export const remove = async (req, res) => {
  const validation = taskPlanIdSchema.safeParse(
    req.params.id
  );

  if (!validation.success) {
    return handleValidationError(res, validation);
  }

  try {
    const data = await deleteSavedTaskPlan(
      req.user.id,
      validation.data
    );

    return res.status(200).json({
      success: true,

      message: "Task plan deleted successfully",

      ...data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
