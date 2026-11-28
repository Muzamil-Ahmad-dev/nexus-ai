 import { generateReply } from "./chat.service.js";
import { SYSTEM_PROMPTS } from "../../prompts/system.prompts.js";
import { validateAISettings } from "../../utils/validateAISettings.js";

export const sendMessage = async (req, res) => {
  try {
    const {
      message,
      mode = "general",
      settings = {},
    } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    if (
      typeof mode !== "string" ||
      !Object.hasOwn(SYSTEM_PROMPTS, mode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid AI mode",
      });
    }

    let validatedSettings;

    try {
      validatedSettings = validateAISettings(settings);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    const reply = await generateReply(
      message.trim(),
      mode,
      validatedSettings
    );

    return res.status(200).json({
      success: true,
      mode,
      settings: validatedSettings,
      reply,
    });
  } catch (error) {
    console.error("Chat error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to generate AI response",
    });
  }
};