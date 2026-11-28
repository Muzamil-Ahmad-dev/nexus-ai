
import { z } from "zod";

export const taskPlanIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid task plan ID");

export const taskIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid task ID");

export const createSavedTaskPlanSchema = z
  .object({
    goal: z
      .string()
      .trim()
      .min(3, "Goal must contain at least 3 characters")
      .max(5000),
  })
  .strict();

export const updateTaskStatusSchema = z
  .object({
    completed: z.boolean(),
  })
  .strict();

export const taskPlanQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int()
      .min(1)
      .max(10000)
      .default(1),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(50)
      .default(20),
  })
  .strict();
