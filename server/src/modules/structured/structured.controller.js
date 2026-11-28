import { z } from "zod";

import {
  generateTaskPlan,
} from "./structured.service.js";

const taskPlanRequestSchema = z.object({
  goal: z.string().trim().min(3).max(5000),
}).strict();

export const createTaskPlan = async (req, res) => {
  const validation = taskPlanRequestSchema.safeParse(
    req.body
  );

  if (!validation.success) {
    return res.status(400).json({
      success: false,

      message: "Invalid task plan request",

      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  try {
    const plan = await generateTaskPlan(
      validation.data.goal
    );

    return res.status(200).json({
      success: true,
      plan,
    });
  } catch (error) {
    console.error(
      "Task planner error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to generate task plan",
    });
  }
};