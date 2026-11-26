import ai from "../../config/gemini.js";

export const generateReply = async (message) => {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: message,
  });

  return response.text;
};