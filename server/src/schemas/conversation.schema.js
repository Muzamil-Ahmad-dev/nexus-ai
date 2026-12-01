import { z } from "zod";

export const conversationIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid conversation ID");

export const createConversationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .default("New Conversation"),

    mode: z
      .enum(["general", "coding", "writing"])
      .default("general"),
  })
  .strict();

export const updateConversationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .optional(),

    mode: z
      .enum(["general", "coding", "writing"])
      .optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided",
    }
  );

export const conversationQuerySchema = z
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
  export const messageQuerySchema = z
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
      .max(100)
      .default(50),
  })
  .strict();