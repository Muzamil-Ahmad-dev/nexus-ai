 import "dotenv/config";

import app from "./app.js";

import { connectDatabase } from "./config/database.js";
import { validateAuthConfig } from "./config/auth.config.js";

import User from "./modules/auth/user.model.js";

import Conversation from "./modules/conversations/conversation.model.js";
import Message from "./modules/messages/message.model.js";
import TaskPlan from "./modules/taskPlans/taskPlan.model.js";

import Document from "./modules/documents/document.model.js";
import DocumentText from "./modules/extraction/documentText.model.js";

import {
  recoverInterruptedProcessing,
} from "./modules/extraction/processingRecovery.service.js";
import { initializeDocumentStorage } from "./utils/documentStorage.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    validateAuthConfig();

    await connectDatabase();

    await initializeDocumentStorage();

    await Promise.all([
      User.init(),
      Conversation.init(),
      Message.init(),
      TaskPlan.init(),
      Document.init(),
      DocumentText.init(),
    ]);

    console.log("User model initialized successfully");
    console.log("Conversation model initialized successfully");
    console.log("Message model initialized successfully");
    console.log("TaskPlan model initialized successfully");
    console.log("Document model initialized successfully");
    console.log("DocumentText model initialized successfully");

    const recovery = await recoverInterruptedProcessing();

    console.log(
      "Document processing recovery completed:",
      recovery
    );

    app.listen(PORT, () => {
      console.log(
        `Nexus AI server running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);

    process.exit(1);
  }
};

startServer();