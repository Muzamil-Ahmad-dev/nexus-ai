import ai from "../../config/gemini.js";

import {
  taskPlanSchema,
  taskPlanJsonSchema,
} from "../../schemas/taskPlan.schema.js";

import {
  TASK_PLANNER_PROMPT,
} from "../../prompts/taskPlanner.prompts.js";

export const generateTaskPlan = async (goal) => {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,

    contents: goal,

    config: {
      systemInstruction: TASK_PLANNER_PROMPT,

      temperature: 0.5,

      maxOutputTokens: 4096,

      responseMimeType: "application/json",

      responseJsonSchema: taskPlanJsonSchema,
    },
  });

  const text = response.text?.trim();

  if (!text) {
    throw new Error("AI returned an empty response");
  }

  let parsedResponse;

  try {
    parsedResponse = JSON.parse(text);
  } catch {
    throw new Error("AI returned invalid JSON");
  }

  const validation = taskPlanSchema.safeParse(
    parsedResponse
  );

  if (!validation.success) {
    console.error(
      "Structured output validation:",
      validation.error.issues
    );

    throw new Error(
      "AI response does not match the required schema"
    );
  }

  return validation.data;
};