import { z } from "zod";

export const taskSchema = z.object({
  title: z.string().min(1).max(200),

  description: z.string().min(1).max(1000),

  priority: z.enum(["low", "medium", "high"]),

  estimatedMinutes: z.number().int().min(1).max(1440),
}).strict();

export const taskPlanSchema = z.object({
  title: z.string().min(1).max(200),

  description: z.string().min(1).max(2000),

  tasks: z.array(taskSchema).min(1).max(15),
}).strict();

export const taskPlanJsonSchema = z.toJSONSchema(
  taskPlanSchema,
  {
    target: "draft-7",
  }
);